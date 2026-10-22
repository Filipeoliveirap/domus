# Plano de Implementacao: Redesign e Expansao da Landing Page Domus SaaS (Padrao Comercial 2026)

## Meta (Goal)
Refatorar integralmente a landing page institucional do Domus (`frontend/src/app/(public)/page.tsx` e `LandingPage.module.css`) para um padrao SaaS comercial de alto nivel visual e de conversao. A solucao unifica a elegancia arquitetonica do Prototipo 1 com o mockup de tablet 3D e arcos animados do Prototipo 2, adiciona um tour aprofundado em abas por todos os 6 modulos do sistema, calculadora de planos com toggle mensal/anual (20% off), matriz comparativa completa, secao de FAQ sanfona, CTA em dark navy arquitetonico (`#0B132B`) e roteamento funcional de todos os botoes.

## Stack e Arquitetura
- **Frontend**: Next.js 16 (App Router), React 19, TypeScript.
- **Estilizacao**: CSS Modules puro (`LandingPage.module.css`) integrado aos design tokens de `globals.css` (`var(--color-primary)`, `var(--radius-lg)`, etc.). Zero injecao de scripts de runtime CDN.
- **Icones**: `lucide-react` (nativa do projeto).
- **Animacoes**: CSS Animations nativas (`@keyframes`, transitions, SVG stroke dashoffset).
- **Integracao de Dados**: `buscarPlanosServidor()` em `plano.service.ts` com fallback defensivo.

## Restricoes Globais e Regras de Negocio
1. **Dados Autenticos**: Zero dados ficticios (remover "+2k comunidades", fotos fake de pastores e avaliacoes com estrelas falsas). Comunicacao centrada na verdade do produto, serenidade e arquitetura.
2. **Ano e Lancamento**: Marca e direitos fixados estritamente em **2026** ("No ar desde 2026", "© 2026 Domus Tecnologia Eclesial").
3. **Mapeamento Rigoroso de Rotas e Botoes**:
   - `Cadastrar minha igreja` / `Comecar teste gratis`: `/cadastro?plano=PRO` (ou parametrizado pelo card).
   - `Ver planos` / `Comece gratis` (no CTA final): navega para `#planos`.
   - `Ver demonstracao` / `Funcionalidades`: navega para `#recursos`.
   - `Falar com consultor`: link direto para WhatsApp com mensagem pre-formatada (`https://wa.me/5561999999999?text=Ola%21+Gostaria+de+conhecer+uma+demonstracao+do+Domus+para+minha+igreja.`).
   - `Entrar` / `Acessar minha conta`: `/login`.
   - `Termos de Uso`: `/termos`.
   - `Privacidade`: `/privacidade`.
   - `Seguranca & LGPD`: `/seguranca`.
   - Remocao total de links de redes sociais inexistentes (Twitter/X, Instagram).
4. **Mobile-First Estrito (320px - 430px)**: Suporte touch, abas e tabela com scroll horizontal suave, touch targets >= 44px.
5. **Zero Isolamento de Tenant no Publico**: Rota estritamente publica; nenhum dado sensivel ou `igreja_id` trafega nesta camada.

---

## Tarefas Atomicas Sequenciais

### Task 1: Arquitetura de Dados, Abas de Modulos e Componentes Auxiliares
- **Responsavel**: `@dev-front`
- **Arquivos**:
  - `frontend/src/app/(public)/page.tsx`
  - `frontend/src/app/(public)/LandingPage.module.css`
- **Passo a passo**:
  - [ ] Definir estrutura de dados tipada para os 6 modulos do sistema:
    1. Membros, Familias & Discipulado (ficha ministerial, historico de batismo, dados de contato e parentesco).
    2. Celulas & Pequenos Grupos (gestao de rede, reunioes, frequencia e multiplicacao).
    3. Eventos, Cultos & Ingressos (inscricoes, lotes, taxas e checkout integrado via Mercado Pago PIX/Cartao).
    4. Tesouraria & Balancete Contabil (entradas/saidas, dizimos, contas a pagar com lembretes, balancete 12 meses).
    5. Congregacoes Filhas & Multi-Sede (vinculacao matriz-filial por codigo de convite rapido e visao consolidada).
    6. Feed da Comunidade & Mural de Avisos (comunicacao interna segura, avisos urgentes e devocionais).
  - [ ] Implementar seletor interativo de abas com suporte a teclado (`role="tablist"`, `aria-selected`), pills ativas e animacao de transicao de conteudo.
