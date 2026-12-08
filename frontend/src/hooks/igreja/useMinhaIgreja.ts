import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { Endpoints } from '@/lib/endpoints'
import { notificar } from '@/components/common/Notificacao/notificar'
import { useAuthStore } from '@/store/authStore'
import { authService } from '@/services/auth.service'
import type { AtualizarIgrejaRequest, IgrejaDetalhe } from '@/types/igreja/igreja.type'

const CHAVE = ['igreja', 'minha']

export function useAtualizarConsultaFinanceira() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (habilitada: boolean) => {
      await api.put(Endpoints.igreja.CONSULTA_FINANCEIRA, { habilitada })
    },
    onSuccess: (_, habilitada) => {
      queryClient.setQueryData<IgrejaDetalhe>(CHAVE, (atual) =>
        atual ? { ...atual, consultaFinanceiraParaTodos: habilitada } : atual,
      )
      void authService.me({ semRedirect: true }).then((sessao) => {
        const atual = useAuthStore.getState()
        if (atual.id === sessao.id && atual.igrejaId === sessao.igrejaId) {
          atual.atualizarUsuarioLogado({ capacidadesExtras: sessao.capacidadesExtras ?? [] })
        }
      }).catch(() => undefined)
      notificar.sucesso(habilitada ? 'Consulta financeira liberada' : 'Consulta financeira coletiva desativada')
    },
    onError: () => notificar.erro('Não foi possível alterar a consulta financeira', 'Tente novamente em instantes.'),
  })
}

export function useMinhaIgreja(enabled = true) {
  return useQuery({
    queryKey: CHAVE,
    queryFn: async (): Promise<IgrejaDetalhe> => {
      const { data } = await api.get(Endpoints.igreja.MINHA)
      return data
    },
    enabled,
  })
}

/**
 * Salva só a logo — dispara assim que o UploadFoto confirma o recorte (ou remove a
 * foto), sem esperar o resto do formulário de Dados da Igreja ser salvo.
 */
export function useAtualizarLogoIgreja() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (fotoId: string | null): Promise<void> => {
      await api.patch(Endpoints.igreja.LOGO, { fotoId })
    },
    onSuccess: (_, fotoId) => {
      queryClient.setQueryData<IgrejaDetalhe | undefined>(CHAVE, (atual) =>
        atual ? { ...atual, logoFotoId: fotoId } : atual,
      )
      useAuthStore.getState().atualizarUsuarioLogado({ igrejaLogoId: fotoId })
    },
    onError: (erro: unknown) => {
      const mensagem =
        (erro as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        'Tente novamente em alguns instantes.'
      notificar.erro('Não foi possível salvar a foto', mensagem)
    },
  })
}

export function useAtualizarIgreja() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (body: AtualizarIgrejaRequest): Promise<IgrejaDetalhe> => {
      const { data } = await api.put(Endpoints.igreja.MINHA, body)
      return data
    },
    onSuccess: (igreja) => {
      // A resposta já traz o estado novo (inclusive a auditoria) — evita um GET extra.
      queryClient.setQueryData(CHAVE, igreja)
      useAuthStore.getState().atualizarUsuarioLogado({
        igrejaSigla: igreja.sigla || null,
        igrejaLogoId: igreja.logoFotoId || null,
      })
      notificar.sucesso('Configurações salvas', 'As informações da instituição foram atualizadas.')
    },
    onError: (erro: unknown) => {
      const mensagem =
        (erro as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        'Tente novamente em alguns instantes.'
      notificar.erro('Não foi possível salvar', mensagem)
    },
  })
}
