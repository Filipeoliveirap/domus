# Fase 1: Debate Autônomo & Alinhamento de Produto (Gate 1)

## Objetivo
Debater autonomamente a tarefa ou issue recebida através do conselho executivo virtual (`@product-manager`, `@dev-design`, `@tech-lead`, `@qa-lead`), definindo valor de negócio, contratos de API, arquitetura de persistência, anti-escopo rigoroso e estratégia de testes antes de escrever qualquer código.

---

## 1. Auditoria Silenciosa de Contexto
Antes de acionar os debatedores, execute uma varredura exploratória no repositório:
1. **Regras Globais**: Ler `AGENTS.md`, `CLAUDE.md`, `WORKFLOW.md`, `backend/api/CLAUDE.md` e `frontend/CLAUDE.md`.
2. **Domínio e Entidades**: Consultar `docs/agents/domain.md` e entidades JPA existentes em `backend/api/src/main/java/com/domus/api/modules/`.
3. **Rotas e Telas Existentes**: Mapear endpoints em `backend/api/src/main/java/com/domus/api/` e rotas em `frontend/src/app/`.
4. **Histórico e Decisões Anteriores**: Buscar se já existem especificações ou planos relacionados em `docs/specs/` ou `docs/plans/`.
5. **Documentação Oficial (Pesquisa Nativa)**: Se a tarefa envolver libs externas (Mercado Pago, Spring Security, TanStack Query, Flyway), consulte a documentação oficial usando as ferramentas nativas `search_web` e `read_url_content` (dispensando MCP context7).
6. **Grilling Proativo (`/grill-me`)**: Se houver mais de uma abordagem viável ou requisitos abertos, sugira e conduza a sabatina com o autor via `ask_question` para fechar todas as pontas antes do Gate 1.

---

## 2. Conferência dos Agentes em Paralelo
Despache as perspectivas dos 4 agentes especializados (referenciados em `.claude/agents/`):

### A. Perspectiva de Produto (@product-manager)
- Persona afetada (Pastor, Tesoureiro, Líder de Célula, Secretário(a), Membro).
- Problema central resolvido e proposta de valor enxuta (MVP).
- Critérios de Aceitação (DoD em formato Dado que... Quando... Então...).
- **Anti-escopo Explícito**: O que expressamente NÃO será feito nesta tarefa.

### B. Perspectiva de Design & UX (@dev-design)
- Fluxo mobile-first (320px - 430px).
- Reuso de componentes do projeto (`<Transicao>`, `<Colapsavel>`, bottom-sheets, modais nativos).
- Micro-interações, feedback visual, estados vazios (empty state), loading e erro.
- Respeito aos padrões de CSS Modules (sem Tailwind ou inline styling desnecessário).

### C. Perspectiva de Arquitetura & Backend (@tech-lead)
- Isolamento estrito de tenant: `igreja_id` extraído exclusivamente do token JWT no backend; nunca trafegado via frontend.
- Contratos REST propostos: métodos HTTP, rotas `/api/v1/...`, DTOs de entrada e saída com validações.
- Modelagem de dados: novas tabelas ou alterações, constraints, foreign keys e migration Flyway (`V*.sql`).
- Prevenção de consultas N+1 e integridade referencial.

### D. Perspectiva de Qualidade & Resiliência (@qa-lead)
- Caminhos críticos (P0) e matriz de cenários de borda (edge cases).
- Concorrência, idempotência e tratamento de duplicidade.
- Resiliência a falhas de rede e integrações externas (Mercado Pago, e-mail).
- Estratégia de testes automatizados (unitários + integração).

---

## 3. Síntese Executiva em Artefato & Gate 1 Interativo

1. **Geração do Artefato**: Crie um artefato de síntese contendo:
   - Resumo executivo da proposta de negócio.
   - Diagrama Mermaid com o fluxo de dados / contratos.
   - Tabela de anti-escopo inegociável.
   - Matriz de cenários de teste.
2. **Invocação do Gate 1 com `ask_question`**:
   Dispare o modal interativo `ask_question` contendo a pergunta do Gate 1:
   - Opção 1: `(Recomendado) Aprovado: prosseguir para a Fase 2 (Planejamento e Worktree)`
   - Opção 2: `Revisar escopo ou ajustar decisões arquiteturais`

### ⚠️ TRAVA DE SEGURANÇA MANDATÓRIA
- **É ESTRITAMENTE PROIBIDO** criar arquivos de plano, criar branches/worktrees ou iniciar codificação antes que o operador humano responda expressamente com aprovação no Gate 1.
- Se o usuário solicitar ajustes, incorpore o feedback no artefato de síntese e repita o Gate 1.
