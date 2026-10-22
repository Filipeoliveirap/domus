package com.domus.api.modules.pagamento.cobranca;

import com.domus.api.modules.evento.Evento;
import com.domus.api.modules.pagamento.CalculadoraTaxaPagamento;
import com.domus.api.modules.pagamento.LimitesPagamentoProperties;
import com.domus.api.modules.pagamento.MeioPagamento;
import com.domus.api.modules.pagamento.cobranca.DTOs.OpcoesPagamentoResponse;
import com.domus.api.shared.exception.BusinessException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;

@Service
public class CobrancaEventoService {

    public static final Duration PRAZO_PAGAMENTO_IMEDIATO = Duration.ofMinutes(30);
    public static final Duration PRAZO_LINK_COMPARTILHADO = Duration.ofHours(48);

    private final CobrancaEventoRepository repository;
    private final CalculadoraTaxaPagamento calculadora;
    private final LimitesPagamentoProperties limites;
    private final org.springframework.context.ApplicationEventPublisher eventPublisher;
    private final SecureRandom random = new SecureRandom();

    @org.springframework.beans.factory.annotation.Autowired
    public CobrancaEventoService(CobrancaEventoRepository repository,
                                 CalculadoraTaxaPagamento calculadora,
                                 LimitesPagamentoProperties limites,
                                 org.springframework.context.ApplicationEventPublisher eventPublisher) {
        this.repository = repository;
        this.calculadora = calculadora;
        this.limites = limites;
        this.eventPublisher = eventPublisher;
    }

    public CobrancaEventoService(CobrancaEventoRepository repository,
                                 CalculadoraTaxaPagamento calculadora,
                                 LimitesPagamentoProperties limites) {
        this(repository, calculadora, limites, null);
    }

    /**
     * Uma faixa de cartão (total já com gross-up) só é oferecível se respeitar os mínimos
     * do Mercado Pago: total {@code >=} mínimo de cartão E — quando parcelado — valor por
     * parcela {@code >=} mínimo de parcela (truncando pra baixo, que é como o pagador vê a
     * parcela). À vista (1x) não tem piso de parcela, só o de total. Reusado pelo
     * {@code CobrancaController.pagar} pra barrar requisição forjada que passe pela UI.
     */
    public boolean cartaoViavelParaValor(BigDecimal valorTotalCartao, int parcelas) {
        if (!acimaDoValorMinimoCartao(valorTotalCartao)) {
            return false;
        }
        if (parcelas <= 1) {
            return true;
        }
        BigDecimal porParcela = valorTotalCartao.divide(
            BigDecimal.valueOf(parcelas), 2, RoundingMode.DOWN);
        return porParcela.compareTo(limites.parcelaValorMinimo()) >= 0;
    }

    /** Total (gross-up) atinge o mínimo do MP pra qualquer pagamento com cartão. */
    public boolean acimaDoValorMinimoCartao(BigDecimal valorTotalCartao) {
        return valorTotalCartao.compareTo(limites.cartaoValorMinimo()) >= 0;
    }

    /**
     * Monta as opções de pagamento (Pix + faixas de cartão) pra a tela de escolha de método.
     * PIX sempre entra primeiro. Cartão só quando {@code aceitaCartao}, nas faixas 1..teto
     * (teto = min(maxParcelas, 12)). Cada opção já vem com o total gross-up (taxa do MP
     * embutida) recalculado no back — o front só renderiza.
     */
    public OpcoesPagamentoResponse montarOpcoes(BigDecimal valorEvento, boolean aceitaCartao,
                                                int maxParcelas, UUID igrejaId) {
        List<OpcoesPagamentoResponse.OpcaoPagamento> opcoes = new ArrayList<>();

        opcoes.add(opcao(igrejaId, valorEvento, MeioPagamento.PIX, 1));

        if (aceitaCartao) {
            int teto = Math.max(1, Math.min(maxParcelas, 12));
            for (int p = 1; p <= teto; p++) {
                BigDecimal total = calculadora.valorACobrar(igrejaId, valorEvento, MeioPagamento.CARTAO, p);
                if (!cartaoViavelParaValor(total, p)) {
                    continue; // faixa abaixo do mínimo do MP — não oferecer (travaria o Brick)
                }
                opcoes.add(opcao(igrejaId, valorEvento, MeioPagamento.CARTAO, p));
            }
        }
        return new OpcoesPagamentoResponse(valorEvento, opcoes);
    }

    private OpcoesPagamentoResponse.OpcaoPagamento opcao(UUID igrejaId, BigDecimal alvo,
                                                        MeioPagamento meio, int parcelas) {
        BigDecimal total = calculadora.valorACobrar(igrejaId, alvo, meio, parcelas);
        BigDecimal parcela = total.divide(BigDecimal.valueOf(parcelas), 2, RoundingMode.HALF_UP);
        return new OpcoesPagamentoResponse.OpcaoPagamento(
            meio, parcelas, total, parcela, calculadora.taxaEmReais(alvo, total));
    }

    public CobrancaEvento criarParaTitular(UUID igrejaId, UUID eventoId, UUID inscricaoId,
                                            UUID pessoaId, BigDecimal valor, UUID criadoPorUsuarioId) {
        var cobranca = new CobrancaEvento(igrejaId, eventoId, inscricaoId, pessoaId, valor,
            Instant.now().plus(PRAZO_PAGAMENTO_IMEDIATO), criadoPorUsuarioId, null);
        var salva = repository.save(cobranca);
        notificarNovaCobranca();
        return salva;
    }

    public CobrancaEvento criarParaTerceiro(UUID igrejaId, Evento evento, UUID inscricaoId,
                                             UUID pessoaId, BigDecimal valor,
                                             UUID criadoPorUsuarioId, boolean gerarLink) {
        String token = gerarLink ? gerarToken() : null;
        Instant expiraEm = gerarLink
            ? expiracaoDoLink(evento)
            : Instant.now().plus(PRAZO_PAGAMENTO_IMEDIATO);

        var cobranca = new CobrancaEvento(igrejaId, evento.getId(), inscricaoId, pessoaId,
            valor, expiraEm, criadoPorUsuarioId, token);
        var salva = repository.save(cobranca);
        notificarNovaCobranca();
        return salva;
    }

    private void notificarNovaCobranca() {
        if (eventPublisher != null) {
            eventPublisher.publishEvent(new NovaCobrancaCriadaEvent());
        }
    }

    /** Link compartilhado dura 48h, mas nunca sobrevive além do prazo em que a inscrição
     *  ainda é possível (prazo próprio do evento, ou o início dele na ausência de um) —
     *  senão o link continuaria "válido" pra uma inscrição que já não pode mais existir. */
    private Instant expiracaoDoLink(Evento evento) {
        Instant tetoPrazo = evento.prazoEfetivoInscricao().atZone(ZoneId.systemDefault()).toInstant();
        Instant prazoPadrao = Instant.now().plus(PRAZO_LINK_COMPARTILHADO);
        return prazoPadrao.isBefore(tetoPrazo) ? prazoPadrao : tetoPrazo;
    }

    public CobrancaEvento buscarPorToken(String token) {
        return repository.findByTokenLinkPublico(token)
            .orElseThrow(() -> new BusinessException("LINK_COBRANCA_INVALIDO",
                "Este link de pagamento não existe ou expirou."));
    }

    private String gerarToken() {
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}
