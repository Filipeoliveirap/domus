package com.domus.api.modules.pagamento.assinatura;

import com.domus.api.modules.igreja.IgrejaRepository;
import com.domus.api.modules.igreja.StatusAssinatura;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AssinaturaWebhookService {

    private final IgrejaRepository igrejaRepository;

    public AssinaturaWebhookService(IgrejaRepository igrejaRepository) {
        this.igrejaRepository = igrejaRepository;
    }

    @Transactional
    public void processarWebhookAssinatura(String preapprovalId, String statusMp) {
        igrejaRepository.findByMpPreapprovalId(preapprovalId).ifPresent(igreja -> {
            StatusAssinatura novoStatus = switch (statusMp.toLowerCase()) {
                case "authorized" -> StatusAssinatura.ATIVA;
                case "paused" -> StatusAssinatura.PAUSADA;
                case "cancelled" -> StatusAssinatura.CANCELADA;
                default -> null;
            };

            if (novoStatus != null) {
                igreja.setStatusAssinatura(novoStatus);
                igrejaRepository.save(igreja);

                // Cascateia status para congregações filhas vinculadas
                var filhas = igrejaRepository.findByIgrejaMaeId(igreja.getId());
                for (var filha : filhas) {
                    filha.setStatusAssinatura(novoStatus);
                    igrejaRepository.save(filha);
                }
            }
        });
    }
}
