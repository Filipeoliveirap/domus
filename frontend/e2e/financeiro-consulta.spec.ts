import { expect, test } from '@playwright/test'
import type { MovimentacaoResponse } from '../src/types/financeiro/movimentacao.type'

test.use({ viewport: { width: 390, height: 844 } })

const MOVIMENTACAO: MovimentacaoResponse = {
  id: 'de1e3a14-f193-4589-93ab-1a7f70e93955',
  tipo: 'ENTRADA',
  valor: '100.00',
  dataMovimentacao: '2026-12-08',
  descricao: 'Contribuição de dezembro',
  categoriaId: 'categoria-1',
  categoriaNome: 'Contribuições',
  contribuintes: [],
  criadoPorNome: 'Tesoureiro',
  atualizadoPorNome: null,
  arquivada: false,
}

const CATEGORIA = { id: 'categoria-1', nome: 'Contribuições', tipo: 'ENTRADA', temVinculo: true }

test('consulta registros no mobile e protege as telas de escrita', async ({ page }) => {
  test.setTimeout(75_000)
  await page.addInitScript(() => localStorage.setItem('domus_boas_vindas_vistas', 'true'))
  await page.route('**/api/**', async (route) => {
    const { pathname } = new URL(route.request().url())
    const paginar = (item: unknown) => ({ content: [item], totalPages: 1, totalElements: 1 })

    switch (pathname) {
      case '/api/auth/me':
        return route.fulfill({ json: {
          id: 'consulta-e2e', nome: 'Consulta E2E', role: 'ACESSO_COMUM',
          igrejaId: 'igreja-e2e', igrejaNome: 'Igreja E2E', capacidadesExtras: ['FINANCEIRO_LEITURA'],
          precisaAceitarTermos: false, statusAssinatura: 'ATIVA', plano: 'ENTERPRISE',
        } })
      case '/api/movimentacoes':
        return route.fulfill({ json: paginar(MOVIMENTACAO) })
      case '/api/movimentacoes/arquivadas':
        return route.fulfill({ json: [{ ...MOVIMENTACAO, descricao: 'Movimentação arquivada', arquivada: true }] })
      case `/api/movimentacoes/${MOVIMENTACAO.id}`:
        return route.fulfill({ json: MOVIMENTACAO })
      case '/api/categorias':
        return route.fulfill({ json: paginar(CATEGORIA) })
      case '/api/categorias/todas':
        return route.fulfill({ json: [CATEGORIA] })
      case '/api/categorias/arquivadas':
        return route.fulfill({ json: [CATEGORIA] })
      case '/api/busca/global':
        return route.fulfill({ json: [
          { id: MOVIMENTACAO.id, tipo: 'MOVIMENTACAO', titulo: 'Resultado financeiro', subtitulo: 'Entrada' },
          { id: 'usuario-cache', tipo: 'USUARIO', titulo: 'Usuário de uma busca anterior', subtitulo: 'Usuários' },
        ] })
      case '/api/igrejas/minha':
        return route.fulfill({ json: { id: 'igreja-e2e', nome: 'Igreja E2E', plano: 'ENTERPRISE' } })
      default:
        return route.fulfill({ json: [] })
    }
  })

  await page.goto('/financeiro/movimentacoes')
  await expect(page.getByRole('heading', { name: 'Movimentações' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Financeiro', exact: true })).toHaveCount(1)
  const relatorios = page.getByRole('link', { name: 'Relatórios', exact: true })
  await relatorios.scrollIntoViewIfNeeded()
  await expect(relatorios).toBeInViewport()
  await expect(page.getByText('Contribuição de dezembro')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Nova movimentação' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Ações', exact: true })).toHaveCount(0)
  const buscaGlobal = page.getByPlaceholder('Buscar pessoas, eventos, finanças...')
  await buscaGlobal.fill('contribuição')
  await expect(page.getByRole('button', { name: /resultado financeiro/i })).toBeVisible()
  await expect(page.getByText('Usuário de uma busca anterior')).toHaveCount(0)
  await buscaGlobal.fill('')
  await page.getByText('Contribuição de dezembro').click()
  const detalhe = page.getByRole('dialog')
  await expect(detalhe.getByText('Contribuição de dezembro')).toBeVisible()
  await expect(detalhe.getByRole('link', { name: 'Editar movimentação' })).toHaveCount(0)

  await page.goto('/financeiro/movimentacoes/arquivadas')
  await expect(page.getByText('Movimentação arquivada')).toBeVisible()
  await expect(page.getByRole('button', { name: /restaurar|excluir/i })).toHaveCount(0)

  await page.goto('/financeiro/categorias')
  await expect(page.getByText('Contribuições', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: /^(nova categoria|ações)$/i })).toHaveCount(0)

  await page.goto('/financeiro/categorias/arquivadas')
  await expect(page.getByText('Contribuições', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: /restaurar|excluir/i })).toHaveCount(0)

  for (const segmento of ['cadastrar', MOVIMENTACAO.id]) {
    await page.goto(`/financeiro/movimentacoes/${segmento}`)
    await expect(page.getByRole('heading', { name: 'Acesso restrito' })).toBeVisible()
    await expect(page.getByRole('button', { name: /salvar|cadastrar/i })).toHaveCount(0)
  }
})
