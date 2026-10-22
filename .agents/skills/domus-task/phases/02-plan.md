# Fase 2: Especificação Técnica, Plano de Tarefas & Isolamento (Gate 2)

## Objetivo
Transformar o escopo e as decisões aprovadas no Gate 1 em um plano de implementação atômico, orientado a testes (TDD), salvando-o no diretório canônico `docs/plans/YYYY-MM-DD-<slug>.md` e isolando o ambiente em um worktree git dedicado.

---

## 1. Geração do Plano de Implementação

Estruture o plano atômico de tarefas:
1. **Nome do Arquivo**: `docs/plans/YYYY-MM-DD-<slug>.md` (onde YYYY-MM-DD é a data atual e `<slug>` é o identificador semântico em kebab-case).
2. **Estrutura Obrigatória do Plano**:
   - **Header**: Título, Meta (Goal), Arquitetura e Stack envolvida.
   - **Restrições Globais**: Isolamento multi-tenant (`igreja_id` extraído do JWT), commits e pushes apenas com autorização explícita, semântica de APIs e UX mobile-first.
   - **Tarefas Atômicas Sequenciais**: Divididas por camada e especialidade:
     - Task 1: Banco de Dados / Migration Flyway (`@dev-database`)
     - Task 2: Backend Entidades / DTOs / Regra de Negócio / Testes (`@dev-back`)
     - Task 3: Backend Controller / Integração / Segurança (`@dev-back`)
     - Task 4: Frontend Tipos / Schemas Zod / Serviços TanStack Query (`@dev-front`)
     - Task 5: Frontend Componentes / Telas / CSS Modules / Testes Vitest (`@dev-design` / `@dev-front`)
   - **Cada Tarefa Deve Conter**:
     - Arquivos a criar/modificar.
     - Agente especialista responsável.
     - Checklist detalhado (`- [ ]`).
     - Testes automatizados correspondentes (Red-Green-Refactor).
     - Comandos de validação específicos (`mvn test -Dtest=...` ou `npm run test`).

3. **Publicação no Painel de Artefatos**:
   - Salve o arquivo em `docs/plans/` e exiba o plano estruturado como artefato para fácil navegação e acompanhamento do checklist durante a execução.

---

## 2. Isolamento de Ambiente com Git Worktree

1. **Nome da Branch**: `feat/<slug>` (para novas funcionalidades) ou `fix/<slug>` (para correções).
2. **Criação do Worktree**:
   ```bash
   git worktree add .claude/worktrees/<slug> -b <tipo>/<slug> develop
   ```
3. Garanta que as tarefas da Fase 3 sejam executadas dentro do diretório do worktree.

---

## 3. Apresentação do Gate 2 Interativo

Dispare o modal interativo `ask_question` para autorização humana:
- Pergunta: "O plano de tarefas e isolamento em worktree está pronto para [Nome da Tarefa]. Deseja iniciar a implementação?"
- Opções:
  - `(Recomendado) Aprovado: iniciar a execução TDD no worktree isolado`
  - `Ajustar a sequência ou granularidade das tarefas do plano`

### ⚠️ TRAVA DE SEGURANÇA MANDATÓRIA
- Não inicie nenhuma edição de código ou execução de testes de implementação antes que o operador humano confirme o Gate 2.
