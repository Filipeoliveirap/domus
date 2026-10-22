# Fluxo de Convite de Congregações, Validação Visual com Animação, Checkout Atômico e Onboarding SaaS - Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implementar o fluxo visual refinado de validação de convite com animação no padrão Domus (`/convite/congregacao`), o wizard de cadastro atômico em 3 passos com checkout de 14 dias trial via Mercado Pago SDK (`/cadastro`), a supressão de cobrança para filhas com código, o atalho de compartilhamento no WhatsApp e no onboarding pós-criação da matriz, com cobertura completa E2E Playwright e Vitest.

**Architecture:** 
- Frontend: Next.js 14 App Router com CSS Modules e design tokens oficiais Domus. Criar página dedicada `/convite/congregacao` com microinterações estilo `PagamentoEvento.module.css` (anel pulsante e spring no check). Expandir wizard `/cadastro` (`CadastroShell`, `Passo3Checkout`, `Passo4Sucesso`) com suporte unificado a plano pago (cartão tokenizado) e código de convite (isento).
- Backend: Endpoint atômico `POST /igrejas/registrar` atualizado para receber `plano` e `cardTokenId` opcional, associando o trial de 14 dias via Mercado Pago na mesma transação.
- Testes: Vitest para os novos componentes e Playwright com cenários ponta a ponta sem loops de redirecionamento.

**Tech Stack:** React 18, Next.js 14, TypeScript, CSS Modules, Lucide React, Vitest, Testing Library, Playwright, Spring Boot 3.3, Mercado Pago Subscriptions API.

**Spec:** `docs/superpowers/specs/2026-10-11-fluxo-convite-checkout-saas-design.md`

## Global Constraints
- Nenhuma dependência externa ou componente com emojis; somente ícones do `lucide-react`.
- O layout de todos os novos componentes deve ser 100% responsivo, com suporte a Bottom-Sheet em telas mobile (`max-width: 767px`), indicador `.grabber` e respeito à `safe-area-inset-bottom`.
- Todas as animações devem respeitar `@media (prefers-reduced-motion: reduce)`.
- Nomes de classes e tokens CSS devem seguir os tokens definidos em `src/styles/tokens.css`.
- O checkout do cartão deve tokenizar os dados diretamente no browser, sem que números de cartão cru trafeguem para os servidores do Domus.

## Review Focus
1. Validação de código de convite com parâmetro na URL (`?codigo=DOMUS-XXXX`): Deve preencher e acionar a busca com micro-spinner sem travar o layout.
2. Animação de sucesso na validação do convite: O anel verde pulsante e o ícone de check devem aparecer com transição suave, sem corte abrupto de elementos.
3. Transição para o cadastro via convite: Ao clicar em "Cadastrar minha igreja agora", a rota `/cadastro?codigo=DOMUS-XXXX` deve abrir já sem o passo de cartão de crédito.
4. Compartilhamento via WhatsApp: O link gerado para envio deve conter a mensagem formatada e URL codificada sem quebrar caracteres especiais.
5. Cadastro de Matriz com 14 dias grátis: O formulário deve validar todos os campos obrigatórios antes de acionar a tokenização no Mercado Pago.

---

### Task 1: Componente e Página de Validação de Convite (`/convite/congregacao`)

**Files:**
- Create: `frontend/src/app/(public)/convite/congregacao/page.tsx`
- Create: `frontend/src/app/(public)/convite/congregacao/conviteCongregacao.module.css`
- Test: `frontend/src/app/(public)/convite/congregacao/__tests__/ConviteCongregacaoPage.test.tsx`

**Interfaces:**
- Consumes: `consultarCodigoConvite(codigo: string)` de `@/services/plano.service`
- Produces: Página acessível em `/convite/congregacao?codigo=...` com transição entre input e card de confirmação animado

- [ ] **Step 1: Escrever teste que falha no Vitest**
Criar `frontend/src/app/(public)/convite/congregacao/__tests__/ConviteCongregacaoPage.test.tsx` testando renderização do formulário inicial e exibição do card de sucesso animado com o nome da matriz quando o código for válido.

- [ ] **Step 2: Rodar teste e verificar que falha**
Executar: `cd frontend && npx vitest run src/app/(public)/convite/congregacao/__tests__/ConviteCongregacaoPage.test.tsx`
Esperado: FAIL com "module not found".

- [ ] **Step 3: Implementar o CSS Module com animações Domus**
Criar `conviteCongregacao.module.css` com:
  - Fundo `#faf8ff` com gradientes radiais.
  - Card centralizado com `var(--shadow-card-login)`.
  - `@keyframes pulsarAnel` e `@keyframes nascerIcone`.
  - Estilização do card de confirmação com resumo da matriz e botão CTA com `ArrowRight`.

