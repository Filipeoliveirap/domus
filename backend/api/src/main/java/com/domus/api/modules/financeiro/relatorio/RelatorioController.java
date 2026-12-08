package com.domus.api.modules.financeiro.relatorio;

import com.domus.api.modules.financeiro.relatorio.DTOs.*;
import com.domus.api.modules.igreja.familia.FamiliaIgrejaService;
import com.domus.api.modules.pessoa.Vinculo;
import com.domus.api.shared.security.Permissoes;
import com.domus.api.shared.security.UsuarioAutenticado;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/relatorios")
@RequiredArgsConstructor
public class RelatorioController {

    private final RelatorioService service;
    private final FamiliaIgrejaService familiaService;
    private final UsuarioAutenticado usuarioAutenticado;

    private UUID escopo(UUID igrejaId) {
        var role = usuarioAutenticado.getRole();
        var capacidades = usuarioAutenticado.getCapacidadesExtras();
        if (!Permissoes.podeVerFinanceiro(role, capacidades)) {
            throw new AccessDeniedException("Você não tem permissão para consultar o financeiro.");
        }

        UUID propriaIgreja = usuarioAutenticado.getIgrejaId();
        if (igrejaId == null || igrejaId.equals(propriaIgreja)) {
            return propriaIgreja;
        }
        if (!Permissoes.podeGerenciarFinanceiro(role, capacidades)) {
            throw new AccessDeniedException("A consulta financeira é restrita à sua igreja.");
        }
        return familiaService.resolverEscopo(propriaIgreja, igrejaId);
    }

    @GetMapping("/resumo")
    public ResumoPeriodoResponse resumo(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataInicio,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataFim,
            @RequestParam(required = false) UUID igrejaId,
            @RequestParam(required = false) Vinculo vinculo) {
        return service.resumoPorPeriodo(escopo(igrejaId), dataInicio, dataFim, vinculo);
    }

    @GetMapping("/por-categoria")
    public List<CategoriaBreakdownResponse> porCategoria(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataInicio,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataFim,
            @RequestParam(required = false) UUID igrejaId,
            @RequestParam(required = false) Vinculo vinculo) {
        return service.porCategoria(escopo(igrejaId), dataInicio, dataFim, vinculo);
    }

    @GetMapping("/evolucao-mensal")
    public List<EvolucaoMensalResponse> evolucaoMensal(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataInicio,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataFim,
            @RequestParam(required = false) UUID igrejaId,
            @RequestParam(required = false) Vinculo vinculo) {
        return service.evolucaoMensal(escopo(igrejaId), dataInicio, dataFim, vinculo);
    }

    @GetMapping("/maior-lancamento")
    public MaiorLancamentoResponse maiorLancamento(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataInicio,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataFim,
            @RequestParam(required = false) UUID igrejaId,
            @RequestParam(required = false) Vinculo vinculo) {
        return service.maiorLancamento(escopo(igrejaId), dataInicio, dataFim, vinculo);
    }

    @GetMapping("/por-contribuinte")
    public List<ContribuinteBreakdownResponse> porContribuinte(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataInicio,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataFim,
            @RequestParam(required = false) UUID igrejaId,
            @RequestParam(required = false) Vinculo vinculo) {
        return service.porContribuinte(escopo(igrejaId), dataInicio, dataFim, vinculo);
    }
}