# Design Spec: Fluxo de Convite de Congregações, Validação Visual com Animação, Checkout Atômico e Onboarding SaaS

> **Data:** 2026-10-11  
> **Status:** Aprovado para Planejamento e Implementação  
> **Módulos Afetados:** `frontend` (Auth, Cadastro, Convites, Landing Page, Configurações de Assinatura, E2E), `backend` (Igreja, Pagamento, Convite)

---

## 1. Visão Geral e Objetivos

Esta especificação define o redesenho dos fluxos de entrada de clientes (self-service SaaS) e filiais (congregações filhas) no Domus:
1. **Fluxo de Convite de Congregação Filha**:
   - Criação de rota pública dedicada de validação de código (`/convite/congregacao`).
   - Transição visual animada no padrão de "Pagamento Aprovado" de eventos (`PagamentoEvento.module.css`): anel pulsante verde, mola de entrada do check, card com resumo da Matriz e isenção de pagamento.
   - Redirecionamento fluído para `/cadastro?codigo=DOMUS-XXXX` com supressão do passo de checkout.
2. **Checkout Atômico de Assinatura no Wizard (`/cadastro`)**:
   - Para igrejas matrizes contratantes: Wizard em 3 passos com requisição única (`POST /igrejas/registrar`).
     - **Passo 1**: Dados da Igreja (Nome, e-mail, telefone).
     - **Passo 2**: Conta do Administrador (Nome, e-mail, senha ou Google).
     - **Passo 3**: Resumo do Plano (14 dias grátis) + Tokenização de Cartão pelo Mercado Pago.
     - **Passo 4**: Onboarding ("Igreja Criada") com novos atalhos de ação.
3. **Compartilhamento de Código e Onboarding da Matriz**:
   - No `Passo3` do cadastro da matriz e em `/configuracoes/assinatura` e `/configuracoes/igrejas-vinculadas`:
     - Atalho "Compartilhar link de congregação".
     - Copiar link em 1 clique e botão com deep link para WhatsApp com mensagem pré-formatada.
4. **Alinhamento Estrito de Design System (Domus Craft)**:
   - Eliminação de todos os emojis em componentes de negócio.
   - Uso de Lucide Icons com tokens de cores semânticas (`--color-primary`, `--color-success`, `--color-warning`).
   - Suporte completo a mobile (bottom-sheet, safe-area-inset-bottom, `.grabber`).

---

## 2. Arquitetura de Telas e Navegação

### 2.1. Tela de Validação do Convite (`/convite/congregacao`)
- **Rota**: `frontend/src/app/(public)/convite/congregacao/page.tsx`
- **Fundo**: `#faf8ff` com gradientes radiais suaves (padrão de login/cadastro).
- **Estados Visuais**:
  1. **Estado Inicial / Digitação**:
     - Card branco centralizado com sombra (`var(--shadow-card-login)`).
     - Logo oficial `/images/logo2.png`.
     - Ícone `KeyRound` ou `Link2` centralizado.
     - Input destacado de código com máscara automática `DOMUS-XXXX`.
     - Botão `Validar código` com microinterações.
  2. **Estado Validado com Sucesso** (Animação estilo pagamento de evento):
     - Anel pulsante verde (`pulsarAnel` keyframes) com `CheckCircle2` brotando em spring (`nascerIcone`).
     - Título: **"Código Válido!"**.
     - Subtítulo: **"Sua igreja fará parte da {nome da igreja}"**.
     - **Card de Resumo do Vínculo**:
       - Igreja Matriz: `{Nome da Matriz}`.
       - Plano: `{Nome do Plano} (Coberto pela matriz)`.
       - Mensalidade: `Isento de cobrança`.
     - **Ação Principal**: Botão `Cadastrar minha igreja agora` (com ícone `ArrowRight`), redirecionando para `/cadastro?codigo={CODIGO}`.
  3. **Estado com Parâmetro na URL (`?codigo=DOMUS-XXXX`)**:
     - Campo preenche automaticamente; botão aciona validação instantânea com loader suave, revelando a confirmação sem quebras de layout.

---

### 2.2. Fluxo no Wizard de Cadastro (`/cadastro`)

#### Para Igreja Matriz (Fluxo Padrão via Landing Page ou `/planos`)
- `/cadastro?plano=PRO` (ou Básico/Pro+/Enterprise).
- **Passo 1 (Dados da Igreja)**: Nome da igreja, e-mail de contato, telefone, CNPJ opcional.
- **Passo 2 (Dados do Admin)**: Nome completo, e-mail, senha e confirmação (ou opção Google).
- **Passo 3 (Checkout de 14 Dias Grátis)**:
  - Resumo do plano selecionado (`R$ 179,00 / mês`).
  - Aviso de transparência: "14 dias de teste gratuito. A primeira cobrança só ocorrerá após o período de testes. Cancele quando quiser."
  - Componente seguro de cartão de crédito tokenizado via Mercado Pago SDK (`cardTokenId`).
  - Submissão atômica: `POST /igrejas/registrar` envia dados completos da igreja, admin e o `cardTokenId`.
- **Passo 4 (Boas-Vindas & Onboarding)**:
  - Card de sucesso celebrativo ("Igreja Criada").
  - Atalhos: "Cadastrar pessoas", "Completar perfil da igreja", e novidade: **"Conectar congregações vinculadas"**.

