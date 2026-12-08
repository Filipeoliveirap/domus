package com.domus.api.modules.igreja;

import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface IgrejaRepository extends JpaRepository<Igreja, UUID> {
    boolean existsByCnpj(String cnpj);

    Page<Igreja> findByNomeContainingIgnoreCaseOrCnpjContaining(String nome, String cnpj, org.springframework.data.domain.Pageable pageable);

    @Query("""
        SELECT i FROM Igreja i
        WHERE (:busca IS NULL OR :busca = ''
               OR LOWER(i.nome) LIKE LOWER(CONCAT('%', :busca, '%'))
               OR i.cnpj LIKE CONCAT('%', :busca, '%'))
          AND (:statusTenant IS NULL OR i.statusTenant = :statusTenant)
          AND (:plano IS NULL OR i.plano = :plano)
        ORDER BY i.createdAt DESC
    """)
    Page<Igreja> buscarTenantsComFiltros(
            @Param("busca") String busca,
            @Param("statusTenant") StatusTenant statusTenant,
            @Param("plano") PlanoAssinatura plano,
            Pageable pageable);

    long countByStatusTenant(StatusTenant statusTenant);

    long countByStatusAssinatura(StatusAssinatura statusAssinatura);

    List<Igreja> findByStatusTenantAndStatusAssinaturaAndIgrejaMaeIsNull(StatusTenant statusTenant, StatusAssinatura statusAssinatura);

    @Query("""
        SELECT i.id, i.nome, i.plano, COUNT(p.id)
        FROM Igreja i
        LEFT JOIN Pessoa p ON p.igreja.id = i.id
        WHERE i.statusTenant = com.domus.api.modules.igreja.StatusTenant.ATIVO
        GROUP BY i.id, i.nome, i.plano
    """)
    List<Object[]> buscarContagemPessoasPorIgrejaAtiva();

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT i FROM Igreja i WHERE i.id = :id")
    Optional<Igreja> buscarComLock(@Param("id") UUID id);

    Optional<Igreja> findByCodigoVinculo(String codigoVinculo);

    /** "Sou mãe?" é ter pelo menos uma filha — não é possuir um código. */
    boolean existsByIgrejaMaeId(UUID igrejaMaeId);

    long countByIgrejaMaeId(UUID igrejaMaeId);

    List<Igreja> findByIgrejaMaeId(UUID igrejaMaeId);

    Optional<Igreja> findByMpPreapprovalId(String mpPreapprovalId);

    List<Igreja> findByIgrejaMaeIdOrderByNomeAsc(UUID igrejaMaeId);

    /** Só os ids das filhas — evita carregar entidade à toa no cálculo da família. */
    @Query("SELECT i.id FROM Igreja i WHERE i.igrejaMae.id = :maeId")
    List<UUID> buscarIdsDasFilhas(@Param("maeId") UUID maeId);

    @Modifying
    @Query(value = """
        UPDATE igreja
           SET atualizado_por_texto = CASE WHEN atualizado_por_usuario_id = :usuarioId THEN :nome ELSE atualizado_por_texto END,
               atualizado_por_usuario_id = CASE WHEN atualizado_por_usuario_id = :usuarioId THEN NULL ELSE atualizado_por_usuario_id END,
               vinculado_por_texto = CASE WHEN vinculado_por_usuario_id = :usuarioId THEN :nome ELSE vinculado_por_texto END,
               vinculado_por_usuario_id = CASE WHEN vinculado_por_usuario_id = :usuarioId THEN NULL ELSE vinculado_por_usuario_id END
         WHERE atualizado_por_usuario_id = :usuarioId OR vinculado_por_usuario_id = :usuarioId
        """, nativeQuery = true)
    int desvincularUsuario(@Param("usuarioId") UUID usuarioId, @Param("nome") String nome);

    /** Toda igreja com exclusão agendada — o job varre esta lista todo dia. */
    @Query("SELECT i FROM Igreja i WHERE i.exclusaoAgendadaEm IS NOT NULL")
    List<Igreja> buscarComExclusaoAgendada();

    @Modifying
    @Query(value = """
        UPDATE igreja
           SET exclusao_agendada_em = :agora, exclusao_agendada_por_usuario_id = :usuarioId
         WHERE id = :igrejaId
        """, nativeQuery = true)
    void marcarExclusaoAgendada(@Param("igrejaId") UUID igrejaId,
                                 @Param("usuarioId") UUID usuarioId,
                                 @Param("agora") java.time.LocalDateTime agora);

    @Modifying
    @Query(value = """
        UPDATE igreja
           SET exclusao_agendada_em = NULL, exclusao_agendada_por_usuario_id = NULL
         WHERE id = :igrejaId
        """, nativeQuery = true)
    void cancelarExclusaoAgendada(@Param("igrejaId") UUID igrejaId);

    @Modifying
    @Query(value = "UPDATE igreja SET logo_foto_id = NULL WHERE id = :igrejaId", nativeQuery = true)
    void limparLogoFoto(@Param("igrejaId") UUID igrejaId);

    @Modifying
    @Query(value = """
        UPDATE igreja
           SET igreja_mae_id = NULL, vinculado_em = NULL, vinculado_por_usuario_id = NULL
         WHERE id IN (:idsFilhas)
        """, nativeQuery = true)
    void desvincularFamiliaEmLote(@Param("idsFilhas") List<UUID> idsFilhas);

    /** Zera as três FKs de `igreja` para `usuario` (na própria igreja e em qualquer filha
     *  vinculada) antes da purga apagar os usuários — senão a FK recusa o DELETE. */
    @Modifying
    @Query(value = """
        UPDATE igreja
           SET atualizado_por_usuario_id = NULL,
               vinculado_por_usuario_id = NULL,
               exclusao_agendada_por_usuario_id = NULL
         WHERE atualizado_por_usuario_id IN (SELECT id FROM usuario WHERE igreja_id = :igrejaId)
            OR vinculado_por_usuario_id IN (SELECT id FROM usuario WHERE igreja_id = :igrejaId)
            OR exclusao_agendada_por_usuario_id IN (SELECT id FROM usuario WHERE igreja_id = :igrejaId)
        """, nativeQuery = true)
    void limparReferenciasDeUsuario(@Param("igrejaId") UUID igrejaId);
}