- **Validacao**:
  - `npm run test:unit`

### Task 2: Hero Hibrido com Mockup Tablet e Arcos Arquitetonicos SVG
- **Responsavel**: `@dev-design`
- **Arquivos**:
  - `frontend/src/app/(public)/page.tsx`
  - `frontend/src/app/(public)/LandingPage.module.css`
- **Passo a passo**:
  - [ ] Construir composicao do Hero com grid arquitetonico de fundo (`radial-gradient` sutil).
  - [ ] Integrar arcos sacros vetoriais com tracos em SVG animados (`@keyframes draw` com stroke-dashoffset).
  - [ ] Desenvolver frame de tablet com efeito glassmorphism (`backdrop-filter: blur(20px)`), exibindo interface real do sistema e badge flutuante "Dizimos Hoje R$ 12.450,00" com barra de progresso.
  - [ ] Configurar headline tipografica editorial: "Domus: tecnologia a servico da fe." e CTAs principais direcionando para `/cadastro?plano=PRO` e `#recursos`.
- **Validacao**:
  - Inspecao visual e verificacao de responsividade em 320px, 768px e 1280px.

### Task 3: Bento Grid e Seletor de Planos Mensal/Anual
- **Responsavel**: `@dev-front` + `@dev-design`
- **Arquivos**:
  - `frontend/src/app/(public)/page.tsx`
  - `frontend/src/app/(public)/LandingPage.module.css`
- **Passo a passo**:
  - [ ] Construir Bento Grid em 4 cards com visual enriquecido: Gestao de Membros, Eventos & Escalas, Financas Transparentes e Comunicacao Unificada, apresentando mini-indicadores (distribuicao orcamentaria, status ministerial, escalas).
  - [ ] Implementar alternador de faturamento (Billing Toggle): Mensal vs Anual (aplicando desconto de 20% com badge "Economize 20% + 2 meses gratis").
  - [ ] Renderizar 4 cards de planos (Basico R$ 79/63, Pro R$ 179/143 [Mais Escolhido], Pro+ R$ 299/239, Enterprise R$ 499/399) com integracao resiliente a `buscarPlanosServidor()`.
  - [ ] Implementar Matriz Comparativa refinada linha por linha com marcadores visuais e destaque da coluna do Plano Pro.
- **Validacao**:
  - Validar alternancia dinamica de precos ao trocar o ciclo de faturamento.

### Task 4: Secao FAQ, CTA Arquitetonico Final e Rodape 2026
- **Responsavel**: `@dev-front`
- **Arquivos**:
  - `frontend/src/app/(public)/page.tsx`
  - `frontend/src/app/(public)/LandingPage.module.css`
- **Passo a passo**:
  - [ ] Construir secao de Perguntas Frequentes (FAQ sanfona acessivel) com duvidas sobre teste de 14 dias sem cartao, seguranca bancaria, suporte e migracao de dados.
  - [ ] Desenvolver secao CTA dark navy (`#0B132B`) com arcos sacros sobrepostos em SVG e botoes "Comecar teste gratis" (direcionando para `#planos`) e "Falar com consultor" (WhatsApp).
  - [ ] Implementar rodape institucional com 4 colunas (Plataforma, Institucional, Seguranca e Direitos Autorais 2026) com links reais para `/termos`, `/privacidade` e `/seguranca`.
- **Validacao**:
  - Verificar que todos os links navegam para destinos validos sem links quebrados ou redes sociais falsas.

### Task 5: Bateria de Testes Automatizados e Acessibilidade
- **Responsavel**: `@qa-lead`
- **Arquivos**:
  - `frontend/src/app/(public)/page.test.tsx`
- **Passo a passo**:
  - [ ] Criar testes de componente com Vitest + React Testing Library:
    - Renderizacao dos elementos principais (Hero, Bento Grid, Abas de Modulos, Planos, FAQ, Footer).
    - Interatividade das abas de modulos (troca de conteudo ao clicar).
    - Interatividade do toggle de faturamento (recalculo dos precos mensal/anual).
    - Presenca e integridade dos links de navegacao (`/cadastro?plano=PRO`, `/login`, `/termos`, `/privacidade`, `/seguranca`).
  - [ ] Executar bateria completa de testes: `npm run test:component`.
- **Validacao**:
  - Testes passando com 100% de sucesso.
