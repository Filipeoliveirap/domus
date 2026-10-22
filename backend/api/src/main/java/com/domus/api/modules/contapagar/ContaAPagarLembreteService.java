package com.domus.api.modules.contapagar;

import com.domus.api.modules.notificacao.NotificacaoService;
import com.domus.api.modules.notificacao.TipoNotificacao;
import com.domus.api.modules.usuario.Usuario;
import com.domus.api.modules.usuario.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.text.NumberFormat;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.*;

/**
 * Serviço responsável por gerar notificações in-app de lembrete de contas a pagar
 * para os perfis com acesso financeiro (ADMIN_IGREJA e TESOUREIRO).
 * Dispara lembretes 7 dias antes, 3 dias antes, no dia do vencimento e a cada 3 dias de atraso.
 */
@Service
@Slf4j
@RequiredArgsConstructor
public class ContaAPagarLembreteService {

    private final ContaAPagarRepository contaRepository;
    private final UsuarioRepository usuarioRepository;
    private final NotificacaoService notificacaoService;

    private static final DateTimeFormatter DATA_FORMATTER = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final Locale PT_BR = new Locale.Builder().setLanguage("pt").setRegion("BR").build();

    @Transactional
    public void enviarLembretes(LocalDate hoje) {
        LocalDate em3Dias = hoje.plusDays(3);
        LocalDate em7Dias = hoje.plusDays(7);

        List<ContaAPagar> contas = contaRepository.buscarContasParaNotificacao(hoje, em3Dias, em7Dias);
        log.info("Processando lembretes de contas a pagar. Total de contas elegíveis: {}", contas.size());

        for (ContaAPagar conta : contas) {
            String texto = gerarTextoLembrete(conta, hoje, em3Dias, em7Dias);
            if (texto == null) {
                continue; // Não é dia de notificar (ex.: atrasada há 1, 2, 4 ou 5 dias)
            }

            Set<UUID> destinatarios = buscarDestinatariosFinanceiro(conta.getIgreja().getId());
            for (UUID usuarioId : destinatarios) {
                notificacaoService.criar(
                        TipoNotificacao.CONTA_A_PAGAR_VENCENDO,
                        conta.getIgreja().getId(),
                        usuarioId,
                        texto,
                        "/financeiro/contas-a-pagar"
                );
            }
        }
    }

    public String gerarTextoLembrete(ContaAPagar conta, LocalDate hoje, LocalDate em3Dias, LocalDate em7Dias) {
        String nomeConta = (conta.getDescricao() != null && !conta.getDescricao().isBlank())
                ? conta.getDescricao()
                : (conta.getBeneficiarioTexto() != null ? conta.getBeneficiarioTexto() : "Conta a pagar");
        String valorFmt = formatarMoeda(conta.getValor());

        if (conta.getVencimento().isEqual(em7Dias)) {
            return String.format("A conta \"%s\" no valor de %s vence em 7 dias (%s).",
                    nomeConta, valorFmt, conta.getVencimento().format(DATA_FORMATTER));
        }

        if (conta.getVencimento().isEqual(em3Dias)) {
            return String.format("A conta \"%s\" no valor de %s vence em 3 dias (%s).",
                    nomeConta, valorFmt, conta.getVencimento().format(DATA_FORMATTER));
        }

        if (conta.getVencimento().isEqual(hoje)) {
            return String.format("A conta \"%s\" no valor de %s vence hoje!", nomeConta, valorFmt);
        }

        if (conta.getVencimento().isBefore(hoje)) {
            long diasAtraso = ChronoUnit.DAYS.between(conta.getVencimento(), hoje);
            if (diasAtraso % 3 == 0) {
                return String.format("A conta \"%s\" no valor de %s está atrasada há %d dias.",
                        nomeConta, valorFmt, diasAtraso);
            }
        }

        return null;
    }

    public Set<UUID> buscarDestinatariosFinanceiro(UUID igrejaId) {
        Set<UUID> ids = new HashSet<>();

        // 1. ADMIN_IGREJA
        List<Usuario> admins = usuarioRepository.findByIgrejaIdAndRole_NomeAndAtivoTrue(igrejaId, "ADMIN_IGREJA");
        for (Usuario u : admins) {
            ids.add(u.getId());
        }

        // 2. Usuários com capacidade TESOUREIRO
        List<Usuario> tesoureiros = usuarioRepository.findByIgrejaIdAndCapacidadeAndAtivoTrue(igrejaId, "TESOUREIRO");
        for (Usuario u : tesoureiros) {
            ids.add(u.getId());
        }

        return ids;
    }

    private String formatarMoeda(BigDecimal valor) {
        if (valor == null) return "R$ 0,00";
        NumberFormat nf = NumberFormat.getCurrencyInstance(PT_BR);
        return nf.format(valor);
    }
}
