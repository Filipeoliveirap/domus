import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 390, height: 844 } })

test('administrador liga e desliga a consulta financeira da igreja', async ({ page }) => {
  let habilitada = false
  const alteracoes: boolean[] = []
  const sessao = {
    id: 'administrador', nome: 'Administrador', role: 'ADMIN_IGREJA',
    igrejaId: 'igreja', igrejaNome: 'Igreja Teste', capacidadesExtras: [],
    precisaAceitarTermos: false, statusAssinatura: 'ATIVA',
  }

  await page.addInitScript(() => localStorage.setItem('domus_boas_vindas_vistas', 'true'))
  await page.route('**/api/**', async (route) => {
    const { pathname } = new URL(route.request().url())
    if (pathname === '/api/auth/me') return route.fulfill({ json: sessao })
    if (pathname === '/api/igrejas/minha') return route.fulfill({ json: {
      id: 'igreja', nome: 'Igreja Teste', emailContato: 'igreja@teste.com',
      consultaFinanceiraParaTodos: habilitada,
    } })
    if (pathname === '/api/igrejas/minha/consulta-financeira') {
      expect(route.request().method()).toBe('PUT')
      const body = route.request().postDataJSON()
      expect(body).toEqual({ habilitada: !habilitada })
      habilitada = body.habilitada
      alteracoes.push(habilitada)
      return route.fulfill({ status: 204 })
    }
    return route.fulfill({ json: [] })
  })

  await page.goto('/configuracoes/igreja')
  const consulta = page.getByRole('checkbox', { name: 'Permitir consulta financeira para todos da igreja' })
  await expect(consulta).not.toBeChecked()
  await consulta.click()
  await expect(consulta).toBeChecked()
  await page.reload()
  await expect(consulta).toBeChecked()
  await consulta.click()
  await expect(consulta).not.toBeChecked()
  expect(alteracoes).toEqual([true, false])
})
