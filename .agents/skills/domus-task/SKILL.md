---
name: domus-task
description: >-
  Orquestrador multi-agente oficial do Domus. Conduz o desenvolvimento de ponta a ponta
  como uma empresa virtual (debate autônomo com PM, Tech Lead, Design e QA; planejamento
  atômico em worktree; execução TDD; revisão cruzada com subagente de navegador e 3 gates
  humanos interativos). Dispare quando o usuário pedir nova feature, tarefa ou executar `/domus-task`.
---

# domus-task — Orquestrador do Ciclo de Desenvolvimento Domus (Edição Antigravity)

A skill `/domus-task` é o ponto de entrada único para qualquer funcionalidade, refatoração, correção ou evolução no SaaS Domus. Ela opera como uma **empresa virtual**, orquestrando agentes especializados por 5 fases estruturadas e 3 gates humanos interativos.

---

## Como Invocar

- **Ciclo Completo**: `/domus-task <descrição da feature, issue ou requisito>` (ou simplesmente pedir uma nova task/feature).
- **Execução por Fase (Atalhos)**:
  - `/domus-task --phase=debate <descrição>`: Concepção de produto, auditoria e debate até o Gate 1.
  - `/domus-task --phase=plan`: Gera o plano de tarefas atômico em worktree isolado até o Gate 2.
  - `/domus-task --phase=exec`: Executa as tarefas do plano com os especialistas em TDD.
  - `/domus-task --phase=review`: Dispara a bateria de revisão em 3 rodadas com validação visual no browser até o Gate 3.
  - `/domus-task --phase=close`: Executa commit, governança documental e esteira de release.

---

## As 5 Fases e os 3 Gates Humanos

```text
Entrada da Task
      │
      ▼
┌────────────────────────────────────────────────────────┐
│ Fase 1: Debate Autônomo & Alinhamento de Produto      │
│ (@product-manager + @dev-design + @tech-lead + @qa-lead)│
│ -> Gera Síntese Executiva no painel de Artefatos       │
└────────────────────────────────────────────────────────┘
      │
      ▼
🛑 GATE 1: Aprovação Humana de Direção & Escopo (via ask_question)
      │
      ▼
┌────────────────────────────────────────────────────────┐
│ Fase 2: Especificação Técnica, Plano & Worktree        │
│ -> Gera docs/plans/YYYY-MM-DD-<slug>.md em Artefato    │
│ -> Cria branch e worktree isolado                      │
└────────────────────────────────────────────────────────┘
      │
      ▼
🛑 GATE 2: Aprovação Humana do Plano de Tarefas (via ask_question)
      │
      ▼
┌────────────────────────────────────────────────────────┐
│ Fase 3: Execução TDD com Squad Especializado           │
│ (@dev-database + @dev-back + @dev-design + @dev-front) │
│ -> Ciclo Red-Green-Refactor com testes automatizados   │
│ -> Mentoria e pareamento em cada entrega parcial       │
└────────────────────────────────────────────────────────┘
      │
      ▼
┌────────────────────────────────────────────────────────┐
│ Fase 4: Bateria de Revisão Cruzada em 3 Rodadas        │
│ (Regras + Segurança + QA + UX Mobile no Navegador)     │
│ -> Auditoria visual/interativa via browser_subagent    │
└────────────────────────────────────────────────────────┘
      │
      ▼
🛑 GATE 3: Validação Final & Autorização de Commit (via ask_question)
      │
      ▼
┌────────────────────────────────────────────────────────┐
│ Fase 5: Governança, Retrospectiva & Release (Sem PR)   │
│ (@dev-docs + @dev-release -> develop -> main -> push)  │
│ -> Sincronização de memórias e encerramento            │
└────────────────────────────────────────────────────────┘
```

---

1. **Pesquisa Nativa de Documentação Oficial (Substitui MCP context7)**:
   - Em qualquer dúvida ou integração externa (Spring Boot, Mercado Pago SDK, TanStack Query, Flyway, Next.js), o agente consulta a documentação oficial usando `search_web` e `read_url_content`, eliminando alucinações sem depender de servidores MCP externos.
2. **Auditoria Visual Real com `browser_subagent` [MANDATÓRIO NO FRONTEND]**:
   - Na Fase 4, o `@ux-reviewer` não apenas analisa código-fonte: ele inicializa o navegador headless em viewport mobile (`390x844`), acessa `localhost:3000`, interage com modais/animações e registra screenshots ou gravação de vídeo WebP para comprovar que não há quebras responsivas antes de convocar o autor no Gate 3.
3. **Sugestões Proativas (Zero Carga Mental)**:
   - O agente sugere proativamente `/grill-me` se houver dúvidas de negócio no debate, estrutura planos no formato `/plan` e convida a registrar aprendizados via `/learn` na retrospectiva.
4. **Gates Interativos com `ask_question`**:
   - Os Gates 1, 2 e 3 abrem caixas de decisão com opções claras e objetivas ("Aprovar", "Ajustar Escopo"), garantindo que nada avance sem autorização formal.
5. **Painel de Artefatos Elegante**:
   - Sínteses de debate, especificações e relatórios de auditoria são gerados como artefatos dedicados com diagramas Mermaid e alertas visuais, mantendo o histórico de conversa limpo e focado no pareamento.
6. **Dev Servers Desacoplados**:
   - O Spring Boot e o Next.js rodam em segundo plano de forma persistente, permitindo rodar testes e verificar a aplicação ao vivo enquanto conversamos.

---

## Módulos da Skill

Cada fase é regida por seu respectivo módulo em `.agents/skills/domus-task/phases/`:
1. `phases/01-debate.md`: Concepção autônoma e Gate 1 interativo.
2. `phases/02-plan.md`: Estruturação do plano atômico, artefato e worktree (Gate 2).
3. `phases/03-exec.md`: Despacho sequencial aos especialistas com TDD e mentoria contínua.
4. `phases/04-review.md`: 3 rodadas de revisão paralela com teste no `browser_subagent` (Gate 3).
5. `phases/05-close.md`: Governança, ADRs, Conventional Commits e release direta.

---

## Princípios Inegociáveis do Domus

1. **Nunca commitar sem autorização explícita**: Todo commit ocorre exclusivamente após aprovação formal no Gate 3.
2. **Isolamento de tenant estrito**: `igreja_id` pertence ao backend e é derivado unicamente do token JWT. Nunca permitir `igreja_id` em rotas ou payloads do frontend.
3. **Mobile-First real**: O público de liderança e voluntários consome o app no smartphone (320px - 430px). A interface deve ser suave, com animações via componentes do projeto (`<Transicao>`, `<Colapsavel>`) e formulários com feedback claro.
4. **TDD e Testes Reais**: Testes unitários com Mockito, testes de integração JPA com Testcontainers e testes de frontend com Vitest + MSW. Mocks irreais são banidos.
5. **Zero segredos em código**: Tokens, chaves e credenciais nunca entram no controle de versão nem nos logs de console.
