package com.domus.api.modules.auth;

import com.domus.api.modules.auth.DTO.ChangePasswordDTO;
import com.domus.api.modules.usuario.Usuario;
import com.domus.api.modules.usuario.UsuarioCapacidadeRepository;
import com.domus.api.modules.usuario.UsuarioRepository;
import com.domus.api.shared.exception.BusinessException;
import com.domus.api.shared.security.LoginAttemptService;
import com.domus.api.shared.security.RefreshTokenService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class AuthServiceTest {

    AuthenticationManager authenticationManager;
    com.domus.api.config.TokenService tokenService;
    RefreshTokenService refreshTokenService;
    LoginAttemptService loginAttemptService;
    UsuarioRepository usuarioRepository;
    UsuarioCapacidadeRepository capacidadeRepository;
    PasswordEncoder passwordEncoder;
    com.domus.api.modules.termos.TermoAceiteService termoAceiteService;
    AuthService service;

    UUID usuarioId = UUID.randomUUID();

    @BeforeEach
    void setup() {
        authenticationManager = mock(AuthenticationManager.class);
        tokenService = mock(com.domus.api.config.TokenService.class);
        refreshTokenService = mock(RefreshTokenService.class);
        loginAttemptService = mock(LoginAttemptService.class);
        usuarioRepository = mock(UsuarioRepository.class);
        passwordEncoder = mock(PasswordEncoder.class);
        capacidadeRepository = mock(UsuarioCapacidadeRepository.class);
        termoAceiteService = mock(com.domus.api.modules.termos.TermoAceiteService.class);
        service = new AuthService(authenticationManager, tokenService, refreshTokenService,
                loginAttemptService, usuarioRepository, passwordEncoder, capacidadeRepository, termoAceiteService);
    }

    private Usuario usuarioComSenha(String hash) {
        Usuario u = new Usuario();
        u.setId(usuarioId);
        u.setSenhaHash(hash);
        return u;
    }

    @Test
    void alterarSenha_senhaAtualErrada_lancaErro() {
        Usuario usuario = usuarioComSenha("hash-antigo");
        when(usuarioRepository.findById(usuarioId)).thenReturn(Optional.of(usuario));
        when(passwordEncoder.matches("errada", "hash-antigo")).thenReturn(false);

        var data = new ChangePasswordDTO("errada", "novaSenha123");

        assertThatThrownBy(() -> service.alterarSenha(usuarioId, "token-x", data))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("atual");
    }

    @Test
    void alterarSenha_contaSoGoogle_lancaContaSemSenha() {
        Usuario usuario = usuarioComSenha(null);
        when(usuarioRepository.findById(usuarioId)).thenReturn(Optional.of(usuario));

        var data = new ChangePasswordDTO("qualquer", "novaSenha123");

        assertThatThrownBy(() -> service.alterarSenha(usuarioId, "token-x", data))
                .isInstanceOf(BusinessException.class)
                .satisfies(e -> org.assertj.core.api.Assertions.assertThat(
                        ((BusinessException) e).getCodigo()).isEqualTo("CONTA_SEM_SENHA"));
    }

    @Test
    void alterarSenha_sucesso_atualizaHashERevogaOutrasSessoes() {
        Usuario usuario = usuarioComSenha("hash-antigo");
        when(usuarioRepository.findById(usuarioId)).thenReturn(Optional.of(usuario));
        when(passwordEncoder.matches("correta", "hash-antigo")).thenReturn(true);
        when(passwordEncoder.encode("novaSenha123")).thenReturn("hash-novo");
        when(usuarioRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        var data = new ChangePasswordDTO("correta", "novaSenha123");
        service.alterarSenha(usuarioId, "token-atual", data);

        verify(usuarioRepository).save(argThat(u -> "hash-novo".equals(u.getSenhaHash())));
        verify(refreshTokenService).revogarTodasSessoesExceto(usuarioId, "token-atual");
    }

    @Test
    void login_tenantSuspenso_lancaExcecaoComMotivo() {
        var igreja = new com.domus.api.modules.igreja.Igreja();
        igreja.setId(UUID.randomUUID());
        igreja.setStatusTenant(com.domus.api.modules.igreja.StatusTenant.SUSPENSO);
        igreja.setMotivoSuspensao("Falta de pagamento");

        var pessoa = new com.domus.api.modules.pessoa.Pessoa();
        pessoa.setEmail("user@igreja.com");

        Usuario usuario = usuarioComSenha("hash");
        usuario.setPessoa(pessoa);
        usuario.setIgreja(igreja);

        var auth = mock(org.springframework.security.core.Authentication.class);
        when(auth.getPrincipal()).thenReturn(usuario);
        when(authenticationManager.authenticate(any())).thenReturn(auth);
        when(usuarioRepository.findByEmail("user@igreja.com")).thenReturn(Optional.of(usuario));

        var data = new com.domus.api.modules.auth.DTO.AuthenticationDTO("user@igreja.com", "senha123");

        assertThatThrownBy(() -> service.login(data))
                .isInstanceOf(BusinessException.class)
                .satisfies(e -> {
                    BusinessException be = (BusinessException) e;
                    org.assertj.core.api.Assertions.assertThat(be.getCodigo()).isEqualTo("TENANT_SUSPENSO");
                    org.assertj.core.api.Assertions.assertThat(be.getMessage()).isEqualTo("Falta de pagamento");
                });
    }

    @Test
    void login_filialComMatrizSuspensa_lancaExcecaoComMotivoDaMatriz() {
        var matriz = new com.domus.api.modules.igreja.Igreja();
        matriz.setId(UUID.randomUUID());
        matriz.setStatusTenant(com.domus.api.modules.igreja.StatusTenant.SUSPENSO);
        matriz.setMotivoSuspensao("Sede suspensa judicialmente");

        var filial = new com.domus.api.modules.igreja.Igreja();
        filial.setId(UUID.randomUUID());
        filial.setStatusTenant(com.domus.api.modules.igreja.StatusTenant.ATIVO);
        filial.setIgrejaMae(matriz);

        var pessoa = new com.domus.api.modules.pessoa.Pessoa();
        pessoa.setEmail("user@filial.com");

        Usuario usuario = usuarioComSenha("hash");
        usuario.setPessoa(pessoa);
        usuario.setIgreja(filial);

        var auth = mock(org.springframework.security.core.Authentication.class);
        when(auth.getPrincipal()).thenReturn(usuario);
        when(authenticationManager.authenticate(any())).thenReturn(auth);
        when(usuarioRepository.findByEmail("user@filial.com")).thenReturn(Optional.of(usuario));

        var data = new com.domus.api.modules.auth.DTO.AuthenticationDTO("user@filial.com", "senha123");

        assertThatThrownBy(() -> service.login(data))
                .isInstanceOf(BusinessException.class)
                .satisfies(e -> {
                    BusinessException be = (BusinessException) e;
                    org.assertj.core.api.Assertions.assertThat(be.getCodigo()).isEqualTo("TENANT_SUSPENSO");
                    org.assertj.core.api.Assertions.assertThat(be.getMessage()).isEqualTo("Sede suspensa judicialmente");
                });
    }
}
