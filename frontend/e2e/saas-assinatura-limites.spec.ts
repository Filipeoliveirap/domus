import { test, expect } from '@playwright/test';

const MOCK_ADMIN_SESSAO = {
  id: 'usr-admin-e2e',
  nome: 'Pastor João Silva',
  email: 'pastor@igreja.org',
  igrejaId: 'igreja-e2e',
  igrejaNome: 'Igreja Central Esperança',
  role: 'ADMIN_IGREJA',
  fotoId: null,
  cargo: 'Pastor',
  igrejaSigla: 'ICE',
  igrejaLogoId: null,
  capacidadesExtras: [],
  precisaAceitarTermos: false,
  termosAceitosEm: '2026-01-01T00:00:00Z',
  rotulos: null,
  igrejaMaeId: null,
  statusAssinatura: 'ATIVA',
  plano: 'PRO',
};

test.describe('SaaS Subscription & Limit Enforcement E2E', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('domus_boas_vindas_vistas', 'true');
    });

    await page.context().addCookies([
      { name: 'XSRF-TOKEN', value: 'mock-csrf-token', domain: 'localhost', path: '/' },
    ]);

    await page.route('**/api/planos*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 'BASICO',
            nomeExibicao: 'Básico',
            limitePessoas: 50,
            limiteCongregacoes: 0,
            valorMensal: 49,
            featuresHabilitadas: ['FEED_SOCIAL', 'CONTAS_A_PAGAR', 'CHECKOUT_EVENTO', 'RELATORIOS_AVANCADOS', 'CAMPOS_PERSONALIZADOS'],
            descricoesFeaturesHabilitadas: ['Gestão Completa Solo', 'Até 50 Membros']
          },
          {
            id: 'PRO',
            nomeExibicao: 'Pro',
            limitePessoas: 200,
            limiteCongregacoes: 2,
            valorMensal: 129,
            featuresHabilitadas: ['FEED_SOCIAL', 'CONTAS_A_PAGAR', 'CHECKOUT_EVENTO', 'RELATORIOS_AVANCADOS', 'CAMPOS_PERSONALIZADOS', 'COMPARTILHAMENTO_CONGREGACOES'],
            descricoesFeaturesHabilitadas: ['Rede de Igrejas', 'Até 200 Membros', '2 Filiais']
          },
          {
            id: 'PRO_PLUS',
            nomeExibicao: 'Pro+',
            limitePessoas: 600,
            limiteCongregacoes: 5,
            valorMensal: 249,
            featuresHabilitadas: ['FEED_SOCIAL', 'CONTAS_A_PAGAR', 'CHECKOUT_EVENTO', 'RELATORIOS_AVANCADOS', 'CAMPOS_PERSONALIZADOS', 'COMPARTILHAMENTO_CONGREGACOES'],
            descricoesFeaturesHabilitadas: ['Rede Expandida', 'Até 600 Membros', '5 Filiais']
          },
          {
            id: 'ENTERPRISE',
            nomeExibicao: 'Enterprise',
            limitePessoas: 99999,
            limiteCongregacoes: 9999,
            valorMensal: 449,
            featuresHabilitadas: ['FEED_SOCIAL', 'CONTAS_A_PAGAR', 'CHECKOUT_EVENTO', 'RELATORIOS_AVANCADOS', 'CAMPOS_PERSONALIZADOS', 'COMPARTILHAMENTO_CONGREGACOES'],
            descricoesFeaturesHabilitadas: ['Ilimitado', 'Suporte Prioritário']
          }
        ]),
      });
    });

    await page.route('**/*', async (route) => {
      const url = route.request().url();
      if (url.includes('/auth/me')) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(MOCK_ADMIN_SESSAO),
        });
      } else if (url.includes('/auth/refresh')) {
        await route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
      } else if (url.includes('/api/igrejas/minha')) {
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ id: 'igreja-e2e', nome: 'Igreja Central Esperança', plano: 'PRO' }) });
      } else if (url.includes('/api/notificacoes') || url.includes('/api/postagens') || url.includes('/api/ministerios') || url.includes('/api/pessoas/bairros')) {
        await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
      } else if (url.includes('/api/inicio')) {
        await route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
      } else {
        await route.continue();
      }
    });
  });

  test('1. Exibe a tabela comparativa de planos e valores na rota /planos', async ({ page }) => {
    await page.goto('/planos');

    await expect(page.getByText('Básico', { exact: true })).toBeVisible();
    await expect(page.getByText('Pro', { exact: true })).toBeVisible();
    await expect(page.getByText('Pro+', { exact: true })).toBeVisible();
    await expect(page.getByText('Enterprise', { exact: true })).toBeVisible();

    await expect(page.getByText('79,00', { exact: true })).toBeVisible();
    await expect(page.getByText('179,00', { exact: true })).toBeVisible();
    await expect(page.getByText('299,00', { exact: true })).toBeVisible();
    await expect(page.getByText('499,00', { exact: true })).toBeVisible();
  });

  test('2. Fluxo Matriz: Seleciona plano Pro -> Preenche Igreja -> Preenche Admin -> Checkout Trial 14 dias -> Sucesso', async ({ page }) => {
    await page.route('**/igrejas/registrar*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ...MOCK_ADMIN_SESSAO,
          nome: 'Pastor Marcos',
          igrejaNome: 'Igreja Graça e Paz',
        }),
      });
    });

    await page.goto('/cadastro?plano=PRO');

    // Passo 1: Dados da Igreja
    await expect(page.getByRole('heading', { name: /Cadastre sua igreja/i })).toBeVisible();
    const inputNomeIgreja = page.locator('#nomeIgreja');
    await inputNomeIgreja.click();
    await inputNomeIgreja.pressSequentially('Igreja Graça e Paz');
    await page.fill('#emailContato', 'contato@gracaepaz.org');
    await page.fill('#telefoneContato', '11988887777');
    await page.click('button[type="submit"]');

    // Passo 2: Administrador
    await expect(page.getByRole('heading', { name: /Crie sua conta de administrador/i })).toBeVisible();
    const inputNomeAdmin = page.locator('#nomeAdmin');
    await expect(inputNomeAdmin).toBeVisible();
    await inputNomeAdmin.fill('Pastor Marcos');
    await expect(inputNomeAdmin).toHaveValue('Pastor Marcos');
    await page.fill('#emailAdmin', 'marcos@gracaepaz.org');
    await page.fill('#senhaAdmin', 'SenhaForte123@');
    await page.fill('#confirmarSenha', 'SenhaForte123@');
    await page.click('input[type="checkbox"]');
    await page.getByRole('button', { name: /Continuar/i }).click();

    // Passo 3: Ativação e Checkout de Trial 14 dias
    await expect(page.getByRole('heading', { name: /Ative seus 14 dias de teste/i })).toBeVisible();
    await expect(page.getByText(/Plano Pro/i)).toBeVisible();
    await expect(page.getByText('14 dias grátis', { exact: true })).toBeVisible();

    await page.fill('#numeroCartao', '4111111111111111');
    await page.fill('#nomeTitular', 'MARCOS OLIVEIRA');
    await page.fill('#validadeCartao', '12/28');
    await page.fill('#cvvCartao', '123');

    await page.getByRole('button', { name: /Começar 14 dias grátis/i }).click();

    // Passo 4: Onboarding e Sucesso
    await expect(page.getByRole('heading', { name: /Igreja criada/i })).toBeVisible();
    await expect(page.getByText(/Igreja Graça e Paz/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /Cadastrar pessoas/i })).toBeVisible();
  });

  test('3. Fluxo Filha: Validação de convite animada em /convite/congregacao -> Avança para /cadastro sem pedir cartão', async ({ page }) => {
    await page.route('**/api/igrejas/convites/DOMUS-K7M9P2', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          estado: 'VALIDO',
          matrizNome: 'Igreja Central Esperança',
          planoNome: 'Pro',
          limiteCongregacoes: 3,
          congregacoesAtuais: 1,
        }),
      });
    });

    await page.route('**/igrejas/registrar*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ...MOCK_ADMIN_SESSAO,
          nome: 'Líder Filha',
          igrejaNome: 'Congregação Bairro Alto',
        }),
      });
    });

    // Acessa com o código
    await page.goto('/convite/congregacao?codigo=DOMUS-K7M9P2');

    // Valida card com animação suave e nome da matriz
    await expect(page.getByText(/Código Válido!/i)).toBeVisible();
    await expect(page.getByText(/Sua igreja fará parte da/i)).toBeVisible();
    await expect(page.getByText(/Igreja Central Esperança/i).first()).toBeVisible();
    await expect(page.getByText(/Isento de cobrança/i)).toBeVisible();

    // Clica no CTA para ir ao cadastro
    await page.getByRole('link', { name: /Cadastrar minha igreja agora/i }).click();
    await expect(page).toHaveURL(/\/cadastro\?codigo=DOMUS-K7M9P2/);

    // Passo 1
    await expect(page.getByRole('heading', { name: /Cadastre sua igreja/i })).toBeVisible();
    await page.fill('#nomeIgreja', 'Congregação Bairro Alto');
    await page.fill('#emailContato', 'filha@central.org');
    await page.fill('#telefoneContato', '11977776666');
    await page.click('button[type="submit"]');

    // Passo 2
    await expect(page.getByRole('heading', { name: /Crie sua conta de administrador/i })).toBeVisible();
    await page.fill('#nomeAdmin', 'Líder Filha');
    await page.fill('#emailAdmin', 'lider@central.org');
    await page.fill('#senhaAdmin', 'SenhaForte123@');
    await page.fill('#confirmarSenha', 'SenhaForte123@');
    await page.click('input[type="checkbox"]');
    await page.getByRole('button', { name: /Continuar/i }).click();

    // Passo 3: Confirmação de Vínculo (ISENTO DE CARTÃO)
    await expect(page.getByRole('heading', { name: /Confirme o vínculo da igreja/i })).toBeVisible();
    await expect(page.getByText(/Igreja Central Esperança/i)).toBeVisible();
    await expect(page.locator('#numeroCartao')).toHaveCount(0);

    await page.getByRole('button', { name: /Concluir cadastro gratuitamente/i }).click();

    // Passo 4: Sucesso
    await expect(page.getByRole('heading', { name: /Igreja criada/i })).toBeVisible();
    await expect(page.getByText(/Congregação Bairro Alto/i)).toBeVisible();
  });

  test('4. Validação manual de código em /convite/congregacao com digitação e reset', async ({ page }) => {
    await page.route('**/api/igrejas/convites/DOMUS-MANUAL', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          estado: 'VALIDO',
          matrizNome: 'Igreja Matriz Alpha',
          planoNome: 'Pro+',
          limiteCongregacoes: 5,
          congregacoesAtuais: 2,
        }),
      });
    });

    await page.goto('/convite/congregacao');

    // Formulário inicial
    await expect(page.getByRole('heading', { name: /Código de Acesso/i })).toBeVisible();
    const input = page.locator('#input-codigo');
    await input.click();
    await input.pressSequentially('DOMUS-MANUAL');
    await page.getByRole('button', { name: /Validar código/i }).click();

    // Card de sucesso aparece
    await expect(page.getByText(/Código Válido!/i)).toBeVisible();
    await expect(page.getByText(/Igreja Matriz Alpha/i).first()).toBeVisible();

    // Clica para digitar outro código
    await page.getByRole('button', { name: /Digitar outro código/i }).click();

    // Volta para o formulário limpo
    await expect(page.getByRole('heading', { name: /Código de Acesso/i })).toBeVisible();
    await expect(page.locator('#input-codigo')).toHaveValue('');
  });

  test('5. Exibe mensagem amigável de erro se código de convite for inválido ou esgotado em /convite/congregacao', async ({ page }) => {
    await page.route('**/api/igrejas/convites/DOMUS-ESGOTADO', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          estado: 'LIMITE_EXCEDIDO',
          matrizNome: 'Igreja Matriz Lotada',
          planoNome: 'Básico',
        }),
      });
    });

    await page.goto('/convite/congregacao?codigo=DOMUS-ESGOTADO');
    await expect(page.getByText(/atingiu a capacidade máxima de congregações vinculadas/i)).toBeVisible();
  });

  test('6. Gestão de Assinatura: Exibe consumo de congregações e bloco de convite com link e WhatsApp', async ({ page }) => {
    await page.goto('/configuracoes/assinatura');

    await expect(page.getByRole('heading', { name: /Minha Assinatura Domus/i })).toBeVisible();
    await expect(page.getByText(/Consumo de Pessoas Ativas/i)).toBeVisible();
    await expect(page.getByText(/Congregações Vinculadas/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /Copiar link/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /WhatsApp/i })).toBeVisible();
  });

  test('7. Exibe banner de assinatura pausada (dunning) com botão de atualizar cartão', async ({ page }) => {
    const sessaoPausada = JSON.stringify({
      ...MOCK_ADMIN_SESSAO,
      statusAssinatura: 'PAUSADA',
    });

    await page.route('**/*', async (route) => {
      if (route.request().url().includes('/auth/me')) {
        await route.fulfill({ status: 200, contentType: 'application/json', body: sessaoPausada });
      } else {
        await route.continue();
      }
    });

    await page.goto('/inicio');

    await expect(page.getByText(/Assinatura Pausada por Pendência de Pagamento/i)).toBeVisible();
    await expect(page.getByText(/O sistema está operando em modo de leitura apenas/i)).toBeVisible();
    await expect(page.getByRole('link', { name: /Atualizar Cartão/i })).toBeVisible();
  });

  test('8. Exibe modal de limite de pessoas excedido ao tentar cadastrar além da cota', async ({ page }) => {
    const sessaoBasico = JSON.stringify({ ...MOCK_ADMIN_SESSAO, plano: 'BASICO' });

    await page.route('**/*', async (route) => {
      const url = route.request().url();
      const method = route.request().method();

      if (url.includes('/auth/me')) {
        await route.fulfill({ status: 200, contentType: 'application/json', body: sessaoBasico });
      } else if (url.includes('/api/pessoas/bairros')) {
        await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
      } else if (url.includes('/api/pessoas') && method === 'POST') {
        await route.fulfill({
          status: 402,
          contentType: 'application/json',
          body: JSON.stringify({
            status: 402,
            codigo: 'LIMITE_PLANO_EXCEDIDO',
            mensagem: 'Sua igreja atingiu o limite de 60 pessoas do plano Básico.',
          }),
        });
      } else if (url.includes('/api/pessoas') && method === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ content: [], totalElements: 0 }),
        });
      } else if (url.includes('/api/')) {
        await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
      } else {
        await route.continue();
      }
    });

    await page.goto('/pessoas/cadastrar');

    const inputNome = page.locator('#nome');
    await expect(inputNome).toBeVisible({ timeout: 15000 });
    await inputNome.fill('Pessoa 61');

    const btnSubmit = page.getByRole('button', { name: /salvar pessoa/i });
    await expect(btnSubmit).toBeEnabled();
    await btnSubmit.click();

    await expect(page.getByText(/capacidade máxima/i)).toBeVisible();
    await expect(page.getByRole('link', { name: /Fazer Upgrade do Plano/i })).toBeVisible();
  });

  test('9. Renderiza a tela de assinatura cancelada em /assinatura-cancelada', async ({ page }) => {
    await page.goto('/assinatura-cancelada');

    await expect(page.getByRole('heading', { name: /Assinatura Cancelada/i })).toBeVisible();
    await expect(page.getByText(/A assinatura do plano Domus da sua igreja foi cancelada/i)).toBeVisible();
    await expect(page.getByRole('link', { name: /Reativar Assinatura Agora/i })).toBeVisible();
  });

  test('10. Renderiza a tela de login do superadmin com design Domus em /admin/login', async ({ page }) => {
    await page.goto('/admin/login');

    await expect(page.getByText(/Gestão da Plataforma · Admin Master/i)).toBeVisible();
    await expect(page.getByPlaceholder('admin@domus.com')).toBeVisible();
    await expect(page.getByRole('button', { name: /Acessar Painel Admin/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /Voltar ao login da igreja/i })).toBeVisible();
  });

  test.describe('Mobile Viewport (iPhone 14)', () => {
    test.use({ viewport: { width: 390, height: 844 } });

    test('11. Renderiza /planos responsivo em mobile', async ({ page }) => {
      await page.goto('/planos');
      await expect(page.getByText('Básico', { exact: true })).toBeVisible();
      await expect(page.getByText('Pro', { exact: true })).toBeVisible();
    });

    test('12. Renderiza formulário de convite responsivo em mobile', async ({ page }) => {
      await page.goto('/convite/congregacao?codigo=DOMUS-MOBILE');
      await expect(page.getByRole('heading', { name: /Código de Acesso/i })).toBeVisible();
    });
  });
});
