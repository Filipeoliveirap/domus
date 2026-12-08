# Cobrança de Assinatura SaaS Domus v2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implementar o catálogo atualizado de planos (Básico R$49, Pro R$129, Pro+ R$249, Enterprise R$449), endpoints de gerenciamento self-service de assinatura (consumo real, upgrade/downgrade com validação, troca de cartão, cancelamento) e telas correspondentes no frontend sem isolamento em worktree (direto em develop).

**Architecture:** Backend desacoplado em `PlanoAssinatura` e `FeaturePlan`. Novo serviço `AssinaturaService` e controller `/api/igrejas/minha/assinatura` garantindo isolamento estrito de tenant por JWT. Frontend consumindo dados dinâmicos em `/configuracoes/assinatura` com modais interativos no padrão Domus Craft.

**Tech Stack:** Java 21, Spring Boot 3+, Spring Data JPA, Mercado Pago SDK/REST, Next.js 15, React, TanStack Query, CSS Modules, Vitest, Mockito.

**Spec:** `docs/superpowers/specs/2026-10-14-cobranca-assinatura-saas-v2-design.md`

## Global Constraints

- `igreja_id` nunca trafega em requests do cliente; extração mandatória do JWT.
- Nenhuma alteração pode quebrar assinaturas existentes ou migrations já aplicadas.
- Commits e pushes somente sob aprovação humana explícita.
- Tarefas executadas diretamente na branch atual (`develop`), sem criação de git worktree.

## Review Focus

1. **Tentativa de downgrade com excesso de membros:** O backend deve recusar com HTTP 409 se a igreja possuir mais membros ou filiais do que o novo plano permite.
2. **Exposição de dados do cartão:** O backend nunca armazena número completo de cartão ou CVV; apenas token e últimos 4 dígitos.
3. **Idempotência de alteração de plano:** Múltiplas requisições simultâneas de alteração não podem gerar chamadas duplicadas no Mercado Pago.
4. **Alinhamento de valores entre front e back:** O catálogo em `plano.service.ts` e `PlanoAssinatura.java` deve ser idêntico em preços, limites e features.
5. **Responsividade mobile do painel de assinatura:** Modais de troca de plano e cartão devem funcionar fluidamente em telas pequenas (320px - 430px).

---

### Task 1: Atualizar Catálogo de Planos e Features no Backend

**Files:**
- Modify: `backend/api/src/main/java/com/domus/api/modules/igreja/PlanoAssinatura.java`
- Modify: `backend/api/src/main/java/com/domus/api/modules/igreja/FeaturePlan.java`
- Create: `backend/api/src/test/java/com/domus/api/modules/igreja/PlanoAssinaturaTest.java`

**Interfaces:**
- Produz: `PlanoAssinatura` com novos limites e preços (BASICO 49/50/0, PRO 129/200/2, PRO_PLUS 249/600/5, ENTERPRISE 449/99999/9999).

- [ ] **Step 1: Escrever teste unitário para `PlanoAssinatura`**
Validar novos preços, limites de pessoas, limites de congregações e regras de `temFeature()`.

- [ ] **Step 2: Atualizar `PlanoAssinatura.java` e `FeaturePlan.java`**
Configurar novos valores monetários e limites conforme spec v2.

- [ ] **Step 3: Executar teste**
Run: `cd backend/api && mvn test -Dtest=PlanoAssinaturaTest`
Expected: PASS.

- [ ] **Step 4: Commit**
```bash
git add backend/api/src/main/java/com/domus/api/modules/igreja/PlanoAssinatura.java backend/api/src/main/java/com/domus/api/modules/igreja/FeaturePlan.java backend/api/src/test/java/com/domus/api/modules/igreja/PlanoAssinaturaTest.java
git commit -m "feat(assinatura): atualizar catalogo de planos e limites para v2"
```

---

### Task 2: Implementar Serviço e Endpoints de Assinatura no Backend

**Files:**
- Create: `backend/api/src/main/java/com/domus/api/modules/pagamento/assinatura/dto/ResumoAssinaturaResponse.java`
- Create: `backend/api/src/main/java/com/domus/api/modules/pagamento/assinatura/dto/AlterarPlanoRequest.java`
- Create: `backend/api/src/main/java/com/domus/api/modules/pagamento/assinatura/dto/AtualizarCartaoRequest.java`
- Modify: `backend/api/src/main/java/com/domus/api/modules/pagamento/assinatura/MercadoPagoSubscriptionService.java`
- Create: `backend/api/src/main/java/com/domus/api/modules/pagamento/assinatura/AssinaturaController.java`
- Create: `backend/api/src/test/java/com/domus/api/modules/pagamento/assinatura/AssinaturaControllerTest.java`

**Interfaces:**
- Consome: Token JWT do usuário autenticado.
- Produz:
  - `GET /api/igrejas/minha/assinatura`
  - `POST /api/igrejas/minha/assinatura/alterar-plano`
  - `PUT /api/igrejas/minha/assinatura/cartao`
  - `POST /api/igrejas/minha/assinatura/cancelar`

- [ ] **Step 1: Escrever testes unitários e de integração em `AssinaturaControllerTest`**
Testar obtenção de resumo com contagens reais, sucesso de upgrade, e bloqueio de downgrade (HTTP 409).

