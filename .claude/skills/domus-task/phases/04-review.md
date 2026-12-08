# Fase 4: Bateria de Revisao Cruzada em 3 Rodadas (Gate 3)

## Objetivo
Auditar todo o codigo implementado na branch de trabalho atraves de revisores especializados em paralelo, identificando brechas de seguranca, violacoes de regras do Domus, regressoes de cobertura e problemas de performance antes da liberacao.

---

## 1. As 3 Rodadas de Revisao em Paralelo

### Rodada 1: Regras, Contratos e Integridade Logica
Dispare em paralelo:
- @revisor-regras:
  - Verifica conformidade estrita com CLAUDE.md, backend/api/CLAUDE.md e frontend/CLAUDE.md.
  - Garante ausencia total de segredos, tokens ou senhas no codigo e console.
  - Valida convencoes de nomenclatura e Clean Code.
- @revisor-cobertura:
  - Compara o diff contra os Criterios de Aceitacao (DoD) aprovados no Gate 1.
  - Verifica se o escopo entregue corresponde exatamente ao prometido (sem esquecimentos e sem escopo fantasma).
- @gap-correctness:
  - Analise logica profunda: tratamento de nulos, concorrencia, idempotencia e integridade transacional (@Transactional).

### Rodada 2: Dominio, Seguranca e Experiencia do Usuario
Dispare em paralelo:
- @security-reviewer:
  - Auditoria de Isolamento de Tenant: Garante que igreja_id nunca venha do frontend (nem body, nem query param).
  - Validacao de entrada sanitizada e protecao contra SQL Injection.
  - Ordem correta de requestMatchers no Spring Security.
- @gap-testing:
  - Audita se os testes refletem cenarios reais ou se foram mascarados por mocks irreais.
  - Verifica se fixtures espelham schemas de retorno autenticos.
- @ux-reviewer:
  - Audita responsividade mobile (320px - 430px).
  - Verifica acessibilidade basica (contrastes, labels, navegacao por teclado).
  - Confirma presenca de animacoes suaves (Transicao, Colapsavel) e ausencia de elementos estaticos secos.

### Rodada 3: Performance e Revisao Externa
Dispare em paralelo:
- @gap-perf:
  - Caca consultas N+1 no Hibernate / JPA.
  - Avalia necessidade de indices no PostgreSQL para novas queries tenant-scoped.
  - Checa re-renders excessivos no React e bundle size de dependencias client-side.
- @dev-cox (se disponivel):
  - Se o Codex CLI estiver autenticado (docs/codex-setup.md), executa revisao adversarial de segunda opiniao.

---

## 2. Classificacao de Achados e Auto-Correcao

Classifique todos os apontamentos em 3 niveis:
- P0 (Bloqueador): Falha de seguranca multi-tenant, teste quebrado, segredo exposto, quebra de contrato.
- P1 (Importante): Performance degradada (N+1 evidente), falta de validacao em campo obrigatorio, quebra de mobile layout.
- P2 (Sugestao): Nomenclatura, refatoracao de legibilidade, documentacao complementar.

### Ciclo de Auto-Correcao:
- Se houver achados P0 ou P1, despache imediatamente o especialista responsavel (@dev-back, @dev-front ou @dev-database) para corrigir o codigo no worktree.
- Re-execute os testes automatizados para garantir que a correcao foi efetiva.

---

## 3. Apresentacao do Gate 3

Apresente o relatorio consolidado ao operador humano:

GATE 3 — APROVACAO FINAL DE TESTES & AUTORIZACAO DE COMMIT
A branch esta pronta e revisada. Teste localmente se desejar.
Responda com "Aprovado" para efetuar o commit oficial e avancar para o Fechamento/Release.

### TRAVA DE SEGURANCA MANDATORIA
- Nenhum commit pode ser gerado sem aprovacao expressa do usuario no Gate 3.
