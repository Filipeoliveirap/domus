export interface PlanoServidor {
    id: string;
    nomeExibicao: string;
    limitePessoas: number;
    limiteCongregacoes: number;
    valorMensal: number;
    featuresHabilitadas: string[];
    descricoesFeaturesHabilitadas: string[];
}

export interface CadastroCongregacaoPayload {
    codigoConvite: string;
    nome: string;
    nomeAdmin: string;
    emailAdmin: string;
    senha: string;
}

export async function registrarCongregacaoFilha(payload: CadastroCongregacaoPayload): Promise<any> {
    const response = await fetch('/api/igrejas/registrar-congregacao', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
    });
    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Falha ao cadastrar congregação');
    }
    return response.json();
}

export async function consultarCodigoConvite(codigo: string): Promise<any> {
    const response = await fetch(`/api/igrejas/convites/${encodeURIComponent(codigo)}`);
    if (!response.ok) {
        throw new Error('Falha ao consultar código de convite');
    }
    return response.json();
}

export async function buscarPlanosServidor(): Promise<PlanoServidor[]> {
    try {
        const response = await fetch('/api/planos');
        if (!response.ok) {
            throw new Error('Falha ao carregar planos');
        }
        return await response.json();
    } catch {
        // Fallback defensivo sincronizado com PlanoAssinatura v2
        return [
            {
                id: 'BASICO',
                nomeExibicao: 'Básico',
                limitePessoas: 50,
                limiteCongregacoes: 0,
                valorMensal: 49,
                featuresHabilitadas: [],
                descricoesFeaturesHabilitadas: [
                    'Membros, Células & Famílias',
                    'Ministérios & Escalas de Voluntários',
                    'Gestão de Cultos & Eventos',
                    'Dízimos & Ofertas Básicos'
                ]
            },
            {
                id: 'PRO',
                nomeExibicao: 'Pro',
                limitePessoas: 200,
                limiteCongregacoes: 2,
                valorMensal: 129,
                featuresHabilitadas: ['FEED_SOCIAL', 'CONTAS_A_PAGAR', 'CHECKOUT_EVENTO', 'RELATORIOS_AVANCADOS', 'CAMPOS_PERSONALIZADOS'],
                descricoesFeaturesHabilitadas: [
                    'Tudo do Plano Básico',
                    'Contas a Pagar & Despesas',
                    'Inscrições Pagas via PIX/Cartão',
                    'Feed Social & Mural de Avisos',
                    'Balancete Anual Contábil (12 meses)',
                    'Campos Personalizados',
                    'Até 2 Congregações Inclusas'
                ]
            },
            {
                id: 'PRO_PLUS',
                nomeExibicao: 'Pro+',
                limitePessoas: 600,
                limiteCongregacoes: 5,
                valorMensal: 249,
                featuresHabilitadas: ['FEED_SOCIAL', 'CONTAS_A_PAGAR', 'CHECKOUT_EVENTO', 'RELATORIOS_AVANCADOS', 'CAMPOS_PERSONALIZADOS'],
                descricoesFeaturesHabilitadas: [
                    'Tudo do Plano Pro',
                    'Balancete Consolidado Matriz/Filhas',
                    'Até 5 Congregações Inclusas'
                ]
            },
            {
                id: 'ENTERPRISE',
                nomeExibicao: 'Enterprise',
                limitePessoas: 99999,
                limiteCongregacoes: 9999,
                valorMensal: 449,
                featuresHabilitadas: ['FEED_SOCIAL', 'CONTAS_A_PAGAR', 'CHECKOUT_EVENTO', 'RELATORIOS_AVANCADOS', 'CAMPOS_PERSONALIZADOS'],
                descricoesFeaturesHabilitadas: [
                    'Tudo do Plano Pro+',
                    'Pessoas e Congregações Ilimitadas',
                    'Suporte Prioritário Direto'
                ]
            }
        ];
    }
}
