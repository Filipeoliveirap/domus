import { test as base, expect } from '@playwright/test'

const test = base.extend<{ consultaFinanceira: boolean }>({
  consultaFinanceira: [false, { option: true }],
})

const MOCK_RESUMO = {
  venceHoje: '150.00',
  aVencerNoMes: '1250.00',
  atrasadas: '300.00',
  pagasNoMes: '450.00',
}

const MOCK_CONTA = {
  id: 'c1111111-1111-1111-1111-111111111111',
  categoriaId: 'cat-1',
  categoriaNome: 'Aluguel',
  categoriaCor: '#3b82f6',
  beneficiario: {
    pessoaId: null,
    pessoaNome: null,
    texto: 'Imobiliária Central',
    pessoaRemovida: false,
  },
  descricao: 'Aluguel do Templo - Setembro',
  valor: '1000.00',
  valorPago: '0.00',
  vencimento: '2026-09-30',
  diasParaVencimento: 5,
  atrasada: false,
  status: 'EM_ABERTO',
  observacoes: 'Nota fiscal anexada',
  anexoId: null,
  recorrencia: {
    tipo: 'MENSAL',
    parcelaAtual: 1,
    totalParcelas: 12,
  },
  podeReceberPagamento: true,
  divergeDaSerie: false,
  criadoPorNome: 'Tesoureiro João',
  criadoEm: '2026-09-01T10:00:00Z',
  atualizadoEm: '2026-09-01T10:00:00Z',
  pagamentos: [],
}

const MOCK_CONTA_PARCIAL = {
  id: 'c2222222-2222-2222-2222-222222222222',
  categoriaId: 'cat-2',
  categoriaNome: 'Energia Elétrica',
  categoriaCor: '#f59e0b',
  beneficiario: {
    pessoaId: null,
    pessoaNome: null,
    texto: 'Companhia de Luz',
    pessoaRemovida: false,
  },
  descricao: 'Conta de Luz Prédio Principal',
  valor: '500.00',
  valorPago: '200.00',
  vencimento: '2026-09-20',
  diasParaVencimento: -5,
  atrasada: true,
  status: 'PARCIAL',
  anexoId: 'anexo-uuid-999',
  podeReceberPagamento: true,
  divergeDaSerie: false,
  criadoPorNome: 'Admin Maria',
  criadoEm: '2026-09-01T10:00:00Z',
  atualizadoEm: '2026-09-15T10:00:00Z',
  pagamentos: [
    {
      id: 'p1111111-1111-1111-1111-111111111111',
      valorPago: '200.00',
      data: '2026-09-15',
      forma: 'PIX',
      movimentacaoId: 'mov-1',
    },
  ],
}

