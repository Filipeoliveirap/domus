import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import ConviteCongregacaoPage from '../page'
import * as planoService from '@/services/plano.service'

const mockSearchParams = new URLSearchParams()
vi.mock('next/navigation', () => ({
  useSearchParams: () => mockSearchParams,
  useRouter: () => ({
    push: vi.fn(),
  }),
}))

vi.mock('@/services/plano.service', async (importOriginal) => {
  const actual = await importOriginal<typeof planoService>()
  return {
    ...actual,
    consultarCodigoConvite: vi.fn(),
  }
})

describe('ConviteCongregacaoPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockSearchParams.delete('codigo')
  })

  it('renderiza o formulário inicial de código de convite', () => {
    render(<ConviteCongregacaoPage />)

    expect(screen.getByRole('heading', { name: /Código de Acesso/i })).toBeInTheDocument()
    expect(screen.getByPlaceholderText(/DOMUS-XXXX/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Validar código/i })).toBeInTheDocument()
  })

  it('exibe card de aprovação com nome da matriz quando código for válido', async () => {
    vi.mocked(planoService.consultarCodigoConvite).mockResolvedValue({
      estado: 'VALIDO',
      matrizNome: 'Igreja Central Esperança',
      planoNome: 'Pro',
      limiteCongregacoes: 3,
      congregacoesAtuais: 1,
    })

    render(<ConviteCongregacaoPage />)

    const input = screen.getByPlaceholderText(/DOMUS-XXXX/i)
    fireEvent.change(input, { target: { value: 'DOMUS-K7M9P2' } })

    const btn = screen.getByRole('button', { name: /Validar código/i })
    fireEvent.click(btn)

    await waitFor(() => {
      expect(screen.getByText(/Código Válido!/i)).toBeInTheDocument()
      expect(screen.getByText(/Sua igreja fará parte da/i)).toBeInTheDocument()
      expect(screen.getAllByText(/Igreja Central Esperança/i)[0]).toBeInTheDocument()
      expect(screen.getByRole('link', { name: /Cadastrar minha igreja agora/i })).toBeInTheDocument()
    })
  })

  it('exibe mensagem de erro quando código for expirado ou inválido', async () => {
    vi.mocked(planoService.consultarCodigoConvite).mockResolvedValue({
      estado: 'EXPIRADO',
    })

    render(<ConviteCongregacaoPage />)

    const input = screen.getByPlaceholderText(/DOMUS-XXXX/i)
    fireEvent.change(input, { target: { value: 'DOMUS-INVALIDO' } })

    const btn = screen.getByRole('button', { name: /Validar código/i })
    fireEvent.click(btn)

    await waitFor(() => {
      expect(screen.getByText(/Código de convite inválido ou expirado/i)).toBeInTheDocument()
    })
  })

  it('valida automaticamente quando codigo vier no parametro de URL ?codigo=', async () => {
    mockSearchParams.set('codigo', 'DOMUS-AUTO12')
    vi.mocked(planoService.consultarCodigoConvite).mockResolvedValue({
      estado: 'VALIDO',
      matrizNome: 'Igreja Matriz Automatica',
      planoNome: 'Pro+',
      limiteCongregacoes: 5,
      congregacoesAtuais: 2,
    })

    render(<ConviteCongregacaoPage />)

    await waitFor(() => {
      expect(screen.getByText(/Código Válido!/i)).toBeInTheDocument()
      expect(screen.getAllByText(/Igreja Matriz Automatica/i)[0]).toBeInTheDocument()
    })
  })

  it('permite resetar o estado e digitar outro codigo ao clicar no botao correspondente', async () => {
    vi.mocked(planoService.consultarCodigoConvite).mockResolvedValue({
      estado: 'VALIDO',
      matrizNome: 'Igreja Central Esperança',
      planoNome: 'Pro',
      limiteCongregacoes: 3,
      congregacoesAtuais: 1,
    })

    render(<ConviteCongregacaoPage />)

    const input = screen.getByPlaceholderText(/DOMUS-XXXX/i)
    fireEvent.change(input, { target: { value: 'DOMUS-K7M9P2' } })
    fireEvent.click(screen.getByRole('button', { name: /Validar código/i }))

    await waitFor(() => {
      expect(screen.getByText(/Código Válido!/i)).toBeInTheDocument()
    })

    const btnTrocar = screen.getByRole('button', { name: /Digitar outro código/i })
    fireEvent.click(btnTrocar)

    expect(screen.getByPlaceholderText(/DOMUS-XXXX/i)).toBeInTheDocument()
    expect(screen.queryByText(/Código Válido!/i)).not.toBeInTheDocument()
  })
})
