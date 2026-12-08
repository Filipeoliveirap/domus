# Design Spec: Domus Task Orchestrator (`/domus-task`)

**Data:** 2026-10-13  
**Status:** Aprovado  
**Escopo:** Orquestrador multi-agente unificado para ciclo completo de produto no SaaS Domus.

---

## 1. Contexto e Motivação

O desenvolvimento de features e tarefas no ecossistema Domus envolve padrões rigorosos documentados em `WORKFLOW.md`, `CLAUDE.md`, `frontend/CLAUDE.md` e `backend/api/CLAUDE.md`:
- Isolamento multi-tenant estrito por `igreja_id` derivado exclusivamente de JWT no backend.
- Mobile-first no frontend com CSS Modules, TanStack Query e componentes animados (`<Transicao>`, `<Colapsavel>`).
- Backend Spring Boot com padrão `Controller -> Service -> Repository` e migrations Flyway auditadas.
- TDD com suíte de testes unitários, de componentes e de integração (Testcontainers).
- Múltiplas fases de alinhamento e revisão para prevenir retrabalho e vazamento de regras.

Executar manualmente cada skill e agente fase por fase sobrecarrega o operador humano e gera risco de esquecimento de passos críticos (auditoria, debate de produto, bateria de testes ou checagem de segurança).

A skill `/domus-task` resolve esse problema atuando como a central unificada de orquestração do squad virtual ("empresa autônoma"), operando de forma híbrida: agentes debatem entre si e executam em paralelo, mas pausam em 3 gates humanos estratégicos para validação de escopo, plano e entrega final.

---

## 2. Squad de Agentes Especializados

A orquestração utiliza o conjunto existente em `.claude/agents/` complementado por 3 novos papéis executivos criados nesta especificação.

### 2.1. Novos Agentes (Conselho Executivo & Estratégia)

1. **`@product-manager` (`.claude/agents/product-manager.md`)**:
   - **Responsabilidade:** Concepção de produto, personas (pastor, tesoureiro, membro), propostas de valor, critérios de aceitação (Gherkin/DoD) e corte agressivo de escopo (definição explícita de anti-escopo).
   - **Foco:** Evita super-engenharia e garante aderência às regras do SaaS Domus.

2. **`@tech-lead` (`.claude/agents/tech-lead.md`)**:
   - **Responsabilidade:** Visão holística da arquitetura (Next.js + Spring Boot + Postgres).
   - **Foco:** Contratos de API (endpoints `/api/v1/...`, DTOs), integridade multi-tenant, modelagem de dados Flyway, mitigação de débito técnico e consistência de padrões entre camadas.

3. **`@qa-lead` (`.claude/agents/qa-lead.md`)**:
   - **Responsabilidade:** Estratégia de qualidade e matriz de testes.
   - **Foco:** Mapeamento de caminhos críticos, cenários de borda (edge cases), resiliência a falhas de rede/webhooks externos (Mercado Pago), concorrência e auditoria de cobertura real vs mocks.

### 2.2. Agentes de Execução e Especialistas Reusados

- **Design de Produto:** `@dev-design` (orquestra skill `impeccable`, UX/UI mobile-first).
- **Backend:** `@dev-back` (Java 21, Spring Boot, DTOs, JPA scoped).
- **Frontend:** `@dev-front` (Next.js, TanStack Query, RHF + Zod, CSS Modules).
- **Banco de Dados:** `@dev-database` (Postgres, migrations Flyway, índices, triggers).
- **Testes Unitários:** `@test-writer` (Mockito, Testcontainers, Vitest).
- **Revisores Paralelos:** `@code-reviewer`, `@security-reviewer`, `@ux-reviewer`, `@gap-correctness`, `@gap-testing`, `@gap-perf`, `@revisor-regras`, `@revisor-cobertura`.
- **Governança & Release:** `@dev-docs` (memórias, ADRs, backlog), `@dev-release` (merge develop -> main, release sem PR).

---