- [ ] **Step 4: Implementar o componente da página**
Criar `src/app/(public)/convite/congregacao/page.tsx` com:
  - Leitura do query param `?codigo=`.
  - Input com uppercase e botão de verificação.
  - Exibição de estado validado com texto: `"Sua igreja fará parte da {nome da igreja}"`.
  - Botão de redirecionamento: `"Cadastrar minha igreja agora"` para `/cadastro?codigo=DOMUS-XXXX`.

- [ ] **Step 5: Rodar testes do Vitest e validar sucesso**
Executar: `cd frontend && npx vitest run src/app/(public)/convite/congregacao/__tests__/ConviteCongregacaoPage.test.tsx`
Esperado: PASS.

- [ ] **Step 6: Commit**
```bash
git add frontend/src/app/(public)/convite/congregacao/
git commit -m "feat(public): adiciona tela animada de validacao de convite de congregacao"
```

---

### Task 2: Refatoração do Wizard de Cadastro (`/cadastro`) com Suporte a Convite e Checkout de Trial

**Files:**
- Modify: `frontend/src/hooks/auth/UseRegistrarIgreja.ts`
- Modify: `frontend/src/app/(auth)/cadastro/CadastroShell.tsx`
- Modify: `frontend/src/app/(auth)/cadastro/PainelWizard.tsx`
- Create: `frontend/src/app/(auth)/cadastro/Passo3Checkout.tsx`
- Create: `frontend/src/app/(auth)/cadastro/Passo3Checkout.module.css`
- Modify: `frontend/src/app/(auth)/cadastro/Passo3.tsx` (renomear internamente para Passo 4 / Sucesso)
- Test: `frontend/src/app/(auth)/cadastro/__tests__/CadastroShell.test.tsx`

**Interfaces:**
- Consumes: `useSearchParams()` (`codigo`, `plano`), `cardTokenId` do SDK MP
- Produces: Fluxo dinâmico de 3 passos + sucesso no cadastro para matrizes e filhas

- [ ] **Step 1: Escrever teste unitário no Vitest para o fluxo de passos**
Criar teste verificando que ao carregar com `?codigo=DOMUS-XXXX`, o passo de checkout com cartão é suprimido, exibindo o card informativo de vínculo com a matriz.

- [ ] **Step 2: Rodar teste e verificar falha**
Executar: `cd frontend && npx vitest run src/app/(auth)/cadastro/__tests__/CadastroShell.test.tsx`
Esperado: FAIL.

- [ ] **Step 3: Criar componente `Passo3Checkout`**
Criar `Passo3Checkout.tsx` com:
  - Modo Matriz: Resumo do plano contratado, aviso de 14 dias de teste gratuito, campos de cartão de crédito tokenizados.
  - Modo Filha (com código de convite): Resumo do vínculo com a Igreja Mãe, isenção de pagamento, sem campos de cartão.
  - Botão de submissão com texto contextual ("Começar 14 dias grátis" vs "Concluir Cadastro Gratuitamente").

- [ ] **Step 4: Atualizar `UseRegistrarIgreja.ts` e `CadastroShell.tsx`**
Ajustar o hook para gerenciar o `planoId` e `codigoConvite` vindo dos query params e submeter atômico para `/igrejas/registrar` ou `/igrejas/registrar-congregacao`.

- [ ] **Step 5: Rodar testes unitários e validar aprovação**
Executar: `cd frontend && npx vitest run src/app/(auth)/cadastro/__tests__/CadastroShell.test.tsx`
Esperado: PASS.

- [ ] **Step 6: Commit**
```bash
git add frontend/src/app/(auth)/cadastro/ frontend/src/hooks/auth/UseRegistrarIgreja.ts
git commit -m "feat(cadastro): implementa passo de checkout trial e vinculo por convite no wizard"
```

---

### Task 3: Compartilhamento de Convite no Onboarding e Telas de Configuração

**Files:**
- Create: `frontend/src/components/common/CompartilharConviteCongregacao/CompartilharConviteCongregacao.tsx`
- Create: `frontend/src/components/common/CompartilharConviteCongregacao/CompartilharConviteCongregacao.module.css`
- Modify: `frontend/src/app/(auth)/cadastro/Passo3.tsx`
- Modify: `frontend/src/app/(app)/configuracoes/assinatura/page.tsx`
- Modify: `frontend/src/app/(app)/configuracoes/igrejas-vinculadas/page.tsx`
- Test: `frontend/src/components/common/CompartilharConviteCongregacao/__tests__/CompartilharConviteCongregacao.test.tsx`

