
# Fase 5: Governança, Retrospectiva & Release (Sem PR)

## Objetivo
Finalizar o ciclo de desenvolvimento registrando o conhecimento adquirido em documentação persistente, realizando o commit oficial e promovendo as alterações para `develop` e `main` seguindo a esteira de release do repositório.

---

## 1. Commit Oficial
Após aprovação expressa no Gate 3:
1. Adicione os arquivos modificados:
   ```bash
   git add <arquivos>
2. Crie um commit único e coerente seguindo Conventional Commits:
git commit -m "feat(<escopo>): <descrição clara e concisa>"

---

2. Governança e Retrospectiva via @dev-docs                                                                                                                                                                              
                                                                                                                                                                                                                           
  Invoque o agente @dev-docs para auditar a documentação:                                                                                                                                                                  
  1. Memória Persistente: Gravar nota em MEMORY.md com aprendizados técnicos ou pegadinhas descobertas durante a implementação.                                                                                            
  2. Atualização de CONTEXT.md: Atualizar status de funcionalidades e módulos afetados.                                                                                                                                    
  3. Registro de ADR (se aplicável): Se uma decisão arquitetural inédita foi tomada durante a tarefa, criar documento em docs/adr/YYYY-MM-DD-<slug>.md.                                                                    
  4. Atualização do Backlog: Marcar item como concluído em docs/BACKLOG/.                                                                                                                                                  
                                                                                                                                                                                                                           
---                                                                                                                                                                                                                      
                                                                                                                                                                                                                           
3. Esteira de Release via @dev-release 
O fluxo do Domus não utiliza Pull Request por se tratar de desenvolvimento solo. O merge e push seguem a sequência estrita:                                                                                              
                                                                                                                                                                                                                           
1. Rebase com Develop:                                                                                                                                                                                                   
git fetch origin develop                                                                                                                                                                                                 
git rebase origin/develop                                                                                                                                                                                                
2. Validação Final da Suíte:                                                                                                                                                                                             
   - Rodar testes completos do backend (mvn clean test).                                                                                                                                                                 
   - Rodar testes completos do frontend (npm run test).                                                                                                                                                                  
3. Merge em Develop:                                                                                                                                                                                                     
git checkout develop                                                                                                                                                                                                     
git merge --no-ff <tipo>/<slug> -m "merge: integrar <tipo>/<slug> em develop"                                                                                                                                            
4. Promoção para Main:                                                                                                                                                                                                   
git checkout main                                                                                                                                                                                                        
git merge --ff-only develop                                                                                                                                                                                              
5. Push para Produção:                                                                                                                                                                                                   
git push origin develop main   
6. Limpeza:
   - Remover branch de trabalho local: git branch -d <tipo>/<slug>
   - Remover worktree: git worktree remove .claude/worktrees/<slug>

---

4. Encerramento

Apresente a mensagem final de sucesso:
- Branch integrada em develop e main.
- Documentação e memórias sincronizadas.
- Ambiente limpo e pronto para a próxima task.

---

