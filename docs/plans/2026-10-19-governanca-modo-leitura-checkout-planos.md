# Governança de Roles no Modo Leitura, Modal Global Unificado e Checkout Limpo - Plano de Implementação

> **Data:** 2026-10-19  
> **Status:** Aguardando Aprovação no Gate 2  
> **Módulos Afetados:** `backend/api` (SecurityFilter, Assinatura, Cache), `frontend` (Planos, Assinatura, ModalLeituraGlobal, Interceptor, Layout)

---

## 1. Visão Geral e Meta (Goal)
Garantir governança estrita de permissões e experiência de usuário padronizada em modo somente leitura:
1. **Diferenciação Semântica no Backend (HTTP 402)**:
   - Se pausada por desvinculação da matriz ou sem plano: código `ASSINATURA_PAUSADA_DESVINCULADA`.
   - Se pausada por falha de pagamento no cartão: código `ASSINATURA_PAUSADA_LEITURA_APENAS`.
2. **Desbloqueio Imediato Pós-Contratação**:
   - `AssinaturaService.contratarPlano`: invalida o cache do principal (`PrincipalCache`) no Redis para todos os usuários da igreja.
   - Frontend recarrega a sessão via `authService.me()` atualizando o `authStore.statusAssinatura = 'ATIVA'`.
3. **Modal Global Unificado (`ModalAvisoModoLeitura`)**:
   - Interceptor Axios em `api.ts` captura 402 de escrita em toda a aplicação.
   - **Para `ADMIN_IGREJA`**: exibe motivo real e botão de ação contextual (levar para `/planos` ou abrir `ModalAtualizarCartao`).
   - **Para Não-Admin (`LIDER`, `ACESSO_COMUM`)**: mensagem amigável para contatar o administrador da igreja + botão único "Fechar".
4. **Remoção de Falsos-Positivos no Cadastro de Pessoas**:
   - `useCadastrarPessoa.ts`: não abre `ModalLimiteExcedido` quando o erro for 402 de assinatura pausada.
5. **Governança por Perfil em `/configuracoes/assinatura` e `/planos`**:
   - `/configuracoes/assinatura`: botões de alteração, cartão e cancelamento exibidos apenas para admin.
   - `/planos`: se usuário logado não for admin, clique em plano abre modal "Acesso Restrito: Contate o administrador da sua igreja".
6. **Polimento Visual da Tela de Sucesso em `/planos`**:
   - Fundo 100% branco limpo, sem texto duplicado de catálogo, card de sucesso centralizado estilo eventos.

---

## 2. Restrições Globais
- **Multi-Tenant Estrito**: `igreja_id` derivado 100% do JWT.
- **Mobile First Real**: Modais com visual nativo, `.grabber` e respeito a viewports reduzidos.
- **TDD Rigoroso**: Testes unitários no backend (Mockito) e componentes no frontend (Vitest).

---

## 3. Tarefas de Implementação

### Task 1: Backend - Distinção de Códigos 402 e Invalidação de Cache de Usuários (@dev-back)
**Files:**
- Modify: `backend/api/src/main/java/com/domus/api/config/SecurityFilter.java`
- Modify: `backend/api/src/main/java/com/domus/api/modules/pagamento/assinatura/AssinaturaService.java`
- Test: `backend/api/src/test/java/com/domus/api/config/SecurityFilterTest.java`
- Test: `backend/api/src/test/java/com/domus/api/modules/pagamento/assinatura/AssinaturaServiceTest.java`

- [ ] **Step 1:** Escrever teste em `SecurityFilterTest` para diferenciar retorno 402 com `ASSINATURA_PAUSADA_DESVINCULADA` (quando motivo for `DESVINCULADA_MATRIZ` ou plano for nulo) e `ASSINATURA_PAUSADA_LEITURA_APENAS` (quando pendência financeira).
- [ ] **Step 2:** Atualizar `SecurityFilter.java` com a lógica condicional de código e mensagem de erro.
- [ ] **Step 3:** Escrever teste em `AssinaturaServiceTest` verificando que `contratarPlano` invalida o cache de todos os usuários da igreja via `principalCacheService.invalidar`.
- [ ] **Step 4:** Atualizar `AssinaturaService.contratarPlano` chamando `usuarioRepository.findIdsAtivosPorIgreja(igrejaId).forEach(principalCacheService::invalidar)`.
- [ ] **Step 5:** Rodar `mvn test -Dtest=SecurityFilterTest,AssinaturaServiceTest` e garantir aprovação.

