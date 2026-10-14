export interface ResumoAssinatura {
    plano: 'BASICO' | 'PRO' | 'PRO_PLUS' | 'ENTERPRISE';
    nomePlano: string;
    valorMensal: number;
    status: 'TRIAL' | 'ATIVA' | 'PAUSADA' | 'CANCELADA';
    diasRestantesTrial: number;
    totalPessoas: number;
    limitePessoas: number;
    percentualPessoas: number;
    totalCongregacoes: number;
    limiteCongregacoes: number;
    percentualCongregacoes: number;
    ehMatriz: boolean;
}

export async function obterResumoAssinatura(): Promise<ResumoAssinatura> {
    const response = await fetch('/api/igrejas/minha/assinatura');
    if (!response.ok) {
        throw new Error('Falha ao carregar dados da assinatura');
    }
    return response.json();
}

export async function alterarPlanoAssinatura(novoPlano: string): Promise<void> {
    const response = await fetch('/api/igrejas/minha/assinatura/alterar-plano', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ novoPlano }),
    });
    if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.message || 'Falha ao alterar plano da igreja');
    }
}

export async function atualizarCartaoAssinatura(cardTokenId: string): Promise<void> {
    const response = await fetch('/api/igrejas/minha/assinatura/cartao', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cardTokenId }),
    });
    if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.message || 'Falha ao atualizar cartão de crédito');
    }
}

export async function cancelarAssinatura(): Promise<void> {
    const response = await fetch('/api/igrejas/minha/assinatura/cancelar', {
        method: 'POST',
    });
    if (!response.ok) {
        throw new Error('Falha ao cancelar assinatura');
    }
}
