package com.domus.api.modules.pagamento.assinatura;

import com.domus.api.modules.igreja.Igreja;
import com.domus.api.modules.igreja.IgrejaRepository;
import com.domus.api.modules.igreja.PlanoAssinatura;
import com.domus.api.modules.igreja.StatusAssinatura;
import com.domus.api.modules.igreja.exception.PlanoLimiteExcedidoException;
import com.domus.api.modules.pagamento.assinatura.dto.ResumoAssinaturaResponse;
import com.domus.api.modules.pessoa.PessoaRepository;
import com.domus.api.shared.exception.BusinessException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AssinaturaService {

    private final IgrejaRepository igrejaRepository;
    private final PessoaRepository pessoaRepository;
    private final MercadoPagoSubscriptionService mpSubscriptionService;

    @Transactional(readOnly = true)
    public ResumoAssinaturaResponse obterResumo(UUID igrejaId) {
        Igreja igreja = buscarIgreja(igrejaId);

        long totalPessoas = pessoaRepository.countByIgrejaIdAndDeletedAtIsNull(igrejaId);
        long totalCongregacoes = igrejaRepository.countByIgrejaMaeId(igrejaId);

        PlanoAssinatura plano = igreja.getPlano() != null ? igreja.getPlano() : PlanoAssinatura.BASICO;
        int limitePessoas = plano.getLimitePessoas();
        int limiteCongregacoes = plano.getLimiteCongregacoes();

        int percentualPessoas = limitePessoas > 0 ? (int) Math.min(100, (totalPessoas * 100) / limitePessoas) : 0;
        int percentualCongregacoes = limiteCongregacoes > 0 ? (int) Math.min(100, (totalCongregacoes * 100) / limiteCongregacoes) : 0;

        LocalDateTime agora = LocalDateTime.now();
        LocalDateTime cicloExpiraEm = igreja.getTrialExpiraEm();

        // Se trialExpiraEm for nulo, assume 14 dias a partir da criação ou de agora
        if (cicloExpiraEm == null) {
            LocalDateTime base = igreja.getCreatedAt() != null ? igreja.getCreatedAt() : agora;
            cicloExpiraEm = base.plusDays(14);
        }

        Long diasRestantesCiclo = 0L;
        if (cicloExpiraEm.isAfter(agora)) {
            long diasCompletos = Duration.between(agora, cicloExpiraEm).toDays();
            // Se resta fração de horas/minutos mas ainda não venceu, garante pelo menos 1 dia
            diasRestantesCiclo = Math.max(1L, diasCompletos);
        }

        long diasRestantesTrial = 0L;
        if (igreja.getStatusAssinatura() == StatusAssinatura.TRIAL) {
            diasRestantesTrial = diasRestantesCiclo;
        }

        return new ResumoAssinaturaResponse(
            plano,
            plano.getNomeExibicao(),
            plano.getValorMensal(),
            igreja.getStatusAssinatura() != null ? igreja.getStatusAssinatura() : StatusAssinatura.TRIAL,
            diasRestantesTrial,
            totalPessoas,
            limitePessoas,
            percentualPessoas,
            totalCongregacoes,
            limiteCongregacoes,
            percentualCongregacoes,
            igreja.getIgrejaMae() == null,
            cicloExpiraEm,
            diasRestantesCiclo
        );
    }

    @Transactional
    public void alterarPlano(UUID igrejaId, PlanoAssinatura novoPlano) {
        Igreja igreja = buscarIgreja(igrejaId);

        long totalPessoas = pessoaRepository.countByIgrejaIdAndDeletedAtIsNull(igrejaId);
        if (totalPessoas > novoPlano.getLimitePessoas()) {
            throw new PlanoLimiteExcedidoException(String.format(
                "Não é possível migrar para o plano %s: a igreja possui %d pessoas ativas (limite do plano: %d).",
                novoPlano.getNomeExibicao(), totalPessoas, novoPlano.getLimitePessoas()
            ));
        }

        long totalCongregacoes = igrejaRepository.countByIgrejaMaeId(igrejaId);
        if (totalCongregacoes > novoPlano.getLimiteCongregacoes()) {
            throw new PlanoLimiteExcedidoException(String.format(
                "Não é possível migrar para o plano %s: a igreja possui %d congregações filhas (limite do plano: %d).",
                novoPlano.getNomeExibicao(), totalCongregacoes, novoPlano.getLimiteCongregacoes()
            ));
        }

        mpSubscriptionService.alterarPlano(igreja.getMpPreapprovalId(), novoPlano);

        igreja.setPlano(novoPlano);
        igrejaRepository.save(igreja);
    }

    @Transactional
    public void atualizarCartao(UUID igrejaId, String cardTokenId) {
        Igreja igreja = buscarIgreja(igrejaId);
        mpSubscriptionService.atualizarCartao(igreja.getMpPreapprovalId(), cardTokenId);
    }

    @Transactional
    public void cancelarAssinatura(UUID igrejaId) {
        Igreja igreja = buscarIgreja(igrejaId);
        mpSubscriptionService.cancelarAssinatura(igreja.getMpPreapprovalId());
        igreja.setStatusAssinatura(StatusAssinatura.CANCELADA);
        igrejaRepository.save(igreja);
    }

    @Transactional
    public void reativarAssinatura(UUID igrejaId) {
        Igreja igreja = buscarIgreja(igrejaId);
        mpSubscriptionService.reativarAssinatura(igreja.getMpPreapprovalId());
        igreja.setStatusAssinatura(StatusAssinatura.ATIVA);
        igrejaRepository.save(igreja);
    }

    private Igreja buscarIgreja(UUID igrejaId) {
        return igrejaRepository.findById(igrejaId)
            .orElseThrow(() -> new BusinessException("IGREJA_NAO_ENCONTRADA", "Igreja não encontrada."));
    }
}