test.describe('Contas a Pagar — E2E', () => {
  test.beforeEach(async ({ page, consultaFinanceira }) => {
    await page.addInitScript(() => {
      localStorage.setItem('domus_boas_vindas_vistas', 'true')
    })

    await page.context().addCookies([
      { name: 'XSRF-TOKEN', value: 'mock-csrf-token', domain: 'localhost', path: '/' },
    ])

    await page.route('**/api/**', async (route) => {
      const url = route.request().url()
      const method = route.request().method()

      if (url.includes('/auth/me')) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            id: 'usr-e2e',
            nome: 'Admin E2E',
            role: consultaFinanceira ? 'ACESSO_COMUM' : 'ADMIN_IGREJA',
            igrejaId: 'ig-e2e',
            igrejaNome: 'Igreja E2E',
            fotoId: null,
            cargo: 'Pastor',
            igrejaSigla: 'IE2E',
            igrejaLogoId: null,
            capacidadesExtras: consultaFinanceira ? ['FINANCEIRO_LEITURA'] : [],
            precisaAceitarTermos: false,
            termosAceitosEm: '2026-01-01T00:00:00Z',
            rotulos: null,
            igrejaMaeId: null,
            statusAssinatura: 'ATIVA',
            plano: 'ENTERPRISE',
          }),
        })
      } else if (url.includes('/auth/refresh')) {
        await route.fulfill({ status: 200, contentType: 'application/json', body: '{}' })
      } else if (url.includes('/igrejas/minha')) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ id: 'ig-e2e', nome: 'Igreja E2E', plano: 'ENTERPRISE' }),
        })
      } else if (url.includes('/notificacoes/contagem-nao-lidas')) {
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ total: 0 }) })
      } else if (
        url.includes('/notificacoes') ||
        url.includes('/postagens') ||
        url.includes('/ministerios') ||
        url.includes('/pessoas/bairros')
      ) {
        await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' })
      } else if (url.includes('/inicio')) {
        await route.fulfill({ status: 200, contentType: 'application/json', body: '{}' })
      } else if (url.includes('/contas-a-pagar/resumo')) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(MOCK_RESUMO),
        })
      } else if (/\/contas-a-pagar\/[a-zA-Z0-9_-]+$/.test(url) && method === 'GET') {
        // Detalhe de uma conta específica
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(url.endsWith(MOCK_CONTA_PARCIAL.id) ? MOCK_CONTA_PARCIAL : MOCK_CONTA),
        })
      } else if (url.includes('/contas-a-pagar') && method === 'GET' && !url.includes('/pagamentos') && !url.includes('/dar-baixa-restante')) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            content: [MOCK_CONTA, MOCK_CONTA_PARCIAL],
            pageNumber: 0,
            pageSize: 10,
            totalElements: 2,
            totalPages: 1,
          }),
        })
      } else if (url.includes('/contas-a-pagar') && method === 'PUT') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(MOCK_CONTA),
        })
      } else if (url.includes('/categorias')) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([
            { id: 'cat-1', nome: 'Aluguel' },
            { id: 'cat-2', nome: 'Energia Elétrica' },
          ]),
        })
      } else if (url.includes('/pessoas')) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            content: [
              { id: 'pes-1', nome: 'João da Silva', email: 'joao@email.com' },
              { id: 'pes-2', nome: 'Maria de Oliveira', email: 'maria@email.com' },
            ],
            totalElements: 2,
            totalPages: 1,
          }),
        })
      } else if (url.includes('/anexos')) {
        await route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify({
            id: 'anexo-uuid-999',
            tipo: 'application/pdf',
            bytes: 1024,
            nomeOriginal: 'fatura_setembro.pdf',
            url: '/anexos/anexo-uuid-999',
          }),
        })
      } else {
        await route.continue()
      }
    })
  })

  test.describe('consulta financeira', () => {
    test.use({ consultaFinanceira: true })

    test('abre conta e comprovante com ações de escrita ocultas', async ({ page }, testInfo) => {
      if (testInfo.project.name === 'webkit') {
        await page.setViewportSize({ width: 390, height: 844 })
      }
      await page.goto('/financeiro/contas-a-pagar')

      await expect(page.getByRole('heading', { name: 'Contas a Pagar' })).toBeVisible()
      const conta = page.getByText(MOCK_CONTA_PARCIAL.descricao, { exact: true }).filter({ visible: true })
      await expect(conta).toBeVisible()
      await expect(page.getByRole('button', { name: 'Nova conta' })).toHaveCount(0)
      await expect(page.getByRole('button', { name: 'Registrar pagamento' })).toHaveCount(0)
      await expect(page.getByRole('button', { name: 'Baixar restante' })).toHaveCount(0)
      await expect(page.getByRole('button', { name: /editar|excluir/i })).toHaveCount(0)

      await conta.click()
      const detalhes = page.getByRole('dialog', { name: /detalhes da conta/i })
      await expect(detalhes).toBeVisible()
      await expect(detalhes.getByText('Histórico de pagamentos (1)')).toBeVisible()
      await expect(detalhes.getByRole('link', { name: 'Visualizar anexo' }))
        .toHaveAttribute('href', `/api/anexos/${MOCK_CONTA_PARCIAL.anexoId}`)
      await expect(detalhes.getByRole('button', { name: /editar|excluir|registrar pagamento|baixar restante/i }))
        .toHaveCount(0)
      await page.screenshot({ path: testInfo.outputPath('consulta-financeira.png'), animations: 'disabled' })
    })
  })

  test('carrega página de contas a pagar com cards de resumo e listagem', async ({ page }) => {
    await page.goto('/financeiro/contas-a-pagar')

    // Verifica título ou cabeçalho principal
    await expect(page.getByRole('heading', { name: /contas a pagar/i })).toBeVisible()

    // Verifica se os cards de resumo foram preenchidos
    await expect(page.getByText('R$ 150,00')).toBeVisible() // Vence hoje
    await expect(page.getByText('R$ 1.250,00')).toBeVisible() // A vencer
    await expect(page.getByText('R$ 300,00')).toBeVisible() // Atrasadas

    // Verifica se os itens da listagem aparecem na tela (suporta alternância desktop/mobile)
    await expect(page.locator('text=Aluguel do Templo - Setembro').locator('visible=true')).toBeVisible()
    await expect(page.locator('text=Imobiliária Central').locator('visible=true')).toBeVisible()
    await expect(page.locator('text=Conta de Luz Prédio Principal').locator('visible=true')).toBeVisible()

    if (page.viewportSize()?.width && page.viewportSize()!.width >= 1000) {
      await page.screenshot({
        path: '/home/jos-filipe-oliveira-pereira/.gemini/antigravity-ide/brain/51573bf9-c2ef-4e5f-953a-effaa407fa05/preview-filtro-competencia-melhorado.png',
      })
    }
  })

  test('abre modal de cadastro de nova conta e simula envio com sucesso', async ({ page }) => {
    let postBody: Record<string, unknown> | null = null

    await page.route('**/contas-a-pagar', async (route) => {
      if (route.request().method() === 'POST') {
        postBody = route.request().postDataJSON()
        await route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify({ ...MOCK_CONTA, id: 'nova-conta-id' }),
        })
      } else {
        await route.continue()
      }
    })

    await page.goto('/financeiro/contas-a-pagar')

    // Clica no botão de nova conta
    await page.getByRole('button', { name: /nova conta/i }).click()

    // Valida abertura do modal
    const modal = page.getByRole('dialog', { name: /nova conta a pagar/i })
    await expect(modal).toBeVisible()

    // Preenche os campos do formulário
    await page.getByLabel(/descrição/i).fill('Internet Fibra Óptica')
    await page.getByRole('button', { name: /nome avulso/i }).click()
    await page.getByPlaceholder(/nome do beneficiário sem cadastro/i).fill('Provedor Telecom')
    await page.getByLabel(/valor/i).fill('150,00')
    await page.getByLabel(/vencimento/i).fill('10/10/2026')

    // Salva screenshot do modal preenchido no desktop ou mobile
    if (page.viewportSize()?.width && page.viewportSize()!.width >= 1000) {
      await page.screenshot({
        path: '/home/jos-filipe-oliveira-pereira/.gemini/antigravity-ide/brain/51573bf9-c2ef-4e5f-953a-effaa407fa05/preview-modal-redesenhado-desktop.png',
      })
    } else {
      await page.screenshot({
        path: '/home/jos-filipe-oliveira-pereira/.gemini/antigravity-ide/brain/51573bf9-c2ef-4e5f-953a-effaa407fa05/preview-modal-redesenhado-mobile.png',
      })
    }

    // Submete o formulário
    await page.getByRole('button', { name: /cadastrar/i }).click()

    // Verifica se o formulário enviou os dados corretos
    expect(postBody).not.toBeNull()
    expect(postBody).toMatchObject({
      descricao: 'Internet Fibra Óptica',
      valor: '150.00',
      vencimento: '2026-10-10',
    })
  })

  test('abre modal de pagamento e confirma liquidação parcial/total', async ({ page }) => {
    let pagamentoBody: Record<string, unknown> | null = null

    await page.route('**/contas-a-pagar/*/pagamentos', async (route) => {
      pagamentoBody = route.request().postDataJSON()
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({ ...MOCK_CONTA, status: 'PAGA', valorPago: '1000.00' }),
      })
    })

    await page.goto('/financeiro/contas-a-pagar')

    // Clica no botão de registrar pagamento do primeiro item
    const btnPagar = page.getByRole('button', { name: /registrar pagamento/i }).first()
    await btnPagar.click()

    // Modal de pagamento deve abrir
    const modal = page.getByRole('dialog', { name: /registrar pagamento/i })
    await expect(modal).toBeVisible()

    // Confirma o pagamento
    await page.getByRole('button', { name: /confirmar pagamento/i }).click()

    // Valida payload enviado
    expect(pagamentoBody).not.toBeNull()
    expect(pagamentoBody).toMatchObject({
      valor: '1000.00',
      meioPagamento: 'PIX',
    })
  })

  test('aciona baixa por abatimento (dar baixa restante)', async ({ page }) => {
    let baixaAcionada = false

    await page.route('**/contas-a-pagar/*/dar-baixa-restante', async (route) => {
      baixaAcionada = true
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ...MOCK_CONTA_PARCIAL, status: 'PAGA' }),
      })
    })

    await page.goto('/financeiro/contas-a-pagar')

    // Na conta parcial, clica em "Baixar restante"
    const btnBaixar = page.getByRole('button', { name: /baixar restante/i }).first()
    await btnBaixar.click()

    expect(baixaAcionada).toBe(true)
  })

  test('abre modal de detalhe ao clicar em uma conta da lista', async ({ page }) => {
    await page.goto('/financeiro/contas-a-pagar', { waitUntil: 'domcontentloaded' })

    // Clica no item visível da lista
    const item = page.locator('text=Aluguel do Templo - Setembro').locator('visible=true')
    await expect(item).toBeVisible()
    await item.click()

    // O modal/drawer de detalhes deve abrir
    const modal = page.getByRole('dialog', { name: /detalhes da conta/i })
    await expect(modal).toBeVisible()

    // Valida os dados presentes no detalhe
    await expect(modal.getByText('R$ 1.000,00')).toBeVisible()
    await expect(modal.getByText('Imobiliária Central')).toBeVisible()

    // Salva screenshot do modal de detalhes desktop
    if (page.viewportSize()?.width && page.viewportSize()!.width >= 1000) {
      await page.screenshot({
        path: '/home/jos-filipe-oliveira-pereira/.gemini/antigravity-ide/brain/51573bf9-c2ef-4e5f-953a-effaa407fa05/preview-modal-detalhe-conta.png',
      })
    }

    // Fecha o modal de detalhe pelo botão fechar
    await modal.getByRole('button', { name: /fechar detalhes/i }).click()
    await expect(modal).not.toBeVisible()
  })

  test('valida busca de pessoas cadastradas, toggle de repetição com frequência e dropdown de pagamento', async ({ page }) => {
    await page.goto('/financeiro/contas-a-pagar')

    // 1. Testa busca de pessoa cadastrada e seleção via chip
    await page.getByRole('button', { name: /nova conta/i }).click()
    const modalConta = page.getByRole('dialog', { name: /nova conta a pagar/i })
    await expect(modalConta).toBeVisible()

    const inputBuscaPessoa = page.getByPlaceholder(/digite o nome para buscar/i)
    await expect(inputBuscaPessoa).toBeVisible()
    await inputBuscaPessoa.fill('Maria')

    // Dropdown de pessoas deve aparecer com "Maria de Oliveira"
    const opcaoPessoa = page.getByRole('button', { name: /maria de oliveira/i })
    await expect(opcaoPessoa).toBeVisible()

    if (page.viewportSize()?.width && page.viewportSize()!.width >= 1000) {
      await page.screenshot({
        path: '/home/jos-filipe-oliveira-pereira/.gemini/antigravity-ide/brain/51573bf9-c2ef-4e5f-953a-effaa407fa05/ajuste-02-beneficiario-digitacao-dropdown.png',
      })
    }

    // Seleciona a pessoa e verifica o chip
    await opcaoPessoa.click()
    await expect(page.getByText('Maria de Oliveira')).toBeVisible()
    await expect(page.getByTitle(/trocar pessoa/i)).toBeVisible()

    // 2. Testa toggle de repetição e SelectMenu de Frequência
    const toggleRepete = page.getByRole('button', { name: /ativar repetição de despesa/i })
    await toggleRepete.click()

    const gatilhoFreq = page.getByRole('button', { name: /frequência/i })
    await expect(gatilhoFreq).toBeVisible()
    await gatilhoFreq.click()

    // Valida que as opções de frequência estão visíveis
    await expect(page.getByRole('option', { name: /mensal/i })).toBeVisible()
    await expect(page.getByRole('option', { name: /semanal/i })).toBeVisible()

    if (page.viewportSize()?.width && page.viewportSize()!.width >= 1000) {
      await page.screenshot({
        path: '/home/jos-filipe-oliveira-pereira/.gemini/antigravity-ide/brain/51573bf9-c2ef-4e5f-953a-effaa407fa05/ajuste-03-frequencia-recorrencia-aberta.png',
      })
    }

    // Fecha o modal de nova conta
    await modalConta.getByRole('button', { name: /fechar/i }).click()
    await expect(modalConta).not.toBeVisible()

    // 3. Testa modal de pagamento e dropdown de meio de pagamento
    const btnPagar = page.locator('button[aria-label="Registrar pagamento"]').locator('visible=true').first()
    await btnPagar.click()
    const modalPagamento = page.getByRole('dialog', { name: /registrar pagamento/i })
    await expect(modalPagamento).toBeVisible()

    const gatilhoMeio = page.getByRole('button', { name: /meio de pagamento/i })
    await gatilhoMeio.click()

    await expect(page.getByRole('option', { name: /pix/i })).toBeVisible()
    await expect(page.getByRole('option', { name: /boleto/i })).toBeVisible()

    if (page.viewportSize()?.width && page.viewportSize()!.width >= 1000) {
      await page.waitForTimeout(250)
      await page.screenshot({
        path: '/home/jos-filipe-oliveira-pereira/.gemini/antigravity-ide/brain/51573bf9-c2ef-4e5f-953a-effaa407fa05/ajuste-01-modal-pagamento-dropdown.png',
      })
    }

    // Seleciona uma opção para fechar o dropdown antes de clicar no botão do footer
    await page.getByRole('option', { name: /boleto/i }).click()

    await page.getByRole('button', { name: /cancelar/i }).click()
    await expect(modalPagamento).not.toBeVisible()
  })

  test('abre modal de edição de conta existente com valor pré-preenchido e salva sem erro Zod', async ({ page }) => {
    await page.goto('/financeiro/contas-a-pagar', { waitUntil: 'domcontentloaded' })
    await expect(page.getByRole('heading', { name: /contas a pagar/i })).toBeVisible()

    // Abre o modal de detalhe clicando na conta
    const item = page.locator('text=Aluguel do Templo - Setembro').locator('visible=true')
    await expect(item).toBeVisible()
    await item.click()

    // O modal de detalhes abre
    const modalDetalhe = page.getByRole('dialog', { name: /detalhes da conta/i })
    await expect(modalDetalhe).toBeVisible()

    // Clica no botão de editar conta dentro do modal de detalhe
    const btnEditar = modalDetalhe.getByRole('button', { name: /editar conta/i }).first()
    await expect(btnEditar).toBeVisible()
    await btnEditar.click()

    // Valida abertura do modal de edição
    const modalEdicao = page.getByRole('dialog', { name: /editar conta a pagar/i })
    await expect(modalEdicao).toBeVisible()

    // O valor deve estar formatado e sem erro do Zod "expected string, received number"
    await expect(page.getByLabel(/valor previsto/i)).toHaveValue(/R\$\s*1\.000,00/)
    await expect(page.getByText(/invalid input/i)).not.toBeVisible()

    // Clica em Salvar alterações
    await page.getByRole('button', { name: /salvar alterações/i }).click()

    // Verifica que não há mensagens de erro de Zod
    await expect(page.getByText(/invalid input/i)).not.toBeVisible()
    await expect(modalEdicao).not.toBeVisible()
  })

  test.describe('Mobile Viewport (iPhone 14 / WebKit)', () => {
    test.use({ viewport: { width: 390, height: 844 } })

    test('exibe cards responsivos no mobile e expande detalhes ao clicar', async ({ page }) => {
      await page.goto('/financeiro/contas-a-pagar')

      // Verifica visibilidade da lista responsiva
      const itemDesc = page.locator('text=Aluguel do Templo - Setembro').locator('visible=true')
      await expect(itemDesc).toBeVisible()

      // Clica para expandir os detalhes no card mobile
      await itemDesc.click()

      // Detalhes como "Imobiliária Central" e datas devem ser visíveis
      await expect(page.locator('text=Imobiliária Central').locator('visible=true').first()).toBeVisible()
    })
  })
})