## 3. Arquitetura da Skill `/domus-task`

A skill reside em `.claude/skills/domus-task/` com separação modular em fases:

```text
.claude/skills/domus-task/
├── SKILL.md                  # Ponto de entrada, parser de comandos e controle de fluxo
└── phases/
    ├── 01-debate.md          # Conselho autônomo (PM + Tech Lead + Design + QA) -> Gate 1
    ├── 02-plan.md            # Specs e plano executável (writing-plans + worktree) -> Gate 2
    ├── 03-exec.md            # Despacho atômico TDD aos especialistas
    ├── 04-review.md          # 3 rodadas de revisão cruzada em paralelo -> Gate 3
    └── 05-close.md           # Retrospectiva, documentação (dev-docs) e release (dev-release)
```

### 3.1. Formas de Invocação

- **Ciclo Completo:** `/domus-task <descrição da feature, requisito ou issue>`
- **Execução por Fase:**
  - `/domus-task --phase=debate <descrição>`: Executa Fase 1 até Gate 1.
  - `/domus-task --phase=plan`: Executa Fase 2 (gera spec e plano) até Gate 2.
  - `/domus-task --phase=exec`: Executa Fase 3 (implementação task a task via subagentes).
  - `/domus-task --phase=review`: Dispara Fase 4 (bateria de revisão multi-agente) até Gate 3.
  - `/domus-task --phase=close`: Executa Fase 5 (governança, ADR, retrospectiva e merge).

---

## 4. O Fluxo de 5 Fases e os 3 Gates Humanos

### Fase 1 — Debate Autônomo & Alinhamento de Produto

1. **Auditoria de Contexto (Silenciosa):**
   - Agente de auditoria varre `CLAUDE.md`, arquivos de domínio em `docs/agents/domain.md`, schema atual e rotas existentes via `mcp__idea__search_*`.
   - Verifica existência de planos ou specs anteriores relacionados em `docs/specs/` ou `docs/plans/`.
2. **Conferência dos Agentes (Autônomo em Paralelo):**
   - `@product-manager` define histórias de usuário, valor entregue e anti-escopo explícito.
   - `@dev-design` estuda componentes visuais existentes (`<Transicao>`, bottom-sheets) e desenha fluxo mobile-first.
   - `@tech-lead` define contratos de API, payloads DTO, regras de isolamento por `igreja_id` e impacto em banco.
   - `@qa-lead` lista matriz de riscos e cenários de falha esperados.
3. **Síntese Executiva:**
   - O orquestrador sintetiza os apontamentos em um documento compacto exibido no chat.

> **GATE 1 (Humano — Direção & Escopo):**
> O orquestrador apresenta a síntese (Proposta, Decisões, Anti-escopo, Contratos e Riscos) e pausa.
> O usuário aprova com `Aprovado` ou injeta ajustes pontuais.

---

### Fase 2 — Especificação Técnica & Plano de Tarefas

1. **Geração de Plano:**
   - Invoca `superpowers:writing-plans`.
   - Cria arquivo canônico em `docs/plans/YYYY-MM-DD-<slug>.md` estruturado em tarefas atômicas sequenciais.
   - Cada tarefa especifica o agente executor, arquivos a criar/editar, testes automatizados e critérios de aceitação.
2. **Isolamento de Ambiente:**
   - Invoca `superpowers:using-git-worktrees`.
   - Cria branch dedicada `feat/<slug>` ou `fix/<slug>` em `.claude/worktrees/<slug>/`.

> **GATE 2 (Humano — Aprovação do Plano):**
> O orquestrador apresenta a lista de tarefas e a branch criada.
> O usuário autoriza o início da codificação.

---

### Fase 3 — Execução com Squad Especializado (Autônomo com Feedback)

