# Domus Task Orchestrator Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implementar o orquestrador multi-agente unificado `/domus-task` para o ciclo completo de desenvolvimento (concepção, planejamento, execução TDD, revisão cruzada e release) com conselho executivo autônomo e 3 gates humanos.

**Architecture:** A skill `/domus-task` é estruturada modularmente em `.claude/skills/domus-task/` com um arquivo mestre `SKILL.md` e cinco módulos de fase (`phases/01-debate.md` a `05-close.md`). O conselho executivo é expandido com três novos agentes em `.claude/agents/` (`@product-manager`, `@tech-lead`, `@qa-lead`). A orquestração integra as skills globais de planejamento (`superpowers:writing-plans`), isolamento (`superpowers:using-git-worktrees`), execução (`superpowers:subagent-driven-development`) e verificação, parando obrigatoriamente nos Gates 1, 2 e 3.

**Tech Stack:** Markdown Agent DSL (Claude Code Agent Frontmatter & System Prompts), Bash, Git Worktrees, Spring Boot (Java 21), Next.js (React), PostgreSQL (Flyway), MCP Context7.

**Spec:** `docs/superpowers/specs/2026-10-13-domus-task-orchestrator-design.md`

## Global Constraints

- Todos os novos agentes devem ser salvos em `.claude/agents/<nome>.md` com frontmatter YAML válido (`name`, `description`, `model`).
- O isolamento multi-tenant por `igreja_id` derivado do token JWT no backend é premissa mandatória em todas as instruções de arquitetura e revisão.
- Nenhum commit ou push pode ser executado sem autorização humana explícita (regra mestra de `CLAUDE.md`).
- A skill deve suportar invocação completa (`/domus-task <tarefa>`) ou granular por fase (`/domus-task --phase=<debate|plan|exec|review|close>`).
- O padrão de nomenclatura para planos e branches deve seguir `docs/plans/YYYY-MM-DD-<slug>.md` e `feat/<slug>` ou `fix/<slug>`.

## Review Focus

1. **Tentativa de pular Gate 1 sem aprovação:** O orquestrador não pode iniciar o planejamento ou criar branch se o usuário não validar explicitamente a síntese de produto.
2. **Vazamento de `igreja_id` para o cliente:** As regras do Tech Lead e Security Reviewer devem rejeitar qualquer contrato ou endpoint que receba `igreja_id` via body ou query string do frontend.
3. **Execução sem branch ou worktree isolado:** A fase de implementação não pode rodar diretamente na branch de trabalho sem checagem de isolamento via worktree.
4. **Mascaramento de falhas por mocks:** O revisor de testes e o QA Lead devem sinalizar stubs que não reproduzem o comportamento do Spring Boot ou da API real.
5. **Comandos de release em repositório sujo:** A fase de fechamento deve abortar se houver alterações não commitadas ou testes falhando antes do merge em `develop` e `main`.

---

### Task 1: Criar Agentes do Conselho Executivo (`product-manager`, `tech-lead`, `qa-lead`)

**Files:**
- Create: `.claude/agents/product-manager.md`
- Create: `.claude/agents/tech-lead.md`
- Create: `.claude/agents/qa-lead.md`

**Interfaces:**
- Produz: Agentes especializados invocáveis via subagente ou `@nome` no Claude Code com instruções de domínio do SaaS Domus.

- [ ] **Step 1: Criar definição do `@product-manager`**
Escrever `.claude/agents/product-manager.md` com foco em personas (pastores, líderes, tesoureiros), regras de negócio SaaS, critérios de aceitação (Gherkin/DoD) e anti-escopo.

- [ ] **Step 2: Criar definição do `@tech-lead`**
Escrever `.claude/agents/tech-lead.md` com foco em arquitetura Spring Boot + Next.js, contratos de API, isolamento de tenant `igreja_id` no JWT, integridade referencial e migrations Flyway.

- [ ] **Step 3: Criar definição do `@qa-lead`**
Escrever `.claude/agents/qa-lead.md` com foco em matriz de cenários de teste, dados de borda, concorrência, idempotência e falhas de serviços externos (Mercado Pago).

- [ ] **Step 4: Validar sintaxe dos arquivos dos agentes**
Executar verificação com `head -n 5 .claude/agents/product-manager.md .claude/agents/tech-lead.md .claude/agents/qa-lead.md` para garantir frontmatter válido.

