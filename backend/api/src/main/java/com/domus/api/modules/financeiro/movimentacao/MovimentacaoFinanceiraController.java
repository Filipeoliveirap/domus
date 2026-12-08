package com.domus.api.modules.financeiro.movimentacao;

import com.domus.api.modules.financeiro.movimentacao.DTOs.*;
import com.domus.api.shared.DTO.PagedResponse;
import com.domus.api.shared.security.Permissoes;
import com.domus.api.shared.security.UsuarioAutenticado;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.validation.annotation.Validated;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.UUID;

@RestController
@RequestMapping("/movimentacoes")
@RequiredArgsConstructor
@Validated
public class MovimentacaoFinanceiraController {

    private final MovimentacaoFinanceiraService service;
    private final UsuarioAutenticado usuarioAutenticado;

    private void exigirConsultaFinanceira() {
        if (!Permissoes.podeVerFinanceiro(usuarioAutenticado.getRole(),
                usuarioAutenticado.getCapacidadesExtras())) {
            throw new AccessDeniedException(
                    "Você não tem permissão para consultar o financeiro.");
        }
    }

    private void exigirGestaoFinanceira() {
        if (!Permissoes.podeGerenciarFinanceiro(usuarioAutenticado.getRole(),
                usuarioAutenticado.getCapacidadesExtras())) {
            throw new AccessDeniedException(
                    "Você não tem permissão para alterar o financeiro.");
        }
    }

    @GetMapping
    public PagedResponse<MovimentacaoResponse> listar(
            @RequestParam(required = false) TipoMovimentacao tipo,
            @RequestParam(required = false) UUID categoriaId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataInicio,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataFim,
            @RequestParam(required = false) @Size(max = 200, message = "Termo de busca muito longo.") String q,
            @RequestParam(required = false) UUID pessoaId,
            @PageableDefault(size = 15) Pageable pageable) {
        exigirConsultaFinanceira();
        UUID igrejaId = usuarioAutenticado.getIgrejaId();
        return service.listar(igrejaId, tipo, categoriaId, dataInicio, dataFim, q, pessoaId, pageable);
    }

    @GetMapping("/totais")
    public MovimentacaoTotaisResponse totais(
            @RequestParam(required = false) TipoMovimentacao tipo,
            @RequestParam(required = false) UUID categoriaId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataInicio,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataFim,
            @RequestParam(required = false) @Size(max = 200, message = "Termo de busca muito longo.") String q,
            @RequestParam(required = false) UUID pessoaId) {
        exigirConsultaFinanceira();
        UUID igrejaId = usuarioAutenticado.getIgrejaId();
        return service.totais(igrejaId, tipo, categoriaId, dataInicio, dataFim, q, pessoaId);
    }

    @GetMapping("/{id}")
    public MovimentacaoResponse buscar(@PathVariable UUID id) {
        exigirConsultaFinanceira();
        UUID igrejaId = usuarioAutenticado.getIgrejaId();
        return service.buscarPorId(id, igrejaId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public MovimentacaoResponse cadastrar(@Valid @RequestBody MovimentacaoRequestDTO dto) {
        exigirGestaoFinanceira();
        UUID igrejaId = usuarioAutenticado.getIgrejaId();
        UUID usuarioId = usuarioAutenticado.getUsuarioId();
        return service.cadastrar(dto, igrejaId, usuarioId);
    }

    @PutMapping("/{id}")
    public MovimentacaoResponse atualizar(@PathVariable UUID id, @Valid @RequestBody MovimentacaoRequestDTO dto) {
        exigirGestaoFinanceira();
        UUID igrejaId = usuarioAutenticado.getIgrejaId();
        UUID usuarioId = usuarioAutenticado.getUsuarioId();
        return service.atualizar(id, dto, igrejaId, usuarioId);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void arquivar(@PathVariable UUID id) {
        exigirGestaoFinanceira();
        UUID igrejaId = usuarioAutenticado.getIgrejaId();
        service.arquivar(id, igrejaId);
    }

    @GetMapping("/arquivadas")
    public java.util.List<MovimentacaoArquivadaResponse> arquivadas() {
        exigirConsultaFinanceira();
        return service.listarArquivadas(usuarioAutenticado.getIgrejaId());
    }

    @PostMapping("/{id}/restaurar")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void restaurar(@PathVariable UUID id) {
        exigirGestaoFinanceira();
        service.restaurar(id, usuarioAutenticado.getIgrejaId());
    }

    @DeleteMapping("/{id}/definitivo")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void excluirDefinitivo(@PathVariable UUID id) {
        exigirGestaoFinanceira();
        service.excluirDefinitivo(id, usuarioAutenticado.getIgrejaId());
    }
}