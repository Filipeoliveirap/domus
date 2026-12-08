# Fase 1: Debate Autônomo & Alinhamento de Produto (Gate 1)

## Objetivo
Debater autonomamente a tarefa ou issue recebida através do conselho executivo virtual (`@product-manager`, `@dev-design`, `@tech-lead`, `@qa-lead`), definindo valor de negócio, contratos de API, arquitetura de persistência, anti-escopo rigoroso e estratégia de testes antes de escrever qualquer código.

---

## 1. Auditoria Silenciosa de Contexto
Antes de acionar os debatedores, execute uma varredura exploratória no repositório:
1. **Regras Globais**: Ler `CLAUDE.md`, `WORKFLOW.md`, `backend/api/CLAUDE.md` e `frontend/CLAUDE.md`.
2. **Domínio e Entidades**: Consultar `docs/agents/domain.md` e entidades JPA existentes em `backend/api/src/main/java/com/domus/api/modules/`.
3. **Rotas e Telas Existentes**: Mapear endpoints em `backend/api/src/main/java/com/domus/api/` e rotas em `frontend/src/app/`.
4. **Histórico e Decisões Anteriores**: Buscar se já existem especificações ou planos relacionados em `docs/specs/` ou `docs/plans/`.

---

## 2. Conferência dos Agentes em Paralelo
Despache as perspectivas dos 4 agentes especializados (em paralelo ou estruturados em bloco):

### A. Perspectiva de Produto (@product-manager)
- Persona afetada (Pastor, Tesoureiro, Líder de Célula, Secretário(a)).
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

## 3. Síntese Executiva & Parada Obrigatória (Gate 1)

Consolide o resultado do debate no formato canônico abaixo e apresente ao usuário:

```markdown
# 🏛️ Síntese do Conselho Executivo — [Nome da Tarefa]

### 1. Proposta & Valor de Negócio
- **Persona:** [Pastor / Tesoureiro / Líder / Membro]
- **Problema:** [Dor do usuário]
- **Solução MVP:** [O que será construído]

### 2. Decisões Arquiteturais & Contratos
- **Endpoints:** [Métodos e URLs]
- **DTOs:** [Resumo das estruturas de entrada/saída]
- **Banco de Dados:** [Migration Flyway, tabelas/colunas afetadas]
- **Frontend:** [Páginas, componentes e rotas]

### 3. Anti-Escopo Inegociável (O que NÃO faremos agora)
- ❌ [Item fora de escopo 1]
- ❌ [Item fora de escopo 2]

### 4. Matriz de Qualidade & Testes
- **Caminho Feliz:** [Principais validações]
- **Cenários de Borda:** [Concorrência, limites, tenant isolation]

---
🛑 **GATE 1 — APROVAÇÃO HUMANA DE DIREÇÃO & ESCOPO**
Responda com **"Aprovado"** para avançar para a Fase 2 (Planejamento Técnico e Criação de Worktree), ou forneça ajustes de escopo/direção.
```

### ⚠️ TRAVA DE SEGURANÇA MANDATÓRIA
- **É ESTRITAMENTE PROIBIDO** criar arquivos de plano, criar branches/worktrees ou iniciar codificação antes que o operador humano responda expressamente com aprovação ("Aprovado", "OK", "Pode prosseguir" ou similar).
- Se o usuário sugerir ajustes, reincorpore o feedback na síntese e solicite nova confirmação do Gate 1.
