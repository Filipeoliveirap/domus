# Diretrizes de UI/UX, Validação e Anexos — Domus

Este documento consolida aprendizados e convenções arquiteturais obrigatórias estabelecidas durante o desenvolvimento do módulo Financeiro / Contas a Pagar.

---

## 1. Validação Zod & Serialização de Moeda/BigDecimal
- **Causa/Cenário:** O Jackson no Spring Boot serializa campos `BigDecimal` como números no JSON (ex.: `1000.00`). No React Hook Form, o Zod falha com `Invalid input: expected string, received number` caso o schema espere estritamente `z.string()`.
- **Diretriz:**
  - Todo campo monetário ou numérico serializado pelo backend deve utilizar `z.preprocess` no schema:
    ```ts
    valor: z
      .preprocess(
        (v) => (typeof v === 'number' ? v.toFixed(2) : v === null || v === undefined ? '' : String(v)),
        z.string().min(1, 'Valor é obrigatório'),
      )
      .refine((v) => parseFloat(v) > 0, 'Valor deve ser maior que zero'),
    ```
  - Formulários (`defaultValues` e `reset`) devem converter os valores com helper defensivo:
    ```ts
    function formatarValorParaInput(val: unknown): string {
      if (val === null || val === undefined || val === '') return ''
      if (typeof val === 'number') return Number.isFinite(val) ? val.toFixed(2) : ''
      return String(val)
    }
    ```
  - Inputs de moeda formatados devem receber `formatarValorDigitado(String(valorWatch ?? ''))` para total imunidade a tipos.

---

## 2. Dropdowns, Menus Suspensos & Stacking Context
- **Diretriz do `SelectMenu`:**
  - O dropdown **deve abrir para baixo por padrão** (`direcao = 'baixo'`), flutuando livremente para fora da borda do card/modal sem confinar o container nem cortar a sombra.
  - Dropdowns com muitas opções devem possuir `max-height: 220px` e `overflow-y: auto` com barra de rolagem discreta (`scrollbar-width: thin`), sem empurrar a altura da tela ou do card.
- **Evitar Confinamento / Cortes:**
  - Containers colapsáveis (`<Colapsavel>`) devem manter `overflow: visible` quando abertos (`.wrap:not(.fechado) > .inner`) para permitir que menus suspensos internos (ex.: Frequência da recorrência) flutuem para fora sem serem podados.
  - O card do modal (`.modal`) deve ter `overflow: visible`, delegando o arredondamento de cantos para `.header` e `.footer`.
- **Stacking Context em Modais:**
  - Para evitar que botões do rodapé (`.footer`) sobreponham ou vazem através do popup aberto do formulário, isole os contextos de empilhamento explicitamente:
    ```css
    .form {
      position: relative;
      z-index: 10; /* O popup absoluto herda o nível 10 */
    }
    .footer {
      position: relative;
      z-index: 1;  /* Fica abaixo do popup do formulário */
    }
    ```
  - O painel suspenso (`.painel`) deve possuir fundo sólido (`background-color: #ffffff;`) e sombra refinada (`box-shadow: 0 14px 28px -6px rgba(0, 0, 0, 0.2)`).

---

## 3. Visualização de Anexos e Comprovantes (Inline vs Attachment)
- **Causa/Cenário:** O cabeçalho `Content-Disposition: attachment` força o navegador a fazer download em disco ao invés de exibir o arquivo.
- **Diretriz:**
  - Endpoints de download/visualização de anexos (`AnexoController`, `ContaAPagarController`) devem emitir por padrão:
    ```http
    Content-Disposition: inline; filename="documento.pdf"
    ```
    Reservando `attachment` apenas quando o cliente explicitamente enviar o parâmetro `?download=true`.
  - Links de comprovantes no frontend devem usar `target="_blank" rel="noopener noreferrer"`.
  - Isso garante que PDFs e imagens (PNG, JPG, WebP) abram diretamente no visualizador nativo da aba do navegador, permitindo leitura imediata sem poluir a pasta de downloads do usuário.

---

## 4. Resiliência de Testes E2E com Playwright
- **Non-breaking Space em Moeda:** `Intl.NumberFormat('pt-BR')` gera espaços não-quebráveis (`\u00A0`). Em asserções `toHaveValue()`, sempre utilize regex com `\s*`:
  ```ts
  await expect(page.getByLabel(/valor previsto/i)).toHaveValue(/R\$\s*1\.000,00/)
  ```
- **Fechamento de Menus Antes de Cliques de Footer:** Ao abrir um dropdown em testes para inspecionar opções, feche-o (selecionando uma opção ou teclando Escape) antes de tentar clicar em botões que ficam posicionados logo abaixo do popup, evitando interceptação de ponteiro (`intercepts pointer events`).
- **Mocks Globais vs Locais:** Se o `beforeEach` já intercepta rotas como `**/api/**`, evite registrar `page.route` com curingas amplos dentro de testes individuais para não desestabilizar requisições de autenticação e sessão.