- [ ] **Step 2: Implementar métodos de alteração, troca de cartão e cancelamento em `MercadoPagoSubscriptionService`**
Adicionar chamadas ao cliente Mercado Pago para atualizar preapproval existente.

- [ ] **Step 3: Implementar endpoints em `AssinaturaController`**
Validar permissão de ADMIN da igreja e aplicar lógica de negócio.

- [ ] **Step 4: Executar testes**
Run: `cd backend/api && mvn test -Dtest=AssinaturaControllerTest`
Expected: PASS.

- [ ] **Step 5: Commit**
```bash
git add backend/api/src/main/java/com/domus/api/modules/pagamento/assinatura/ backend/api/src/test/java/com/domus/api/modules/pagamento/assinatura/
git commit -m "feat(assinatura): criar controller e servicos para gestao self-service de assinatura"
```

---

### Task 3: Atualizar Catálogo e Landing Page no Frontend

**Files:**
- Modify: `frontend/src/services/plano.service.ts`
- Modify: `frontend/src/components/landing/TabelaPlanos.tsx`
- Modify: `frontend/src/components/landing/TabelaPlanos.module.css` (se necessário)
- Create: `frontend/src/components/landing/__tests__/TabelaPlanos.test.tsx`

**Interfaces:**
- Produz: Catálogo frontend refletindo R$ 49, R$ 129, R$ 249 e R$ 449 com destaque das novas features.

- [ ] **Step 1: Escrever teste de renderização para `TabelaPlanos.test.tsx`**
Validar exibição dos 4 cards, novos preços formatados em R$ e badges de recursos.

- [ ] **Step 2: Atualizar `plano.service.ts` e `TabelaPlanos.tsx`**
Atualizar array `buscarPlanosServidor()` e destaques de células/ministérios no Básico.

- [ ] **Step 3: Executar testes**
Run: `cd frontend && npm run test:unit -- src/components/landing/__tests__/TabelaPlanos.test.tsx`
Expected: PASS.

- [ ] **Step 4: Commit**
```bash
git add frontend/src/services/plano.service.ts frontend/src/components/landing/TabelaPlanos.tsx frontend/src/components/landing/__tests__/TabelaPlanos.test.tsx
git commit -m "feat(landing): atualizar tabela de planos com precificacao v2 e recursos"
```

---

### Task 4: Conectar Painel de Assinatura com Consumo Real e Modais Interativos

**Files:**
- Create: `frontend/src/services/assinatura.service.ts`
- Create: `frontend/src/components/module/assinatura/ModalAlterarPlano.tsx`
- Create: `frontend/src/components/module/assinatura/ModalAlterarPlano.module.css`
- Create: `frontend/src/components/module/assinatura/ModalAtualizarCartao.tsx`
- Create: `frontend/src/components/module/assinatura/ModalCancelarAssinatura.tsx`
- Modify: `frontend/src/app/(app)/configuracoes/assinatura/page.tsx`
- Create: `frontend/src/app/(app)/configuracoes/assinatura/__tests__/ConfigAssinaturaPage.test.tsx`

**Interfaces:**
- Consome: `GET /api/igrejas/minha/assinatura`
- Produz: Interface reativa de gestão de faturamento, upgrade/downgrade em tempo real e atualização de cartão.

- [ ] **Step 1: Escrever teste unitário/componente `ConfigAssinaturaPage.test.tsx`**
Mockar MSW para endpoints de assinatura e testar abertura e submissão dos modais.

- [ ] **Step 2: Implementar `assinatura.service.ts`**
Criar chamadas tipadas para a API.

- [ ] **Step 3: Criar modais interativos (`ModalAlterarPlano`, `ModalAtualizarCartao`, `ModalCancelarAssinatura`)**
Desenvolver componentes acessíveis, responsivos para mobile (bottom-sheet) com feedback visual.

- [ ] **Step 4: Integrar página `/configuracoes/assinatura/page.tsx` com TanStack Query**
Substituir dados estáticos por queries reativas e plugar os botões de ação nos modais.

- [ ] **Step 5: Executar testes**
Run: `cd frontend && npm run test:unit -- src/app/\(app\)/configuracoes/assinatura/__tests__/ConfigAssinaturaPage.test.tsx`
Expected: PASS.

- [ ] **Step 6: Commit**
```bash
git add frontend/src/services/assinatura.service.ts frontend/src/components/module/assinatura/ frontend/src/app/\(app\)/configuracoes/assinatura/
git commit -m "feat(assinatura): integrar painel de assinatura com consumo real e modais de acao"
```

---

### Task 5: Validação Integrada e Verificação Final

**Files:**
- Test: Suítes completas de backend e frontend.

- [ ] **Step 1: Rodar suíte completa de backend**
Run: `cd backend/api && mvn test`
Expected: All tests pass.

- [ ] **Step 2: Rodar suíte completa de frontend**
Run: `cd frontend && npm run test:unit`
Expected: All tests pass.

- [ ] **Step 3: Commit final**
```bash
git commit --allow-empty -m "chore(assinatura): validar integracao completa da cobranca saas v2"
```