#### Para Igreja Filha (Fluxo via Código de Convite)
- `/cadastro?codigo=DOMUS-XXXX`.
- **Passo 1**: Nome da Congregação, e-mail e telefone.
- **Passo 2**: Conta do Administrador da congregação.
- **Passo 3 (Vínculo com a Matriz - Sem Cartão)**:
  - Não pede dados bancários nem cartão.
  - Exibe selo verde de vínculo com a Matriz `{Nome da Matriz}`.
  - Botão final: `Concluir Cadastro Gratuitamente`.
  - Submissão: `POST /igrejas/registrar-congregacao`.

---

### 2.3. Compartilhamento do Convite de Congregação

Componente reutilizável de compartilhamento:
- **Locais de Exibição**:
  1. **Passo 4 do Onboarding da Matriz** (quando o plano for `PRO`, `PRO_PLUS` ou `ENTERPRISE`).
  2. **`/configuracoes/assinatura`**: Abaixo do contador "X de Y congregações vinculadas".
  3. **`/configuracoes/igrejas-vinculadas`**: No card de convite de congregações filhas.
- **Recursos**:
  - Geração de código `DOMUS-XXXX` via backend.
  - Botão `Copiar Link` com feedback visual temporário (`Copiado!`).
  - Botão `Enviar pelo WhatsApp` disparando deep-link `https://wa.me/?text=...` com mensagem pronta:
    > "Olá! Aqui está o convite para conectar nossa igreja ao Domus com plano já coberto pela matriz: https://domusigreja.com.br/convite/congregacao?codigo=DOMUS-XXXX"

---

## 3. Modelo de Dados e Contratos de API

### 3.1. Frontend Service (`plano.service.ts` & `auth.service.ts`)
- `consultarCodigoConvite(codigo: string)`:
  - Endpoint: `GET /api/igrejas/convites/{codigo}`
  - Resposta: `{ estado: 'VALIDO' | 'EXPIRADO' | 'JA_UTILIZADO' | 'MATRIZ_LIMITE_EXCEDIDO', matrizNome, planoNome, limiteCongregacoes, congregacoesAtuais, logoId }`
- `registrarIgrejaComAssinatura(payload)`:
  - Endpoint: `POST /api/igrejas/registrar`
  - Body: `{ nomeIgreja, emailContato, telefoneContato, cnpj, nomeAdmin, emailAdmin, senhaAdmin, aceitouTermos, planoId, cardTokenId }`
- `registrarCongregacao(payload)`:
  - Endpoint: `POST /api/igrejas/registrar-congregacao`
  - Body: `{ codigoConvite, nome, nomeAdmin, emailAdmin, senha }`

---

## 4. Requisitos de UI/UX, Suavidade e Animação

1. **Microinterações e Transições**:
   - Troca de passos do wizard animada com o componente `<TrocaPasso>` existente (`transform: translateX`).
   - Transição do input de código para o card de sucesso usando `<Transicao modo="escala">` com curva de aceleração easeOut.
   - Animação do pulso verde idêntica à do pagamento de eventos (`@keyframes pulsarAnel` e `@keyframes nascerIcone`).
2. **Mobile First**:
   - Modais com comportamento de Bottom-Sheet (`max-width: 767px`), cantos arredondados no topo (`20px 20px 0 0`) e indicador `.grabber`.
   - Botões full-width em viewports mobile para evitar toques acidentais fora do alvo.
   - Respeito à safe-area (`env(safe-area-inset-bottom)`).
3. **Acessibilidade e Usabilidade**:
   - Nenhum emoji em textos de sistema ou alertas; somente ícones SVG Lucide (`AlertTriangle`, `CheckCircle2`, `Lock`, `Share2`, `Copy`).
   - Rótulos com foco e suporte a teclado (`Escape` para fechar modais, `Enter` para submeter código).

---

## 5. Estratégia de Testes

1. **Testes Unitários / Componentes (Vitest)**:
   - `ConviteCongregacao.test.tsx`:
     - Teste de digitação do código.
     - Teste de renderização do card de sucesso com nome da matriz.
     - Teste de tratamento de código expirado / limite excedido.
   - `PassoCheckoutTrial.test.tsx`:
     - Renderização dos dados do plano e tokenização do cartão.
2. **Testes E2E (Playwright)**:
   - `e2e/saas-fluxo-convite-checkout.spec.ts`:
     - Cenário 1: Usuário acessa `/convite/congregacao?codigo=DOMUS-TEST1` → vê animação de sucesso → clica em cadastrar → completa cadastro no wizard sem passar por cartão.
     - Cenário 2: Usuário escolhe plano na Landing Page (`/cadastro?plano=PRO`) → preenche igreja e admin → insere dados de cartão no checkout trial → conclui cadastro atômico e vê boas-vindas com botão de convidar congregações.
     - Cenário 3: Compartilhamento no WhatsApp e cópia de link na tela de boas-vindas.

---

## 6. Critérios de Conclusão (Definition of Done)

- [ ] Tela `/convite/congregacao` implementada com transição animada e feedback de sucesso no padrão Domus.
- [ ] Wizard `/cadastro` suporta modo com código de convite (pulando checkout) e modo matriz com checkout de trial atômico.
- [ ] Onboarding `Passo3` oferece o atalho de compartilhar convite com congregações com botão WhatsApp.
- [ ] Telas `/configuracoes/assinatura` e `/configuracoes/igrejas-vinculadas` possuem ação rápida de gerar e compartilhar convites.
- [ ] Toda a suíte Vitest e Playwright executando com 100% de sucesso em Desktop e Mobile (iPhone 14).
