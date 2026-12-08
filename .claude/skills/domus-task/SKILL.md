---
name: domus-task
description: "Orquestrador multi-agente oficial do Domus — concepção autônoma (debate PM/Tech Lead/Design/QA), planejamento em worktree, execução TDD e revisão cruzada com 3 gates humanos. Disparado por /domus-task."
---

# domus-task — Orquestrador do Ciclo de Desenvolvimento Domus

A skill `/domus-task` é o ponto de entrada único para qualquer tarefa, funcionalidade, refatoração ou correção no SaaS Domus. Ela comanda uma "empresa virtual" de agentes especializados, garantindo qualidade técnica, conformidade com as regras de negócio e controle humano nos momentos decisivos.

---

## Como Invocar

- **Ciclo Completo**: `/domus-task <descrição da feature, issue ou requisito>`
- **Execução por Fase (Atalhos)**:
  - `/domus-task --phase=debate <descrição>`: Concepção de produto, auditoria e debate até o Gate 1.
  - `/domus-task --phase=plan`: Gera o plano de tarefas em worktree isolado até o Gate 2.
  - `/domus-task --phase=exec`: Executa as tarefas do plano com os especialistas em TDD.
  - `/domus-task --phase=review`: Dispara a bateria de revisão em 3 rodadas até o Gate 3.
  - `/domus-task --phase=close`: Executa commit, governança documental e release.

---

## As 5 Fases e os 3 Gates Humanos

```text
Entrada da Task
      │
      ▼
┌────────────────────────────────────────────────────────┐
│ Fase 1: Debate Autônomo & Alinhamento de Produto      │
│ (@product-manager + @dev-design + @tech-lead + @qa-lead)│
└────────────────────────────────────────────────────────┘
      │
      ▼
🛑 GATE 1: Aprovação Humana de Direção & Escopo
      │
      ▼
┌────────────────────────────────────────────────────────┐
│ Fase 2: Especificação Técnica, Plano & Worktree        │
│ (superpowers:writing-plans + using-git-worktrees)      │
└────────────────────────────────────────────────────────┘
      │
      ▼
🛑 GATE 2: Aprovação Humana do Plano de Tarefas
      │
      ▼
┌────────────────────────────────────────────────────────┐
│ Fase 3: Execução TDD com Squad Especializado           │
│ (@dev-database + @dev-back + @dev-design + @dev-front) │
└────────────────────────────────────────────────────────┘
      │
      ▼
┌────────────────────────────────────────────────────────┐
│ Fase 4: Bateria de Revisão Cruzada em 3 Rodadas        │
│ (Regras + Segurança + QA + UX + Performance)           │
└────────────────────────────────────────────────────────┘
      │
      ▼
🛑 GATE 3: Validação Final & Autorização de Commit
      │
      ▼
┌────────────────────────────────────────────────────────┐
│ Fase 5: Governança, Retrospectiva & Release (Sem PR)   │
│ (@dev-docs + @dev-release -> develop -> main -> push)  │
└────────────────────────────────────────────────────────┘
```

---

## Módulos da Skill

Cada fase é regida por seu respectivo módulo de instruções em `phases/`:
1. `phases/01-debate.md`: Concepção autônoma e Gate 1.
2. `phases/02-plan.md`: Estruturação do plano atômico e isolamento em worktree (Gate 2).
3. `phases/03-exec.md`: Despacho sequencial aos especialistas com TDD e MCP Context7.
4. `phases/04-review.md`: Três rodadas de revisão paralela com auto-correção e Gate 3.
5. `phases/05-close.md`: Governança, ADRs, Conventional Commits e esteira de release.

---

## Princípios Inegociáveis do Domus

1. **Nunca commitar sem autorização explícita**: Todo commit ocorre exclusivamente após aprovação no Gate 3.
2. **Isolamento de tenant estrito**: `igreja_id` pertence ao backend e é derivado unicamente do token JWT. Nunca permitir `igreja_id` em rotas ou payloads do frontend.
3. **Mobile-First real**: O público de liderança e voluntários consome o app no smartphone (320px - 430px). A interface deve ser suave, com animações via componentes do projeto (`<Transicao>`, `<Colapsavel>`) e formulários com feedback claro.
4. **TDD e Testes Reais**: Testes unitários com Mockito, testes de integração JPA com Testcontainers e testes de frontend com Vitest + MSW. Mocks irreais são banidos.
5. **Zero segredos em código**: Tokens, chaves e credenciais nunca entram no controle de versão nem nos logs de console.