### Task 2: Frontend - Modal Global Unificado de Modo Leitura e Interceptor Axios (@dev-front)
**Files:**
- Create: `frontend/src/store/modoLeituraStore.ts`
- Create: `frontend/src/components/common/ModalAvisoModoLeitura/ModalAvisoModoLeitura.tsx`
- Create: `frontend/src/components/common/ModalAvisoModoLeitura/ModalAvisoModoLeitura.module.css`
- Modify: `frontend/src/lib/api.ts`
- Modify: `frontend/src/app/(app)/layout.tsx`
- Modify: `frontend/src/hooks/pessoa/useCadastrarPessoa.ts`
- Test: `frontend/src/components/common/ModalAvisoModoLeitura/__tests__/ModalAvisoModoLeitura.test.tsx`

- [ ] **Step 1:** Criar `modoLeituraStore.ts` gerenciando abertura do modal, tipo do bloqueio (`DESVINCULADA` vs `CARTAO_PENDENTE`) e mensagem.
- [ ] **Step 2:** Criar componente `ModalAvisoModoLeitura`:
  - Se `ADMIN_IGREJA`: exibe diagnóstico e botão de ação contextual (se desvinculada: "Ver Planos" para `/planos`; se cartão: abre `ModalAtualizarCartao`).
  - Se outra role (`LIDER`, `ACESSO_COMUM`): texto amigável pedindo para procurar o admin da igreja + botão único "Fechar".
- [ ] **Step 3:** Integrar no interceptor de erro do `api.ts`: quando status for 402 e código for `ASSINATURA_PAUSADA_*`, abrir o modal global.
- [ ] **Step 4:** Em `useCadastrarPessoa.ts`, abrir `ModalLimiteExcedido` somente quando `error === 'PLANO_LIMITE_EXCEDIDO'`, sem capturar 402 de assinatura pausada.
- [ ] **Step 5:** Renderizar `ModalAvisoModoLeitura` no `frontend/src/app/(app)/layout.tsx`.

### Task 3: Frontend - Proteção em `/planos` e `/configuracoes/assinatura` (@dev-front / @dev-design)
**Files:**
- Modify: `frontend/src/app/(app)/configuracoes/assinatura/page.tsx`
- Modify: `frontend/src/components/landing/TabelaPlanos.tsx`
- Create: `frontend/src/components/landing/ModalAcessoRestritoPlano.tsx`
- Test: `frontend/src/components/landing/__tests__/TabelaPlanos.test.tsx`

- [ ] **Step 1:** Em `assinatura/page.tsx`, garantir que botões de alteração, cartão e cancelamento fiquem ocultos para não-admins.
- [ ] **Step 2:** Em `TabelaPlanos.tsx`, verificar permissão: se usuário logado não for admin, clique em "Contratar plano" abre `ModalAcessoRestritoPlano` avisando para contatar o administrador.
- [ ] **Step 3:** Escrever teste no Vitest garantindo que usuário comum não abre checkout de plano.

### Task 4: Frontend - Refinamento Visual de Sucesso em `/planos` (@dev-design)
**Files:**
- Modify: `frontend/src/app/(public)/planos/page.tsx`
- Modify: `frontend/src/components/landing/TabelaPlanos.tsx`
- Modify: `frontend/src/components/module/assinatura/SucessoContratacaoPlano.module.css`

- [ ] **Step 1:** Em `planos/page.tsx`, quando a compra for concluída com sucesso, não renderizar o cabeçalho `Escolha o plano ideal...`.
- [ ] **Step 2:** Em `SucessoContratacaoPlano.module.css`, remover background radial e caixas extras, deixando apenas fundo branco e card centralizado.

### Task 5: Validação Geral e Bateria de Testes (@dev-qa)
- [ ] **Step 1:** Executar testes do backend: `mvn test -Dtest=SecurityFilterTest,AssinaturaServiceTest,VinculoServiceTest,VinculoControllerTest`.
- [ ] **Step 2:** Executar testes do frontend: `npx vitest run`.
- [ ] **Step 3:** Validar ausência de erros de compilação: `npx tsc --noEmit`.
