package com.domus.api.modules.usuario;

import com.domus.api.shared.testcontainers.PostgresTestContainerSupport;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.AutoConfigureTestDatabase;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
class UsuarioCapacidadeRepositoryTest implements PostgresTestContainerSupport {

    @Autowired EntityManager em;
    @Autowired UsuarioCapacidadeRepository capacidades;

    @Test
    void consultaColetivaRestringeIgrejaEPreservaConcessoesIndividuaisAoRevogar() {
        UUID primeira = igreja("primeira");
        UUID segunda = igreja("segunda");
        UUID leitor = usuario(primeira);
        UUID secretario = usuario(primeira);
        UUID externo = usuario(segunda);

        conceder(leitor, CapacidadeUsuario.FINANCEIRO_LEITURA);
        conceder(secretario, CapacidadeUsuario.SECRETARIO);
        assertThat(capacidades.buscarCapacidadesEfetivas(leitor)).containsExactly("FINANCEIRO_LEITURA");
        assertThat(capacidades.buscarCapacidadesEfetivas(secretario)).containsExactly("SECRETARIO");

        consultaColetiva(primeira, true);
        assertThat(capacidades.buscarCapacidadesEfetivas(leitor)).containsExactly("FINANCEIRO_LEITURA");
        assertThat(capacidades.buscarCapacidadesEfetivas(secretario))
                .containsExactlyInAnyOrder("SECRETARIO", "FINANCEIRO_LEITURA");
        assertThat(capacidades.buscarCapacidadesEfetivas(externo)).isEmpty();

        consultaColetiva(primeira, false);
        assertThat(capacidades.buscarCapacidadesEfetivas(leitor)).containsExactly("FINANCEIRO_LEITURA");
        assertThat(capacidades.buscarCapacidadesEfetivas(secretario)).containsExactly("SECRETARIO");
        assertThat(capacidades.buscarCapacidadesEfetivas(externo)).isEmpty();
    }

    private UUID igreja(String nome) {
        return (UUID) em.createNativeQuery("INSERT INTO igreja (nome, email) VALUES (:nome, :email) RETURNING id")
                .setParameter("nome", nome)
                .setParameter("email", UUID.randomUUID() + "@teste.com")
                .getSingleResult();
    }

    private UUID usuario(UUID igreja) {
        UUID pessoa = (UUID) em.createNativeQuery("""
                INSERT INTO pessoa (igreja_id, nome, email) VALUES (:igreja, 'Pessoa', :email) RETURNING id
                """).setParameter("igreja", igreja)
                .setParameter("email", UUID.randomUUID() + "@teste.com").getSingleResult();
        return (UUID) em.createNativeQuery("""
                INSERT INTO usuario (igreja_id, pessoa_id, role_id, ativo)
                SELECT :igreja, :pessoa, id, true FROM role WHERE nome = 'ACESSO_COMUM' RETURNING id
                """).setParameter("igreja", igreja).setParameter("pessoa", pessoa).getSingleResult();
    }

    private void conceder(UUID usuario, CapacidadeUsuario capacidade) {
        em.createNativeQuery("INSERT INTO usuario_capacidade (usuario_id, capacidade) VALUES (:usuario, :capacidade)")
                .setParameter("usuario", usuario).setParameter("capacidade", capacidade.name()).executeUpdate();
    }

    private void consultaColetiva(UUID igreja, boolean habilitada) {
        em.createNativeQuery("UPDATE igreja SET consulta_financeira_para_todos = :habilitada WHERE id = :igreja")
                .setParameter("habilitada", habilitada).setParameter("igreja", igreja).executeUpdate();
    }
}