- [ ] **Step 5: Commit**
```bash
git add .claude/agents/product-manager.md .claude/agents/tech-lead.md .claude/agents/qa-lead.md
git commit -m "feat(agents): adicionar agentes executivos product-manager, tech-lead e qa-lead"
```

---

### Task 2: Implementar Fase 1 (`01-debate.md`) & Formatação do Gate 1

**Files:**
- Create: `.claude/skills/domus-task/phases/01-debate.md`

**Interfaces:**
- Consome: Entrada do usuário (descrição da task ou issue).
- Produz: Síntese de debate consolidada contendo Proposta, Decisões, Anti-escopo, Contratos e Riscos para aprovação no Gate 1.

- [ ] **Step 1: Escrever módulo `01-debate.md`**
Definir rotina de auditoria silenciosa (`CLAUDE.md`, rotas existentes via busca semântica), despacho paralelo de `@product-manager`, `@dev-design`, `@tech-lead` e `@qa-lead`, e consolidação no formato canônico do Gate 1 com parada explícita.

- [ ] **Step 2: Verificar instruções de parada obrigatória**
Garantir que o arquivo contém a trava de segurança que proíbe avançar para Fase 2 sem confirmação (`Aprovado`) do operador humano.

- [ ] **Step 3: Commit**
```bash
git add .claude/skills/domus-task/phases/01-debate.md
git commit -m "feat(skill): implementar fase 01-debate com conselho de agentes e gate 1"
```

---

### Task 3: Implementar Fase 2 (`02-plan.md`) & Formatação do Gate 2

**Files:**
- Create: `.claude/skills/domus-task/phases/02-plan.md`

**Interfaces:**
- Consome: Direção e escopo aprovados no Gate 1.
- Produz: Arquivo de plano em `docs/plans/YYYY-MM-DD-<slug>.md` e branch worktree `.claude/worktrees/<slug>/`.

- [ ] **Step 1: Escrever módulo `02-plan.md`**
Definir invocação da skill `superpowers:writing-plans` para estruturar tarefas sequenciais com TDD e despacho da skill `superpowers:using-git-worktrees` para criar branch isolada (`feat/<slug>` ou `fix/<slug>`).

- [ ] **Step 2: Incluir formato canônico do Gate 2**
Configurar apresentação do resumo de tarefas e worktree criada, aguardando confirmação do usuário antes de iniciar implementação.

- [ ] **Step 3: Commit**
```bash
git add .claude/skills/domus-task/phases/02-plan.md
git commit -m "feat(skill): implementar fase 02-plan com geracao de plano e isolamento em worktree"
```

---

### Task 4: Implementar Fase 3 (`03-exec.md`) — Execução com Squad TDD

**Files:**
- Create: `.claude/skills/domus-task/phases/03-exec.md`

**Interfaces:**
- Consome: Plano aprovado no Gate 2.
- Produz: Código implementado e suíte de testes verdes em backend e frontend.

- [ ] **Step 1: Escrever módulo `03-exec.md`**
Estruturar despacho de subagentes via `superpowers:subagent-driven-development` para iterar task a task:
- Banco: `@dev-database`
- Backend: `@dev-back`
- Design/UI: `@dev-design`
- Frontend: `@dev-front`
Exigir consulta ao MCP `context7` para libs externas e execução do ciclo Red-Green-Refactor.

- [ ] **Step 2: Validar regras de parada em falha de teste**
Garantir instrução explícita de que quebra de teste impede prosseguimento da task sem correção.

- [ ] **Step 3: Commit**
```bash
git add .claude/skills/domus-task/phases/03-exec.md
git commit -m "feat(skill): implementar fase 03-exec com despacho tdd de subagentes"
```

---

### Task 5: Implementar Fase 4 (`04-review.md`) & Formatação do Gate 3

**Files:**
- Create: `.claude/skills/domus-task/phases/04-review.md`

**Interfaces:**
- Consome: Diff de código da branch de trabalho.
- Produz: Tabela consolidada de achados P0/P1/P2, correções automáticas de P0/P1 e solicitação de autorização no Gate 3.

