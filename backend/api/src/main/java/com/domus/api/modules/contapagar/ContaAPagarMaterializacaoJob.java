package com.domus.api.modules.contapagar;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/** Job diário que materializa ocorrências futuras de contas recorrentes.
 *  Só executa quando {@code domus.contapagar.materializacao.enabled=true} (default true). */
@Component
@Slf4j
@RequiredArgsConstructor
@ConditionalOnProperty(name = "domus.contapagar.materializacao.enabled", havingValue = "true", matchIfMissing = true)
public class ContaAPagarMaterializacaoJob {

    private final ContaAPagarService contaService;
    private final ContaAPagarLembreteService lembreteService;

    /** Executa todo dia às 06:15 da manhã (conforme especificação da spec). */
    @Scheduled(cron = "${domus.contapagar.job.cron:0 15 6 * * *}")
    public void run() {
        log.info("Job de materialização e lembretes de contas a pagar iniciando.");
        long inicio = System.currentTimeMillis();
        try {
            contaService.materializarRecorrencias();
            lembreteService.enviarLembretes(java.time.LocalDate.now());
            long duracao = System.currentTimeMillis() - inicio;
            log.info("Job de materialização e lembretes de contas a pagar concluído em {}ms.", duracao);
        } catch (Exception e) {
            long duracao = System.currentTimeMillis() - inicio;
            log.error("Job de contas a pagar falhou após {}ms.", duracao, e);
        }
    }
}
