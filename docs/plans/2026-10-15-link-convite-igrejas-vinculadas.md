# Link de Convite de Congregações, Limpeza de Assinatura e Vínculo Unificado DOMUS-XXXXXX - Plano de Implementação

> **Data:** 2026-10-15  
> **Status:** Aguardando Aprovação no Gate 2  
> **Módulos Afetados:** `backend/api` (Igreja, Vínculo, Família, Assinatura), `frontend` (Assinatura, Igrejas Vinculadas, Convite Público)

---

## 1. Visão Geral e Meta (Goal)
Unificar a experiência de filiação de congregações no Domus baseada em **Link de Convite**, eliminando a fricção de digitação de códigos soltos e corrigindo os pontos de interface:
1. **Limpeza em `/configuracoes/assinatura`**: Remover o card `CompartilharConviteCongregacao` da aba de assinatura.
2. **Integração em `/configuracoes/igrejas-vinculadas`**:
   - Para igrejas com Plano Pro ou superior (`limiteCongregacoes > 0`): exibir o card de **Link de Convite** (`CompartilharConviteCongregacao`) com botões "Copiar Link" e "Enviar pelo WhatsApp".
   - Para igrejas com Plano Básico (`limiteCongregacoes == 0`): exibir banner informativo de recurso bloqueado com botão de upgrade para o Plano Pro.
3. **Unificação do Formato de Código (`DOMUS-XXXXXX`)**:
   - Descontinuar o formato legado `XK4P-2M7Q`.
   - Gerar códigos no padrão unificado `DOMUS-XXXXXX` via `CodigoConviteService`.
   - Campo "Entrar num grupo" aceita o código `DOMUS-XXXXXX` ou a URL completa do convite.
4. **Vínculo de Congregação Existente**:
   - Igreja independente que ingressa via código/link da matriz tem seu limite verificado com lock pessimista, torna-se filha da matriz e tem `status_assinatura` atualizado para `ATIVA` (coberta pela matriz).
   - Tela pública `/convite/congregacao` oferece atalho para líderes que já possuem conta/igreja vincularem sua igreja existente diretamente.

---

## 2. Restrições Globais
- **Multi-Tenant Estrito**: `igreja_id` derivado unicamente do token JWT no backend.
- **Regra dos 2 Níveis**: Uma congregação não pode ter congregações filhas.
- **Mobile First Real**: Layouts adaptados para viewports de 320px a 767px com botões de toque adequados e sem quebra horizontal.
- **TDD Rigoroso**: Todo comportamento novo coberto por testes unitários e de integração antes de ser considerado concluído.

---

## 3. Tarefas de Implementação

### Task 1: Migration Flyway - Ajuste de Tamanho do Código de Vínculo (@dev-database)
**Files:**
- Create: `backend/api/src/main/resources/db/migration/V50__ajustar_tamanho_codigo_vinculo.sql`
- [ ] **Step 1:** Criar migration `V50__ajustar_tamanho_codigo_vinculo.sql` aumentando a coluna `codigo_vinculo` de `VARCHAR(9)` para `VARCHAR(20)` na tabela `igreja`.
- [ ] **Step 2:** Validar execução da migration via teste com Testcontainers.

### Task 2: Backend - Unificação de Geração e Consumo de Códigos DOMUS-XXXXXX (@dev-back)
**Files:**
- Modify: `backend/api/src/main/java/com/domus/api/modules/igreja/familia/VinculoService.java`
- Modify: `backend/api/src/main/java/com/domus/api/modules/igreja/familia/CodigoVinculoGenerator.java`
- Modify: `backend/api/src/main/java/com/domus/api/modules/igreja/CodigoConviteService.java`
- Test: `backend/api/src/test/java/com/domus/api/modules/igreja/familia/VinculoServiceTest.java`
- [ ] **Step 1:** Escrever testes unitários em `VinculoServiceTest` para:
  - Recusa de geração de código para matriz no plano BÁSICO (`PlanoLimiteExcedidoException`).
  - Geração de código no formato `DOMUS-XXXXXX` para matriz no plano PRO.
  - Vínculo de igreja existente com código `DOMUS-XXXXXX`, conferindo transição de `statusAssinatura` para `ATIVA`.
- [ ] **Step 2:** Atualizar `CodigoVinculoGenerator` para reconhecer e normalizar `DOMUS-XXXXXX` (e extrair código caso o usuário cole a URL inteira).
- [ ] **Step 3:** Atualizar `VinculoService.gerarCodigo`:
  - Validar plano da igreja (`limiteCongregacoes > 0`).
  - Chamar `CodigoConviteService.gerarCodigo(matriz)` e persistir em `igreja.codigo_vinculo`.
