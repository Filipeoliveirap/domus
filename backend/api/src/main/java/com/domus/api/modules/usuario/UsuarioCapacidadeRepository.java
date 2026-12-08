package com.domus.api.modules.usuario;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

public interface UsuarioCapacidadeRepository extends JpaRepository<UsuarioCapacidade, UsuarioCapacidadeId> {

    List<UsuarioCapacidade> findByUsuarioId(UUID usuarioId);

    default List<String> buscarCapacidadesEfetivas(UUID usuarioId) {
        return buscarCapacidadesEfetivas(usuarioId, CapacidadeUsuario.FINANCEIRO_LEITURA.name());
    }

    @Query(value = """
            SELECT capacidade FROM usuario_capacidade WHERE usuario_id = :usuarioId
            UNION
            SELECT :consulta FROM usuario u JOIN igreja i ON i.id = u.igreja_id
            WHERE u.id = :usuarioId AND i.consulta_financeira_para_todos
            ORDER BY 1
            """, nativeQuery = true)
    List<String> buscarCapacidadesEfetivas(@Param("usuarioId") UUID usuarioId, @Param("consulta") String consulta);

    void deleteByUsuarioIdAndCapacidade(UUID usuarioId, String capacidade);

    void deleteByUsuarioId(UUID usuarioId);

    boolean existsByUsuarioIdAndCapacidade(UUID usuarioId, String capacidade);

    /** Quem concedeu a capacidade some do rastro se for excluído — metadado, não vale a pena preservar como texto. */
    @Modifying
    @Query(value = "UPDATE usuario_capacidade SET concedido_por_usuario_id = NULL WHERE concedido_por_usuario_id = :usuarioId", nativeQuery = true)
    void desvincularConcedidoPor(@Param("usuarioId") UUID usuarioId);

    /** Purga definitiva da igreja: usuario_capacidade não tem igreja_id própria, então filtra por subquery em usuario. */
    @Modifying
    @Query(value = "DELETE FROM usuario_capacidade WHERE usuario_id IN (SELECT id FROM usuario WHERE igreja_id = :igrejaId)", nativeQuery = true)
    void deleteAllByUsuarioIgrejaId(@Param("igrejaId") UUID igrejaId);
}
