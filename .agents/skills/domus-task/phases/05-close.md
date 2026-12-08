# Fase 5: Governança, Retrospectiva & Release (Sem PR)

## Objetivo
Finalizar o ciclo de desenvolvimento registrando o conhecimento adquirido em documentação persistente, realizando o commit oficial e promovendo as alterações para `develop` e `main` seguindo a esteira de release do repositório.

---

## 1. Commit Oficial
Após aprovação formal no Gate 3:
1. Adicione os arquivos modificados da feature:
   ```bash
   git add <arquivos>
   ```
2. Crie um commit único e coerente seguindo Conventional Commits:
   ```bash
   git commit -m "feat(<escopo>): <descrição clara e concisa>"
   ```

---

## 2. Governança e Retrospectiva via @dev-docs

Invoque o agente `@dev-docs` para auditar a documentação:
1. **Memória Persistente & Aprendizados (`/learn`)**:
   - Registre regras novas ou armadilhas encontradas para que o agente nunca repita erros em tarefas futuras.
   - **Proatividade Obrigatória**: Pergunte expressamente ao autor: *"Identificamos a lição [X] durante esta entrega. Deseja que eu registre na memória permanente via `/learn` para nunca mais esquecer?"*
2. **Atualização de CONTEXT.md**:
   - Atualizar status de módulos afetados e novidades da versão.
3. **Registro de Decisão Arquitetural (ADR)**:
   - Se uma decisão inédita foi adotada, crie documento em `docs/adr/YYYY-MM-DD-<slug>.md`.
4. **Atualização do Backlog**:
   - Marcar o item correspondente como concluído em `docs/BACKLOG/`.

---

## 3. Esteira de Release via @dev-release (Sem PR)

O fluxo do Domus não utiliza Pull Request por se tratar de desenvolvimento solo. O merge e push seguem a sequência estrita:

1. **Rebase com Develop**:
   ```bash
   git fetch origin develop
   git rebase origin/develop
   ```
2. **Validação Final da Suíte**:
   - Rodar testes completos do backend (`mvn clean test`).
   - Rodar testes completos do frontend (`npm run test`).
3. **Merge em Develop**:
   ```bash
   git checkout develop
   git merge --no-ff <tipo>/<slug> -m "merge: integrar <tipo>/<slug> em develop"
   ```
4. **Promoção para Main**:
   ```bash
   git checkout main
   git merge --ff-only develop
   ```
5. **Push para Produção**:
   ```bash
   git push origin develop main
   ```
6. **Limpeza do Ambiente**:
   - Remover branch local da feature: `git branch -d <tipo>/<slug>`
   - Remover worktree: `git worktree remove .claude/worktrees/<slug>`

---

## 4. Encerramento

Apresente a síntese de conclusão:
- ✅ Branch integrada com sucesso em `develop` e `main`.
- ✅ Documentação, memórias e backlog sincronizados.
- ✅ Ambiente limpo e pronto para a próxima task.
