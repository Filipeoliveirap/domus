package com.domus.api.shared.security;

import com.domus.api.modules.anexo.Anexo;
import com.domus.api.modules.anexo.AnexoController;
import com.domus.api.modules.anexo.AnexoService;
import com.domus.api.modules.anexo.dto.AnexoUploadResponse;
import com.domus.api.modules.contapagar.ContaAPagarController;
import com.domus.api.modules.contapagar.ContaAPagarService;
import com.domus.api.modules.financeiro.balancete.BalanceteController;
import com.domus.api.modules.financeiro.balancete.BalanceteService;
import com.domus.api.modules.financeiro.categoria.CategoriaFinanceiraController;
import com.domus.api.modules.financeiro.categoria.CategoriaFinanceiraService;
import com.domus.api.modules.financeiro.movimentacao.MovimentacaoFinanceiraController;
import com.domus.api.modules.financeiro.movimentacao.MovimentacaoFinanceiraService;
import com.domus.api.modules.financeiro.relatorio.RelatorioController;
import com.domus.api.modules.financeiro.relatorio.RelatorioService;
import com.domus.api.modules.igreja.familia.FamiliaIgrejaService;
import com.domus.api.modules.igreja.familia.consolidado.ConsolidadoController;
import com.domus.api.modules.igreja.familia.consolidado.ConsolidadoService;
import com.domus.api.modules.usuario.CapacidadeUsuario;
import com.domus.api.shared.exception.GlobalExceptionHandler;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.LocalDate;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class FinanceiroLeituraControllerTest {

    private final UsuarioAutenticado usuario = mock(UsuarioAutenticado.class);
    private final MovimentacaoFinanceiraService movimentacoes = mock(MovimentacaoFinanceiraService.class);
    private final CategoriaFinanceiraService categorias = mock(CategoriaFinanceiraService.class);
    private final ContaAPagarService contas = mock(ContaAPagarService.class);
    private final AnexoService anexos = mock(AnexoService.class);
    private final FamiliaIgrejaService familia = mock(FamiliaIgrejaService.class);
    private final RelatorioService relatorios = mock(RelatorioService.class);
    private final BalanceteService balancetes = mock(BalanceteService.class);
    private final ConsolidadoService consolidados = mock(ConsolidadoService.class);

    private final UUID igreja = UUID.randomUUID();
    private final UUID id = UUID.randomUUID();
    private MockMvc mvc;

    @BeforeEach
    void configurar() {
        when(usuario.getRole()).thenReturn("ACESSO_COMUM");
        when(usuario.getIgrejaId()).thenReturn(igreja);
        when(usuario.getCapacidadesExtras()).thenReturn(Set.of(CapacidadeUsuario.FINANCEIRO_LEITURA.name()));
        mvc = MockMvcBuilders.standaloneSetup(
                        new MovimentacaoFinanceiraController(movimentacoes, usuario),
                        new CategoriaFinanceiraController(categorias, usuario),
                        new ContaAPagarController(contas, usuario),
                        new AnexoController(anexos, usuario),
                        new RelatorioController(relatorios, familia, usuario),
                        new BalanceteController(balancetes, usuario, familia),
                        new ConsolidadoController(consolidados, usuario, familia))
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    @Test
    void consultaDetalhesNoEscopoDaIgreja() throws Exception {
        mvc.perform(get("/movimentacoes/{id}", id)).andExpect(status().isOk());
        mvc.perform(get("/categorias/{id}", id)).andExpect(status().isOk());
        mvc.perform(get("/contas-a-pagar/{id}", id)).andExpect(status().isOk());

        verify(movimentacoes).buscarPorId(id, igreja);
        verify(categorias).buscarPorId(id, igreja);
        verify(contas).buscar(id, igreja);
    }

    @Test
    void abreComprovantesNoEscopoDaIgreja() throws Exception {
        byte[] arquivo = {1};
        when(anexos.ler(id, igreja)).thenReturn(arquivo);
        when(anexos.buscarParaVincular(id, igreja)).thenReturn(
                Anexo.builder().tipo("application/pdf").nomeOriginal("recibo.pdf").build());
        when(contas.lerAnexo(id, id, igreja)).thenReturn(arquivo);
        when(contas.buscarAnexoMeta(id, id, igreja)).thenReturn(
                new AnexoUploadResponse(id, "application/pdf", 1L, "recibo.pdf", ""));

        mvc.perform(get("/anexos/{id}", id))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Disposition", "inline; filename=\"recibo.pdf\""))
                .andExpect(content().bytes(arquivo));
        mvc.perform(get("/contas-a-pagar/{id}/anexos/{anexoId}", id, id))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Disposition", "inline; filename=\"recibo.pdf\""))
                .andExpect(content().bytes(arquivo));
    }

    @Test
    void bloqueiaEscritasSemChamarOsServicos() throws Exception {
        String movimentacao = """
                {"categoriaId":"%s","tipo":"ENTRADA","valor":42,"dataMovimentacao":"2026-12-08","contribuintes":[]}
                """.formatted(id);
        String categoria = """
                {"nome":"Dízimo","tipo":"ENTRADA"}
                """;
        String conta = """
                {"categoriaId":"%s","beneficiario":{"texto":"Fornecedor"},"valor":42,"vencimento":"2026-12-08"}
                """.formatted(id);
        MockMultipartFile arquivo = new MockMultipartFile("arquivo", "recibo.pdf", "application/pdf", new byte[]{1});
        List<MockHttpServletRequestBuilder> operacoes = List.of(
                json(post("/movimentacoes"), movimentacao),
                json(put("/movimentacoes/{id}", id), movimentacao),
                delete("/movimentacoes/{id}", id),
                post("/movimentacoes/{id}/restaurar", id),
                delete("/movimentacoes/{id}/definitivo", id),
                json(post("/categorias"), categoria),
                json(put("/categorias/{id}", id), categoria),
                delete("/categorias/{id}", id),
                post("/categorias/{id}/restaurar", id),
                delete("/categorias/{id}/definitivo", id),
                json(post("/contas-a-pagar"), conta),
                json(put("/contas-a-pagar/{id}", id), conta),
                json(patch("/contas-a-pagar/{id}", id), "{}"),
                delete("/contas-a-pagar/{id}", id),
                json(post("/contas-a-pagar/{id}/pagamentos", id), """
                        {"data":"2026-12-08","valorPago":42}
                        """),
                post("/contas-a-pagar/{id}/dar-baixa-restante", id),
                post("/contas-a-pagar/pagamentos/{id}/estorno", id),
                multipart("/contas-a-pagar/{id}/anexos", id).file(arquivo),
                delete("/contas-a-pagar/{id}/anexos/{anexoId}", id, id),
                multipart("/anexos").file(arquivo),
                delete("/anexos/{id}", id));

        for (var operacao : operacoes) {
            mvc.perform(operacao).andExpect(status().isForbidden());
        }
        verifyNoInteractions(movimentacoes, categorias, contas, anexos);
    }

    @Test
    void relatorioProprioPermitidoEFinanceiroDeCongregacoesBloqueado() throws Exception {
        LocalDate data = LocalDate.of(2026, 12, 8);
        mvc.perform(get("/relatorios/por-contribuinte")
                        .param("dataInicio", data.toString()).param("dataFim", data.toString()))
                .andExpect(status().isOk());
        verify(relatorios).porContribuinte(igreja, data, data, null);

        mvc.perform(get("/relatorios/por-contribuinte").param("igrejaId", UUID.randomUUID().toString())
                        .param("dataInicio", data.toString()).param("dataFim", data.toString()))
                .andExpect(status().isForbidden());
        mvc.perform(get("/relatorios/balancete-anual/congregacoes").param("ano", "2026"))
                .andExpect(status().isForbidden());
        mvc.perform(get("/relatorios/congregacoes")
                        .param("dataInicio", data.toString()).param("dataFim", data.toString()))
                .andExpect(status().isForbidden());
        verifyNoInteractions(familia, balancetes, consolidados);
    }

    private static MockHttpServletRequestBuilder json(MockHttpServletRequestBuilder request, String corpo) {
        return request.contentType(MediaType.APPLICATION_JSON).content(corpo);
    }
}