- [ ] **Step 1: Escrever módulo `04-review.md`**
Definir 3 rodadas de revisão paralela com subagentes:
- Rodada 1: `@revisor-regras`, `@revisor-cobertura`, `@gap-correctness`
- Rodada 2: `@security-reviewer`, `@gap-testing`, `@ux-reviewer`
- Rodada 3: `@gap-perf` e `@dev-cox` (se autenticado)
Configurar ciclo de correção automática de bloqueadores P0/P1 e formatação da tabela de auditoria para o Gate 3.

- [ ] **Step 2: Commit**
```bash
git add .claude/skills/domus-task/phases/04-review.md
git commit -m "feat(skill): implementar fase 04-review com 3 rodadas de revisores e gate 3"
```

---

### Task 6: Implementar Fase 5 (`05-close.md`) — Governança e Release

**Files:**
- Create: `.claude/skills/domus-task/phases/05-close.md`

**Interfaces:**
- Consome: Aprovação humana no Gate 3.
- Produz: Registro de retrospectiva/ADR via `@dev-docs` e merge seguro em `develop` e `main` via `@dev-release`.

- [ ] **Step 1: Escrever módulo `05-close.md`**
Definir rotina de atualização de `CONTEXT.md` / `MEMORY.md`, registro de ADR em `docs/adr/`, execução de suítes de testes limpos e pipeline de release sem PR (`develop -> main -> push origin main`) com limpeza de worktrees.

- [ ] **Step 2: Commit**
```bash
git add .claude/skills/domus-task/phases/05-close.md
git commit -m "feat(skill): implementar fase 05-close com governanca e esteira de release"
```

---

### Task 7: Implementar Entrada Principal (`SKILL.md`) do `/domus-task`

**Files:**
- Create: `.claude/skills/domus-task/SKILL.md`

**Interfaces:**
- Consome: Comandos `/domus-task <texto>` ou `/domus-task --phase=<fase>`.
- Produz: Roteamento inteligente para os arquivos em `phases/`, controle de estado e gerenciamento de flags.

- [ ] **Step 1: Escrever `.claude/skills/domus-task/SKILL.md`**
Criar frontmatter YAML com `name: domus-task`, documentação dos parâmetros, validação de flags (`--phase=debate|plan|exec|review|close`), princípios inegociáveis e guia de execução.

- [ ] **Step 2: Validar integridade dos caminhos relativos**
Assegurar que `SKILL.md` aponta corretamente para `phases/01-debate.md` até `phases/05-close.md`.

- [ ] **Step 3: Commit**
```bash
git add .claude/skills/domus-task/SKILL.md
git commit -m "feat(skill): criar entrypoint mestre domus-task com roteamento de fases"
```

---

### Task 8: Atualizar Documentação Central (`CLAUDE.md` e `WORKFLOW.md`)

**Files:**
- Modify: `CLAUDE.md:28-35`
- Modify: `WORKFLOW.md:7-25`

**Interfaces:**
- Consome: Especificação do `/domus-task`.
- Produz: Documentação canônica atualizada apontando `/domus-task` como a forma oficial de desenvolver no Domus.

- [ ] **Step 1: Atualizar `CLAUDE.md`**
Registrar a skill `/domus-task` na seção "Sessão típica (TL;DR)" como orquestrador recomendado.

- [ ] **Step 2: Atualizar `WORKFLOW.md`**
Adicionar referência direta ao `/domus-task` conectando as 8 fases conceituais ao orquestrador automatizado em 5 fases e 3 gates.

- [ ] **Step 3: Commit**
```bash
git add CLAUDE.md WORKFLOW.md
git commit -m "docs: registrar /domus-task no CLAUDE.md e WORKFLOW.md como orquestrador oficial"
```

---

### Task 9: Validação e Teste de Carga da Skill

**Files:**
- Test: Invocação simulada da skill com flag `--help` / `--phase=debate`.

- [ ] **Step 1: Testar resolução da skill pelo harness**
Verificar se o Claude Code localiza e lê `.claude/skills/domus-task/SKILL.md`.

- [ ] **Step 2: Executar validação estática de integridade**
Rodar script bash para verificar se todos os arquivos referenciados em `phases/` e todos os agentes em `.claude/agents/` existem e têm tamanho não-nulo.

- [ ] **Step 3: Commit final de alinhamento**
```bash
git commit --allow-empty -m "chore(orchestrator): validar prontidao do domus-task"
```
