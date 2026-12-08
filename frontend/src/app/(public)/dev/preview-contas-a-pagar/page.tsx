'use client'

import React, { useEffect, useState } from 'react'
import { useAuthStore } from '@/store/authStore'
import { useQueryClient } from '@tanstack/react-query'
import { ContasAPagarPage } from '@/components/financeiro/contas-a-pagar/ContasAPagarPage'
import type { ContaResponse, ResumoContasResponse } from '@/types/contas-a-pagar'

const MOCK_RESUMO: ResumoContasResponse = {
  venceHoje: '150.00',
  aVencerNoMes: '1250.00',
  atrasadas: '300.00',
  pagasNoMes: '450.00',
}

const MOCK_CONTAS: ContaResponse[] = [
  {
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
    observacoes: 'Nota fiscal anexada com comprovante de recibo.',
    anexoId: 'anexo-1',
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
  },
  {
    id: 'c2222222-2222-2222-2222-222222222222',
    categoriaId: 'cat-2',
    categoriaNome: 'Energia Elétrica',
    categoriaCor: '#f59e0b',
    beneficiario: {
      pessoaId: null,
      pessoaNome: null,
      texto: 'Companhia Energética',
      pessoaRemovida: false,
    },
    descricao: 'Conta de Luz Prédio Principal',
    valor: '500.00',
    valorPago: '200.00',
    vencimento: '2026-09-20',
    diasParaVencimento: -5,
    atrasada: true,
    status: 'PARCIAL',
    observacoes: 'Primeira parcela de R$ 200 paga via PIX.',
    anexoId: null,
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
  },
]

export default function PreviewContasAPagarPage() {
  const qc = useQueryClient()
  const [pronto, setPronto] = useState(false)

  useEffect(() => {
    // Configura sessão ativa de Admin
    useAuthStore.setState({
      id: 'usr-preview',
      nome: 'Pastor João Silva',
      role: 'ADMIN_IGREJA',
      igrejaId: 'ig-preview',
      igrejaNome: 'Comunidade da Graça',
      fotoId: null,
      cargo: 'Pastor Titular',
      igrejaSigla: 'CG',
      igrejaLogoId: null,
      capacidadesExtras: [],
      precisaAceitarTermos: false,
      termosAceitosEm: '2026-01-01T00:00:00Z',
      rotulos: null,
      igrejaMaeId: null,
      statusAssinatura: 'ATIVA',
      isAuthenticated: true,
      hidratado: true,
    })

    // Semeia React Query Cache para que a página funcione 100% offline sem depender de backend
    qc.setQueryData(['contas-a-pagar', 'resumo', ''], MOCK_RESUMO)
    qc.setQueryData(['contas-a-pagar', 'listar', {}], {
      content: MOCK_CONTAS,
      pageNumber: 0,
      pageSize: 20,
      totalElements: 2,
      totalPages: 1,
      last: true,
    })
    qc.setQueryData(['contas-a-pagar', 'listar', { status: 'EM_ABERTO' }], {
      content: MOCK_CONTAS,
      pageNumber: 0,
      pageSize: 20,
      totalElements: 2,
      totalPages: 1,
      last: true,
    })
    const mockCategorias = [
      { id: 'cat-1', nome: 'Aluguel' },
      { id: 'cat-2', nome: 'Energia Elétrica' },
      { id: 'cat-3', nome: 'Manutenção' },
    ]
    qc.setQueryData(['categorias', 'select'], mockCategorias)
    qc.setQueryData(['categorias', 'todas'], mockCategorias)

    MOCK_CONTAS.forEach((conta) => {
      qc.setQueryData(['contas-a-pagar', 'detail', conta.id], conta)
    })

    setPronto(true)
  }, [qc])

  if (!pronto) return <div style={{ padding: 24 }}>Carregando preview...</div>

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '16px' }}>
      <div style={{
        background: '#EFF6FF',
        border: '1px solid #BFDBFE',
        borderRadius: '8px',
        padding: '12px 16px',
        marginBottom: '16px',
        fontSize: '13px',
        color: '#1E40AF',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <span>
          ⚡ <strong>Ambiente de Validação Visual & E2E (Contas a Pagar)</strong> — Dados mockados interativos em memória.
        </span>
      </div>

      <ContasAPagarPage podeGerenciar />
    </div>
  )
}