- [ ] **Step 4:** Atualizar `VinculoService.entrarNaFamilia`:
  - Aceitar `DOMUS-XXXXXX` buscando tanto em `CodigoConviteCongregacao` quanto `findByCodigoVinculo`.
  - Travar matriz com lock pessimista e validar limite de congregações.
  - Atualizar `igrejaFilha.setStatusAssinatura(StatusAssinatura.ATIVA)`.
  - Marcar convite como consumido em `codigo_convite_congregacao`.
- [ ] **Step 5:** Rodar `mvn test -Dtest=VinculoServiceTest` e garantir 100% verde.

### Task 3: Backend - Validação de Controllers e Integração (@dev-back)
**Files:**
- Modify: `backend/api/src/main/java/com/domus/api/modules/igreja/familia/VinculoController.java`
- Test: `backend/api/src/test/java/com/domus/api/modules/igreja/familia/VinculoControllerTest.java`
- [ ] **Step 1:** Atualizar/criar testes em `VinculoControllerTest` para `POST /igrejas-vinculadas/codigo` e `POST /igrejas-vinculadas/entrar`.
- [ ] **Step 2:** Rodar `mvn test -Dtest=VinculoControllerTest,CadastroCongregacaoControllerTest` e verificar aprovação.

### Task 4: Frontend - Limpeza da Página de Assinatura (@dev-front)
**Files:**
- Modify: `frontend/src/app/(app)/configuracoes/assinatura/page.tsx`
- [ ] **Step 1:** Remover o import e a renderização do componente `CompartilharConviteCongregacao` em `assinatura/page.tsx`.
- [ ] **Step 2:** Testar compilação do front (`npm run build` ou `npm run test`).

### Task 5: Frontend - Integração do Link de Convite em Igrejas Vinculadas (@dev-front / @dev-design)
**Files:**
- Modify: `frontend/src/app/(app)/configuracoes/igrejas-vinculadas/page.tsx`
- Modify: `frontend/src/app/(app)/configuracoes/igrejas-vinculadas/vinculadas.module.css`
- Test: `frontend/src/app/(app)/configuracoes/igrejas-vinculadas/__tests__/IgrejasVinculadasPage.test.tsx`
- [ ] **Step 1:** Escrever teste de componente para renderização do card de convite ou aviso de upgrade.
- [ ] **Step 2:** Integrar consulta de assinatura (`useAssinaturaStatus`) ou dados do plano na tela.
- [ ] **Step 3:** Se `limiteCongregacoes == 0` (Básico): renderizar card de bloqueio com botão "Fazer upgrade para liberar filiais".
- [ ] **Step 4:** Se `limiteCongregacoes > 0` (Pro+): renderizar `CompartilharConviteCongregacao` exibindo o link gerado pelo backend.
- [ ] **Step 5:** No formulário "Entrar num grupo", atualizar placeholder para `DOMUS-XXXXXX` e aceitar código ou link de convite colado.
- [ ] **Step 6:** Executar testes Vitest e validar sucesso.

### Task 6: Frontend - Rota Pública de Convite com Atalho de Igreja Existente (@dev-front)
**Files:**
- Modify: `frontend/src/app/(public)/convite/congregacao/page.tsx`
- Test: `frontend/src/app/(public)/convite/congregacao/__tests__/ConviteCongregacaoPage.test.tsx`
- [ ] **Step 1:** Atualizar teste unitário `ConviteCongregacaoPage.test.tsx` testando ação para igreja existente.
- [ ] **Step 2:** Adicionar na tela de sucesso validada a opção: "Já possui uma igreja cadastrada no Domus? Clique aqui para vincular".
- [ ] **Step 3:** Redirecionar para `/configuracoes/igrejas-vinculadas?codigo=DOMUS-XXXX` ou chamar mutação se logado.
- [ ] **Step 4:** Rodar testes do Vitest e validar aprovação.

### Task 7: Validação End-to-End e Regressão Geral (@dev-qa)
**Files:**
- Modify: `frontend/e2e/saas-assinatura-limites.spec.ts`
- [ ] **Step 1:** Executar suíte completa de backend: `cd backend/api && mvn test -Dtest=VinculoServiceTest,VinculoControllerTest,CadastroCongregacaoControllerTest,CodigoConviteServiceTest`.
- [ ] **Step 2:** Executar suíte Vitest: `cd frontend && npx vitest run`.
- [ ] **Step 3:** Executar testes E2E Playwright: `cd frontend && npx playwright test e2e/saas-assinatura-limites.spec.ts`.
