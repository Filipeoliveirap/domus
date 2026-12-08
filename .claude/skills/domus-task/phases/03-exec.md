# Fase 3: Execução com Squad TDD                                                                                                                                                                                         
                                                                                                                                                                                                                           
## Objetivo                                                                                                                                                                                                              
Implementar as tarefas do plano de forma atômica e sequencial no worktree isolado, despachando subagentes especializados (`@dev-database`, `@dev-back`, `@dev-design`, `@dev-front`) com disciplina estrita de TDD       
(Red-Green-Refactor).                                                                                                                                                                                                    
                                                                                                                                                                                                                           
---                                                                                                                                                                                                                      
                                                                                                                                                                                                                           
## 1. Despacho Sequencial via `superpowers:subagent-driven-development`                                                                                                                                                  
                                                                                                                                                                                                                           
Para cada tarefa definida no plano `docs/plans/YYYY-MM-DD-<slug>.md`:                                                                                                                                                    
                                                                                                                                                                                                                           
### A. Seleção do Especialista                                                                                                                                                                                           
- **Persistência / SQL / Migrations**: `@dev-database`                                                                                                                                                                   
  - Cria migration Flyway `V*.sql` em `backend/api/src/main/resources/db/migration/`.                                                                                                                                    
  - Valida constraints, foreign keys e índices iniciando por `igreja_id`.                                                                                                                                                
- **API / Regras de Negócio / Spring Boot**: `@dev-back`                                                                                                                                                                 
  - Java 21, Spring Boot 3+, Spring Data JPA.                                                                                                                                                                            
  - DTOs dedicados com validações Jakarta Validation.                                                                                                                                                                    
  - Garante `igreja_id` extraído do JWT e filtros de multi-tenant em todo repository.                                                                                                                                    
- **Design de Telas / UI / Tokens**: `@dev-design`                                                                                                                                                                       
  - Aplica padrões visuais de `docs/design-guidelines.md` e skill `impeccable`.                                                                                                                                          
  - Desenha e refina CSS Modules, micro-interações, layout mobile-first.                                                                                                                                                 
- **Lógica Frontend / Next.js / Integração**: `@dev-front`                                                                                                                                                               
  - Next.js App Router, TanStack Query, React Hook Form + Zod.                                                                                                                                                           
  - Componentes reutilizáveis `<Transicao>`, bottom-sheets mobile.  
### B. Consulta Obrigatória a Documentações Atualizadas
- Todos os agentes de código devem usar o MCP `context7` para consultar sintaxe, APIs e melhores práticas de bibliotecas externas (Spring Boot, Next.js, TanStack Query, Zod, Flyway, Mercado Pago SDK). Nunca adivinhar assinaturas de API.

---

## 2. Ciclo de TDD Obrigatório

Cada subtarefa deve seguir rigorosamente:
1. **Red**: Escrever o teste automatizado que falha comprovando o comportamento esperado.
   - Backend: Mockito para testes unitários; Testcontainers (`PostgresTestContainerSupport`) para testes JPA.
   - Frontend: Vitest + MSW para mock de endpoints da API.
2. **Green**: Implementar o código mínimo necessário para fazer o teste passar.
3. **Refactor**: Limpar código, otimizar imports e garantir conformidade com padrões do repo.

---
## 3. Checkpoints e Trava de Falha                                                                                                                                                                                       
                                                                                                                                                                                                                           
- Ao concluir cada tarefa, execute a suíte de testes correspondente:                                                                                                                                                     
  ```bash                                                                                                                                                                                                                
# Se backend:                                                                                                                                                                                                          
  mvn -q test -Dtest=NomeDoTeste                                                                                                                                                                                         
# Se frontend:                                                                                                                                                                                                         
  npm run test:unit -- src/path/to/test.test.ts                                                                                                                                                                          
  - Se algum teste falhar: O agente é obrigado a corrigir a falha antes de avançar para a próxima tarefa.                                                                                                                  
  - Nenhuma tarefa seguinte pode iniciar com tarefas anteriores em estado quebrado.                                                                                                                                        
  - Ao concluir todas as tarefas com testes verdes, transicione automaticamente para a Fase 4 (04-review.md).                                                                                                              
                                                            