1. **Iteração Task a Task via `superpowers:subagent-driven-development`:**
   - Banco de dados -> despacha `@dev-database` (criação de migration Flyway `V*.sql`, validação de constraints).
   - Backend -> despacha `@dev-back` (entidades, repositórios, serviços, controllers, DTOs e testes Spring Boot).
   - Frontend UX/UI -> despacha `@dev-design` (estilização, tokens CSS Modules, animações suaves).
   - Frontend Lógica -> despacha `@dev-front` (Next.js, TanStack Query, formulários RHF com Zod).
2. **Consultas a Docs Externas:**
   - Agentes consultam MCP `context7` para obter APIs atualizadas de bibliotecas de terceiros (Next, Spring, Flyway, Zod, Mercado Pago).
3. **Ciclo TDD:**
   - Teste automatizado escrito junto ou antes da implementação.
   - Execução local de suíte após cada task (`mvn test -Dtest=...` / `npm run test:unit`).
   - Se o teste falhar, o agente refatora antes de passar para a próxima tarefa.

---

### Fase 4 — Bateria de Revisão Cruzada em 3 Rodadas (Autônomo)

Ao concluir a última tarefa, o orquestrador dispara agentes de validação em paralelo:

1. **Rodada 1 (Integridade & Regras):**
   - `@revisor-regras`: Audita conformidade com `CLAUDE.md` e ausência de segredos.
   - `@revisor-cobertura`: Compara o diff contra os critérios de aceitação aprovados no Gate 1.
   - `@gap-correctness`: Checagem profunda de lógica, concorrência, idempotência e tratamento de nulos.
2. **Rodada 2 (Segurança & UX):**
   - `@security-reviewer`: Audita validação de tenant (`igreja_id` nunca no cliente, sempre no JWT) e permissões RBAC.
   - `@gap-testing`: Garante que testes cobrem cenários reais e não apenas mocks vazios.
   - `@ux-reviewer`: Verifica acessibilidade, responsividade mobile (320-430px) e estados de carregamento/erro.
3. **Rodada 3 (Performance & Opcional Codex):**
   - `@gap-perf`: Identifica consultas N+1, índices ausentes e gargalos de renderização.
   - `@dev-cox`: Se o CLI Codex estiver autenticado, roda revisão adversarial de segunda opinião.

Os achados são classificados em P0 (bloqueador), P1 (deve corrigir) e P2 (sugestão futura). Qualquer P0 ou P1 é automaticamente corrigido pelo agente especialista antes do Gate 3.

> **GATE 3 (Humano — Validação Final & Autorização de Commit):**
> O orquestrador apresenta a tabela consolidada de revisões, confirmação de testes verdes e resumo do diff.
> O operador testa no navegador/Postman e autoriza o encerramento da tarefa.

---

### Fase 5 — Retrospectiva, Documentação & Release

1. **Documentação e Conhecimento:**
   - `@dev-docs` atualiza `CONTEXT.md` e registra ADR em `docs/adr/` se padrões novos foram adotados.
   - Grava observações duráveis na memória persistente do projeto.
2. **Release sem PR (`@dev-release`):**
   - Rebase da branch worktree sobre `develop`.
   - Execução das suítes completas de testes no backend e frontend.
   - Merge em `develop` (`--no-ff`).
   - Merge em `main` (`--ff-only`).
   - Push `origin main`.
   - Remoção limpa do worktree e branch temporária.

---

## 5. Plano de Entrega e Verificação

1. **Fase A:** Criar arquivos de definição dos 3 novos agentes em `.claude/agents/`:
   - `product-manager.md`
   - `tech-lead.md`
   - `qa-lead.md`
2. **Fase B:** Criar estrutura da skill `.claude/skills/domus-task/` com `SKILL.md` e suas 5 fases em `phases/`.
3. **Fase C:** Atualizar `WORKFLOW.md` e `CLAUDE.md` para registrar o comando `/domus-task` como ponto de entrada padrão para novas features e tarefas.
4. **Verificação:** Executar teste de carga da skill com `--phase=debate` simulando uma task para validar que os subagentes disparam em paralelo e apresentam o Gate 1 formatado corretamente.
