package com.domus.api.modules.contapagar.service;

import com.domus.api.modules.contapagar.ContaAPagar;
import com.domus.api.modules.contapagar.ContaAPagarLembreteService;
import com.domus.api.modules.contapagar.ContaAPagarRepository;
import com.domus.api.modules.contapagar.StatusConta;
import com.domus.api.modules.igreja.Igreja;
import com.domus.api.modules.notificacao.NotificacaoService;
import com.domus.api.modules.notificacao.TipoNotificacao;
import com.domus.api.modules.usuario.Role;
import com.domus.api.modules.usuario.Usuario;
import com.domus.api.modules.usuario.UsuarioRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ContaAPagarLembreteServiceTest {

    @Mock
    private ContaAPagarRepository contaRepository;

    @Mock
    private UsuarioRepository usuarioRepository;

    @Mock
    private NotificacaoService notificacaoService;

    private ContaAPagarLembreteService service;

    private final UUID igrejaId = UUID.randomUUID();
    private final UUID adminId = UUID.randomUUID();
    private final UUID tesoureiroId = UUID.randomUUID();
    private final LocalDate hoje = LocalDate.of(2026, 10, 22);

    private Igreja igreja;
    private Usuario adminUser;
    private Usuario tesoureiroUser;

    @BeforeEach
    void setUp() {
        service = new ContaAPagarLembreteService(contaRepository, usuarioRepository, notificacaoService);

        igreja = new Igreja();
        igreja.setId(igrejaId);

        Role adminRole = new Role();
        adminRole.setNome("ADMIN_IGREJA");

        adminUser = new Usuario();
        adminUser.setId(adminId);
        adminUser.setRole(adminRole);

        Role membroRole = new Role();
        membroRole.setNome("MEMBRO");

        tesoureiroUser = new Usuario();
        tesoureiroUser.setId(tesoureiroId);
        tesoureiroUser.setRole(membroRole);
    }

    private ContaAPagar criarConta(String descricao, BigDecimal valor, LocalDate vencimento) {
        return ContaAPagar.builder()
                .id(UUID.randomUUID())
                .igreja(igreja)
                .descricao(descricao)
                .valor(valor)
                .vencimento(vencimento)
                .status(StatusConta.EM_ABERTO)
                .build();
    }

    @Test
    @DisplayName("Gera texto correto para 7 dias antes do vencimento")
    void deveGerarTextoCorretoPara7DiasAntes() {
        ContaAPagar conta = criarConta("Aluguel do Templo", new BigDecimal("2500.00"), hoje.plusDays(7));
        String texto = service.gerarTextoLembrete(conta, hoje, hoje.plusDays(3), hoje.plusDays(7));

        assertThat(texto).isNotNull();
        assertThat(texto).contains("Aluguel do Templo");
        assertThat(texto).contains("vence em 7 dias");
    }

    @Test
    @DisplayName("Gera texto correto para 3 dias antes do vencimento")
    void deveGerarTextoCorretoPara3DiasAntes() {
        ContaAPagar conta = criarConta("Energia Elétrica", new BigDecimal("450.50"), hoje.plusDays(3));
        String texto = service.gerarTextoLembrete(conta, hoje, hoje.plusDays(3), hoje.plusDays(7));

        assertThat(texto).isNotNull();
        assertThat(texto).contains("Energia Elétrica");
        assertThat(texto).contains("vence em 3 dias");
    }

    @Test
    @DisplayName("Gera texto correto para o dia do vencimento")
    void deveGerarTextoCorretoParaHoje() {
        ContaAPagar conta = criarConta("Internet Fibra", new BigDecimal("120.00"), hoje);
        String texto = service.gerarTextoLembrete(conta, hoje, hoje.plusDays(3), hoje.plusDays(7));

        assertThat(texto).isNotNull();
        assertThat(texto).contains("Internet Fibra");
        assertThat(texto).contains("vence hoje!");
    }

    @Test
    @DisplayName("Gera texto correto para conta atrasada em múltiplo de 3 dias")
    void deveGerarTextoParaAtrasoMultiploDe3() {
        ContaAPagar conta6Dias = criarConta("Água e Esgoto", new BigDecimal("180.00"), hoje.minusDays(6));
        String texto6 = service.gerarTextoLembrete(conta6Dias, hoje, hoje.plusDays(3), hoje.plusDays(7));

        assertThat(texto6).isNotNull();
        assertThat(texto6).contains("está atrasada há 6 dias");

        ContaAPagar conta3Dias = criarConta("Água e Esgoto", new BigDecimal("180.00"), hoje.minusDays(3));
        String texto3 = service.gerarTextoLembrete(conta3Dias, hoje, hoje.plusDays(3), hoje.plusDays(7));

        assertThat(texto3).isNotNull();
        assertThat(texto3).contains("está atrasada há 3 dias");
    }

    @Test
    @DisplayName("Retorna null (não notifica) para conta atrasada que não é múltiplo de 3 dias")
    void naoDeveNotificarAtrasoForaDoMultiploDe3() {
        ContaAPagar conta1Dia = criarConta("Taxa Municipal", new BigDecimal("50.00"), hoje.minusDays(1));
        assertThat(service.gerarTextoLembrete(conta1Dia, hoje, hoje.plusDays(3), hoje.plusDays(7))).isNull();

        ContaAPagar conta2Dias = criarConta("Taxa Municipal", new BigDecimal("50.00"), hoje.minusDays(2));
        assertThat(service.gerarTextoLembrete(conta2Dias, hoje, hoje.plusDays(3), hoje.plusDays(7))).isNull();

        ContaAPagar conta4Dias = criarConta("Taxa Municipal", new BigDecimal("50.00"), hoje.minusDays(4));
        assertThat(service.gerarTextoLembrete(conta4Dias, hoje, hoje.plusDays(3), hoje.plusDays(7))).isNull();
    }

    @Test
    @DisplayName("Envia notificação para admin e tesoureiro da igreja sem duplicar")
    void deveEnviarNotificacaoParaAdminETesoureiroSemDuplicar() {
        ContaAPagar conta = criarConta("Aluguel", new BigDecimal("1000.00"), hoje);

        when(contaRepository.buscarContasParaNotificacao(eq(hoje), eq(hoje.plusDays(3)), eq(hoje.plusDays(7))))
                .thenReturn(List.of(conta));

        when(usuarioRepository.findByIgrejaIdAndRole_NomeAndAtivoTrue(igrejaId, "ADMIN_IGREJA"))
                .thenReturn(List.of(adminUser));
        when(usuarioRepository.findByIgrejaIdAndCapacidadeAndAtivoTrue(igrejaId, "TESOUREIRO"))
                .thenReturn(List.of(tesoureiroUser));

        service.enviarLembretes(hoje);

        // Deve notificar admin
        verify(notificacaoService).criar(
                eq(TipoNotificacao.CONTA_A_PAGAR_VENCENDO),
                eq(igrejaId),
                eq(adminId),
                contains("vence hoje!"),
                eq("/financeiro/contas-a-pagar")
        );

        // Deve notificar tesoureiro
        verify(notificacaoService).criar(
                eq(TipoNotificacao.CONTA_A_PAGAR_VENCENDO),
                eq(igrejaId),
                eq(tesoureiroId),
                contains("vence hoje!"),
                eq("/financeiro/contas-a-pagar")
        );

        verifyNoMoreInteractions(notificacaoService);
    }
}
