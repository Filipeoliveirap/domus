# Fase 4: Bateria de Revisão Cruzada em 3 Rodadas & Auditoria Visual (Gate 3)

## Objetivo
Auditar todo o código implementado na branch de trabalho através de revisores especializados em paralelo, identificando brechas de segurança, violações de regras do Domus, regressões de cobertura, problemas de performance e inconsistências visuais no navegador antes da liberação.

---

## 1. As 3 Rodadas de Revisão

### Rodada 1: Regras, Contratos e Integridade Lógica
- **`@revisor-regras`**:
  - Verifica conformidade com `AGENTS.md`, `CLAUDE.md`, `backend/api/CLAUDE.md` e `frontend/CLAUDE.md`.
  - Garante ausência total de segredos, senhas ou tokens em código e logs.
  - Valida nomenclatura e padrões Clean Code.
- **`@revisor-cobertura`**:
  - Compara a implementação contra os Critérios de Aceitação (DoD) definidos no Gate 1.
  - Garante que não houve escopo fantasma nem esquecimentos.
- **`@gap-correctness`**:
  - Análise lógica de nulos, concorrência, idempotência e transações (`@Transactional`).

### Rodada 2: Domínio, Segurança e Experiência do Usuário (Visual)
- **`@security-reviewer`**:
  - Auditoria multi-tenant: certifica que `igreja_id` nunca é aceito do frontend (nem body, nem query param).
  - Validação de inputs sanitizados e filtros de autorização do Spring Security.
- **`@gap-testing`**:
  - Audita se os testes refletem cenários reais ou se foram mascarados com mocks ingênuos.
- **`@ux-reviewer` + Subagente de Navegador (`browser_subagent`) [MANDATÓRIO NO FRONTEND]**:
  - **Auditoria Visual & Interativa ao Vivo**:
    - Se a tarefa modificou ou criou telas, modais ou componentes de frontend, **o acionamento do `browser_subagent` é obrigatório** antes de convocar o autor para o Gate 3.
    - O subagente inicializa em `http://localhost:3000` configurado para viewport de smartphone (`390x844`).
    - Testa o fluxo real: cliques de ação, preenchimento de formulário, validações de erro, animações do `<Colapsavel>` e fechamento suave de modais via `useFecharAnimado`.
    - Captura screenshots ou gravação de vídeo WebP e anexa no relatório de revisão, garantindo que o autor só seja chamado após a fluidez mobile ser comprovada.

### Rodada 3: Performance e Otimizações
- **`@gap-perf`**:
  - Caça consultas N+1 no Hibernate / JPA.
  - Avalia necessidade de índices no PostgreSQL para novas queries tenant-scoped.
  - Verifica re-renders excessivos no React e peso de pacotes client-side.

---

## 2. Classificação de Achados e Auto-Correção

- **P0 (Bloqueador)**: Falha de segurança multi-tenant, teste quebrado, segredo exposto, quebra de contrato.
- **P1 (Importante)**: Performance degradada (N+1 evidente), ausência de validação obrigatória, layout quebrado no mobile.
- **P2 (Sugestão)**: Nomenclatura, refatoração de legibilidade, melhorias de documentação.

### Ciclo de Auto-Correção:
- Se houver achados P0 ou P1, acione imediatamente o especialista (`@dev-back`, `@dev-front` ou `@dev-database`) para corrigir o código no worktree.
- Re-execute os testes automatizados para validar a solução antes de apresentar o Gate 3.

---

## 3. Apresentação do Gate 3 Interativo

Gere o relatório consolidado de revisão no painel de artefatos e dispare o modal `ask_question`:
- Pergunta: "Revisão cruzada concluída para [Nome da Tarefa]. Todos os testes passaram e as 3 rodadas foram auditadas. Deseja autorizar o commit oficial e a esteira de release?"
- Opções:
  - `(Recomendado) Aprovado: efetuar commit único e avançar para Fechamento/Release`
  - `Quero testar manualmente na minha máquina antes de autorizar`
  - `Ajustar apontamentos ou realizar melhorias adicionais`

### ⚠️ TRAVA DE SEGURANÇA MANDATÓRIA
- **Nenhum commit pode ser gerado sem aprovação expressa do usuário no Gate 3.**