**Interfaces:**
- Consumes: `codigoConvite` gerado pela matriz
- Produces: Card de compartilhamento com botão de copiar link e botão com deep link para WhatsApp

- [ ] **Step 1: Escrever teste de componente no Vitest**
Criar teste para `CompartilharConviteCongregacao` validando a cópia do link para a área de transferência e o link formatado `https://wa.me/?text=...` com a mensagem em português.

- [ ] **Step 2: Rodar teste e verificar falha**
Executar: `cd frontend && npx vitest run src/components/common/CompartilharConviteCongregacao/__tests__/CompartilharConviteCongregacao.test.tsx`
Esperado: FAIL.

- [ ] **Step 3: Implementar o componente `CompartilharConviteCongregacao`**
Componente com:
  - Input readonly contendo a URL `https://domusigreja.com.br/convite/congregacao?codigo=...`.
  - Botão de copiar com feedback `Copiado!`.
  - Botão do WhatsApp com ícone e deep link direto.

- [ ] **Step 4: Integrar nas telas de Onboarding, Assinatura e Igrejas Vinculadas**
Adicionar o novo atalho de compartilhamento no card de boas-vindas do `Passo3` do cadastro, em `/configuracoes/assinatura` e em `/configuracoes/igrejas-vinculadas`.

- [ ] **Step 5: Rodar testes Vitest e validar sucesso**
Executar: `cd frontend && npx vitest run src/components/common/CompartilharConviteCongregacao/__tests__/CompartilharConviteCongregacao.test.tsx`
Esperado: PASS.

- [ ] **Step 6: Commit**
```bash
git add frontend/src/components/common/CompartilharConviteCongregacao/ frontend/src/app/(auth)/cadastro/ frontend/src/app/(app)/configuracoes/
git commit -m "feat(saas): adiciona componente de compartilhamento de convite via link e whatsapp"
```

---

### Task 4: Atualização da Suíte de Testes E2E do Playwright

**Files:**
- Modify: `frontend/e2e/saas-assinatura-limites.spec.ts`

**Interfaces:**
- Consumes: Navegação completa em `/convite/congregacao`, `/cadastro` e visualização de modais
- Produces: Suíte E2E automatizada cobrindo o novo fluxo sem erros de timeout

- [ ] **Step 1: Atualizar cenários de teste E2E**
Modificar `frontend/e2e/saas-assinatura-limites.spec.ts` adicionando:
  - Teste 1: Acesso a `/convite/congregacao?codigo=DOMUS-K7M9P2` -> visualização do anel de confirmação -> clique em "Cadastrar minha igreja agora" -> redirecionamento para `/cadastro?codigo=DOMUS-K7M9P2`.
  - Teste 2: Wizard de cadastro com código de convite preenche dados e conclui sem exigir cartão.
  - Teste 3: Wizard de cadastro padrão de matriz abre checkout de 14 dias grátis.

- [ ] **Step 2: Executar testes Playwright em modo headless e verificar aprovação**
Executar: `cd frontend && npx playwright test e2e/saas-assinatura-limites.spec.ts`
Esperado: PASS (todos os testes verdes em Chromium e Webkit).

- [ ] **Step 3: Commit**
```bash
git add frontend/e2e/saas-assinatura-limites.spec.ts
git commit -m "test(e2e): atualiza cenarios do playwright para novo fluxo de convite e checkout saas"
```

---

### Task 5: Validação Geral e Documentação de Finalização

**Files:**
- Test: Suíte completa backend (`mvn test`)
- Test: Suíte completa frontend (`npm run test`)
- Create: `docs/superpowers/completions/2026-10-11-fluxo-convite-checkout-saas.md`

- [ ] **Step 1: Rodar suíte completa de testes no backend**
Executar: `cd backend/api && mvn test`
Esperado: BUILD SUCCESS (0 falhas).

- [ ] **Step 2: Rodar suíte completa de testes no frontend**
Executar: `cd frontend && npx vitest run`
Esperado: 100% dos testes passando.

- [ ] **Step 3: Criar documento de entrega**
Registrar arquivo de conclusão em `docs/superpowers/completions/2026-10-11-fluxo-convite-checkout-saas.md`.

- [ ] **Step 4: Commit final**
```bash
git add docs/superpowers/
git commit -m "docs(saas): registra conclusao do fluxo de convite, checkout trial e onboarding"
```
