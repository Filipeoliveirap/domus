# Fase 2: Especificação Técnica, Plano de Tarefas & Isolamento (Gate 2)

## Objetivo
Transformar o escopo e as decisões aprovadas no Gate 1 em um plano de implementação atômico, orientado a testes (TDD), salvando-o no diretório canônico `docs/plans/YYYY-MM-DD-<slug>.md` e isolando o ambiente em um    
worktree git dedicado.
                                                                                                                                                                                                                           
---                                                                                                                                                                                                                      

## 1. Geração do Plano de Implementação
Invoque as práticas da skill `superpowers:writing-plans` para estruturar o plano detalhado:

1. **Nome do Arquivo**: `docs/plans/YYYY-MM-DD-<slug>.md` (onde YYYY-MM-DD é a data atual e `<slug>` é o identificador semântico da funcionalidade em kebab-case).
2. **Estrutura Obrigatória do Plano**:
    - **Header**: Título, Meta (Goal), Arquitetura e Stack.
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
        - Passo a passo numerado com checklist (`- [ ]`).
        - Testes automatizados correspondentes (Red-Green-Refactor).
        - Comandos de validação específicos (`mvn test -Dtest=...` ou `npm run test:unit`).

  ---  
## 2. Isolamento de Ambiente com Git Worktree
Invoque as práticas da skill `superpowers:using-git-worktrees` para criar o ambiente isolado:

1. **Nome da Branch**: `feat/<slug>` (para novas funcionalidades) ou `fix/<slug>` (para correções).
2. **Criação do Worktree**:
   ```bash                                                                                                                                                                                                               
   git worktree add .claude/worktrees/<slug> -b <tipo>/<slug> develop                                                                                                                                                    
3. Garanta que o diretório de trabalho seja chaveado para o worktree antes do início da codificação na Fase 3.

  ---                                                                                                                                                                                                                      

3. Apresentação do Gate 2

Apresente a síntese do plano gerado e solicite a autorização humana:

# Plano de Execução & Isolamento Concluído — [Nome da Tarefa]

- **Arquivo do Plano:** docs/plans/YYYY-MM-DD-<slug>.md
- **Worktree Isolado:** .claude/worktrees/<slug>/
- **Branch:** <tipo>/<slug> (baseada em develop)
- **Total de Tarefas:** [N] tarefas atômicas sequenciais  

### Sequência de Execução:
1. Task 1: [Descrição curta] -> @dev-database
2. Task 2: [Descrição curta] -> @dev-back
3. Task 3: [Descrição curta] -> @dev-back
4. Task 4: [Descrição curta] -> @dev-front
5. Task 5: [Descrição curta] -> @dev-design / @dev-front

  ---                                                                                                                                                                                                                      
GATE 2 — AUTORIZAÇÃO DE INÍCIO DA IMPLEMENTAÇÃO                                                                                                                                                                          
Responda com "Aprovado" para despachar os subagentes executores no worktree, ou indique revisões no plano.

TRAVA DE SEGURANÇA MANDATÓRIA

- Não inicie nenhuma edição de código ou execução de testes de implementação antes que o operador humano confirme o Gate 2.                                                                                              
                        
                                                           