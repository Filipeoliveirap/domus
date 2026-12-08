# Fase 3: Execução com Squad TDD & Mentoria

## Objetivo
Implementar as tarefas do plano de forma atômica e sequencial no worktree isolado, despachando subagentes especializados (`@dev-database`, `@dev-back`, `@dev-design`, `@dev-front`) com disciplina estrita de TDD (Red-Green-Refactor) e postura ativa de mentoria.

---

## 1. Postura de Mentoria em Cada Tarefa

Em conformidade com a diretriz de pair programming do Domus:
- **Antes de alterar o código**: Explique o que a tarefa faz, o fluxo (`Controller → Service → Repository → DTO`), conceitos novos envolvidos e por que a solução foi desenhada dessa forma.
- **Consulta Obrigatória a Documentação Oficial**: Sempre que utilizar métodos de APIs externas ou bibliotecas que sofrem atualizações frequentes (Spring Security 6, Mercado Pago SDK, TanStack Query v5, Zod, Next.js), consulte a documentação oficial usando `search_web` e `read_url_content`. Nunca suponha assinaturas de métodos. Comunique ao autor que a documentação oficial foi checada.
- **Transparência**: Se bibliotecas externas forem utilizadas, explique a assinatura dos métodos e convenções adotadas.
- **Entregas Fatiadas**: Entregue pedaço por pedaço, permitindo que o autor acompanhe a construção.

---

## 2. Squad Especializado de Execução

Para cada tarefa definida no plano `docs/plans/YYYY-MM-DD-<slug>.md`:

### A. Persistência e Banco de Dados (@dev-database)
- Criação de migration Flyway `V*.sql` em `backend/api/src/main/resources/db/migration/`.
- Validação rigorosa de chaves estrangeiras, constraints e índices multi-tenant (iniciando por `igreja_id`).

### B. Backend Spring Boot (@dev-back)
- Java 21, Spring Boot 3+, Spring Data JPA, Spring Security.
- DTOs dedicados de Request e Response (nunca expor entidades JPA diretamente).
- `igreja_id` obtido estritamente do token JWT (`SecurityContextHolder`).
- Validações Jakarta Validation (`@NotNull`, `@NotBlank`, `@Size`).

### C. Design, Tokens e UI (@dev-design)
- Padrões visuais de `docs/design-guidelines.md`.
- Layouts mobile-first (320px–430px) com CSS Modules.
- Animações suaves usando componentes nativos do projeto (`<Transicao>`, `<Colapsavel>`, `useFecharAnimado`).
- Se houver necessidade de assets visuais, mockups ou banners, utilizar a ferramenta `generate_image` nativa.

### D. Frontend Next.js (@dev-front)
- Next.js App Router, TanStack Query, React Hook Form + Zod.
- Tratamento de estados de carregamento (skeletons), erro e empty states.
- Prévias 100% interativas.

---

## 3. Ciclo TDD Obrigatório (Red-Green-Refactor)

Cada subtarefa segue:
1. **Red**: Escrever o teste automatizado que falha comprovando a regra de negócio esperada.
   - Backend: Mockito para testes de unidade nos Services; Testcontainers (`PostgresTestContainerSupport`) para repositories/JPA.
   - Frontend: Vitest + MSW para mock de endpoints.
2. **Green**: Escrever o código mínimo necessário para fazer o teste passar.
3. **Refactor**: Limpar código, otimizar imports e garantir conformidade com as regras do Domus.

---

## 4. Validação e Checkpoints de Qualidade

Ao concluir cada tarefa, execute a suíte correspondente:
```bash
# Backend:
mvn -q test -Dtest=NomeDoTeste

# Frontend:
npm run test -- src/path/to/test.test.tsx
```

- Se houver falhas, corrija imediatamente antes de iniciar a próxima tarefa.
- Nenhuma tarefa seguinte pode iniciar com a anterior quebrada.
- Ao concluir todas as tarefas com testes verdes, transicione para a Fase 4 (`04-review.md`).
