'use client'

import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { FileText, User, Calendar, Repeat, Paperclip, X } from 'lucide-react'
import { useFecharAnimado } from '@/hooks/useFecharAnimado'
import { CampoData } from '@/components/common/CampoData/CampoData'
import { Button } from '@/components/common/button/Button'
import { BeneficiarioField } from '@/components/financeiro/comum/BeneficiarioField'
import { UploadAnexo } from '@/components/anexo/UploadAnexo'
import { Colapsavel } from '@/components/common/Transicao/Colapsavel'
import { useCategoriasSelect } from '@/hooks/financeiro/categoria/useCategoriaSelect'
import { notificar } from '@/components/common/Notificacao/notificar'
import { formatarValorDigitado } from '@/lib/formats/financeiro/movimentacaoFormat'
import type {
  ContaRequest,
  ContaResponse,
  RecorrenciaTipo,
  AnexoUploadResponse,
} from '@/types/contas-a-pagar'
import { contaSchema } from '@/lib/financeiro/contas-a-pagar/schemas'
import type { ContaFormValues } from '@/lib/financeiro/contas-a-pagar/schemas'
import { SelectMenu } from '@/components/common/SelectMenu/SelectMenu'
import styles from './ModalContaForm.module.css'

interface Props {
  aberto?: boolean
  conta?: ContaResponse | null
  onClose: () => void
  onSubmit: (req: ContaRequest) => Promise<void>
}

const RECORRENCIA_OPCOES: { value: RecorrenciaTipo; label: string }[] = [
  { value: 'SEM_RECORRENCIA', label: 'Não se repete' },
  { value: 'SEMANAL', label: 'Semanal' },
  { value: 'QUINZENAL', label: 'Quinzenal' },
  { value: 'MENSAL', label: 'Mensal' },
  { value: 'BIMESTRAL', label: 'Bimestral' },
  { value: 'TRIMESTRAL', label: 'Trimestral' },
  { value: 'SEMESTRAL', label: 'Semestral' },
  { value: 'ANUAL', label: 'Anual' },
]

function formatarValorParaInput(val: unknown): string {
  if (val === null || val === undefined || val === '') return ''
  if (typeof val === 'number') {
    return Number.isFinite(val) ? val.toFixed(2) : ''
  }
  return String(val)
}

export function ModalContaForm({ aberto, conta, onClose, onSubmit }: Props) {
  const { saindo: estaSaindo, fechar: aoSair } = useFecharAnimado(onClose, 220)
  const { data: categorias } = useCategoriasSelect()

  const [temRecorrencia, setTemRecorrencia] = useState(
    conta?.recorrencia?.tipo !== undefined && conta?.recorrencia?.tipo !== 'SEM_RECORRENCIA',
  )
  const [anexo, setAnexo] = useState<AnexoUploadResponse | null>(null)
  const [anexoId, setAnexoId] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<ContaFormValues>({
    resolver: zodResolver(contaSchema) as any,
    defaultValues: {
      descricao: conta?.descricao ?? '',
      valor: formatarValorParaInput(conta?.valor),
      vencimento: conta?.vencimento ?? '',
      competencia: conta?.competencia ? conta.competencia.slice(0, 7) : '',
      beneficiario: {
        pessoaId: conta?.beneficiario.pessoaId ?? null,
        texto: conta?.beneficiario.texto ?? '',
      },
      categoriaId: conta?.categoriaId ?? null,
      recorrencia: {
        tipo: conta?.recorrencia?.tipo ?? 'SEM_RECORRENCIA',
        parcelaAtual: conta?.recorrencia?.parcelaAtual ?? undefined,
        totalParcelas: conta?.recorrencia?.totalParcelas ?? undefined,
      },
      observacoes: conta?.observacoes ?? '',
      anexoId: conta?.anexoId ?? null,
    },
  })

  useEffect(() => {
    if (aberto) {
      reset({
        descricao: conta?.descricao ?? '',
        valor: formatarValorParaInput(conta?.valor),
        vencimento: conta?.vencimento ?? '',
        competencia: conta?.competencia ? conta.competencia.slice(0, 7) : '',
        beneficiario: {
          pessoaId: conta?.beneficiario.pessoaId ?? null,
          texto: conta?.beneficiario.texto ?? '',
        },
        categoriaId: conta?.categoriaId ?? null,
        recorrencia: {
          tipo: conta?.recorrencia?.tipo ?? 'SEM_RECORRENCIA',
          parcelaAtual: conta?.recorrencia?.parcelaAtual ?? undefined,
          totalParcelas: conta?.recorrencia?.totalParcelas ?? undefined,
        },
        observacoes: conta?.observacoes ?? '',
        anexoId: conta?.anexoId ?? null,
      })
      setAnexoId(conta?.anexoId ?? null)
      setTemRecorrencia(
        conta?.recorrencia?.tipo !== undefined && conta?.recorrencia?.tipo !== 'SEM_RECORRENCIA',
      )
    }
  }, [aberto, conta, reset])

  useEffect(() => {
    const anterior = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = anterior
    }
  }, [])

  async function aoSubmeter(dados: ContaFormValues) {
    let competenciaFormatada: string | undefined = undefined
    if (dados.competencia && dados.competencia.trim().length > 0) {
      competenciaFormatada =
        dados.competencia.length === 7 ? `${dados.competencia}-01` : dados.competencia
    }

    const req: ContaRequest = {
      descricao: dados.descricao || null,
      valor: dados.valor,
      vencimento: dados.vencimento,
      beneficiario: dados.beneficiario,
      categoriaId: dados.categoriaId || null,
      competencia: competenciaFormatada,
      documentoNumero: undefined,
      recorrencia: temRecorrencia
        ? {
            tipo: dados.recorrencia.tipo,
            parcelaAtual: dados.recorrencia.parcelaAtual,
            totalParcelas: dados.recorrencia.totalParcelas,
          }
        : null,
      observacoes: dados.observacoes || null,
      anexoId: anexoId ?? null,
    }
    try {
      await onSubmit(req)
      notificar.sucesso(conta ? 'Conta atualizada' : 'Conta cadastrada com sucesso')
    } catch {
      notificar.erro('Erro ao salvar', 'Tente novamente.')
    }
  }

  const valorWatch = watch('valor')

  if (aberto === false) return null

  return (
    <div
      className={`${styles.overlayer} ${estaSaindo ? styles.saindo : ''}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) aoSair()
      }}
      role="dialog"
      aria-modal="true"
      aria-label={conta ? 'Editar conta a pagar' : 'Nova conta a pagar'}
    >
      <div className={styles.modal}>
        {/* Header */}
        <div className={styles.header}>
          <div className={styles.headerTexto}>
            <h2 className={styles.titulo}>
              {conta ? 'Editar conta a pagar' : 'Nova conta a pagar'}
            </h2>
            <p className={styles.subtitulo}>
              {conta
                ? 'Atualize os dados e agendamentos desta despesa.'
                : 'Cadastre os compromissos e vencimentos financeiros da igreja.'}
            </p>
          </div>
          <button className={styles.btnFechar} onClick={aoSair} aria-label="Fechar">
            <X size={18} />
          </button>
        </div>

        {/* Formulário */}
        <form
          id="conta-form"
          className={styles.form}
          onSubmit={handleSubmit(aoSubmeter)}
          noValidate
        >
          {/* Seção 1: Identificação da Conta */}
          <div className={styles.secao}>
            <div className={styles.secaoHeader}>
              <FileText size={15} className={styles.secaoIcone} aria-hidden="true" />
              <span className={styles.secaoTitulo}>Identificação da conta</span>
            </div>

            <div className={styles.grid2}>
              <div className={`${styles.campo} ${styles.colFull}`}>
                <label className={styles.label} htmlFor="descricao">
                  Descrição da conta <span className={styles.opcional}>(Opcional)</span>
                </label>
                <input
                  id="descricao"
                  type="text"
                  className={`${styles.input} ${errors.descricao ? styles.inputErro : ''}`}
                  placeholder="Ex: Aluguel do templo, Energia elétrica, Compra de cabos de som..."
                  {...register('descricao')}
                />
                {errors.descricao && (
                  <span className={styles.erro}>{errors.descricao.message}</span>
                )}
              </div>

              <div className={`${styles.campo} ${styles.colFull}`}>
                <label className={styles.label} id="label-categoria">
                  Categoria financeira
                </label>
                <SelectMenu
                  value={watch('categoriaId') ?? ''}
                  onChange={(v) =>
                    setValue('categoriaId', v || null, { shouldValidate: true, shouldDirty: true })
                  }
                  options={categorias?.map((cat) => ({ value: cat.id, label: cat.nome })) ?? []}
                  placeholder="Selecione a categoria..."
                  ariaLabel="Categoria financeira"
                />
              </div>
            </div>
          </div>

          {/* Seção 2: Beneficiário */}
          <div className={styles.secaoCard}>
            <div className={styles.secaoHeader}>
              <User size={15} className={styles.secaoIcone} aria-hidden="true" />
              <span className={styles.secaoTitulo}>Quem vai receber? (Beneficiário)</span>
            </div>

            <BeneficiarioField
              value={watch('beneficiario')}
              onChange={(v) => setValue('beneficiario', v, { shouldValidate: true })}
              erroPessoa={errors.beneficiario?.pessoaId?.message}
              erroTexto={errors.beneficiario?.texto?.message}
              label=""
            />
          </div>

          {/* Seção 3: Valores & Prazos */}
          <div className={styles.secao}>
            <div className={styles.secaoHeader}>
              <Calendar size={15} className={styles.secaoIcone} aria-hidden="true" />
              <span className={styles.secaoTitulo}>Valores e Vencimento</span>
            </div>

            <div className={styles.grid3}>
              {/* Valor Previsto */}
              <div className={styles.campo}>
                <label className={styles.label} htmlFor="valor">
                  Valor Previsto <span className={styles.obrigatorio}>*</span>
                </label>
                <div className={styles.inputMoedaWrapper}>
                  <input
                    id="valor"
                    type="text"
                    inputMode="numeric"
                    className={`${styles.inputMoeda} ${errors.valor ? styles.inputErro : ''}`}
                    placeholder="R$ 0,00"
                    value={formatarValorDigitado(String(valorWatch ?? ''))}
                    onChange={(e) => {
                      const digitos = e.target.value.replace(/\D/g, '')
                      const centavos = parseInt(digitos || '0', 10)
                      const emReais = (centavos / 100).toFixed(2)
                      setValue('valor', digitos === '' ? '' : emReais, {
                        shouldValidate: true,
                        shouldDirty: true,
                      })
                    }}
                  />
                </div>
                {errors.valor && <span className={styles.erro}>{errors.valor.message}</span>}
              </div>

              {/* Data de Vencimento */}
              <div className={styles.campo}>
                <label className={styles.label} htmlFor="vencimento">
                  Data de Vencimento <span className={styles.obrigatorio}>*</span>
                </label>
                <CampoData
                  id="vencimento"
                  value={watch('vencimento')}
                  onChange={(v) => setValue('vencimento', v, { shouldValidate: true })}
                  erro={errors.vencimento?.message}
                />
              </div>

              {/* Mês de Referência (Competência) */}
              <div className={styles.campo}>
                <label
                  className={styles.label}
                  htmlFor="competencia"
                  title="Mês em que o fato/despesa ocorreu nos relatórios contábeis"
                >
                  Mês Ref. (Competência)
                </label>
                <input
                  id="competencia"
                  type="month"
                  className={`${styles.input} ${styles.inputMes}`}
                  aria-label="Mês de referência ou competência da despesa"
                  {...register('competencia')}
                />
                <span className={styles.dicaCampo}>
                  Se vazio, assume o mês de vencimento.
                </span>
              </div>
            </div>
          </div>

          {/* Seção 4: Repetição / Recorrência */}
          <div className={styles.secaoCard}>
            <div className={styles.toggleLinha}>
              <div className={styles.toggleInfo}>
                <div className={styles.toggleTituloWrapper}>
                  <Repeat size={16} className={styles.toggleIcone} aria-hidden="true" />
                  <span className={styles.toggleTitulo}>Esta conta se repete?</span>
                </div>
                <span className={styles.toggleDescricao}>
                  Ative para despesas mensais, fixas ou parceladas no carnê/cartão.
                </span>
              </div>

              <button
                type="button"
                className={`${styles.toggle} ${temRecorrencia ? styles.toggleOn : ''}`}
                onClick={() => setTemRecorrencia((v) => !v)}
                aria-pressed={temRecorrencia}
                aria-label="Ativar repetição de despesa"
              >
                <span className={styles.toggleThumb} />
              </button>
            </div>

            <Colapsavel aberto={temRecorrencia}>
              <div className={styles.recorrenciaConteudo}>
                <div className={styles.grid3}>
                  <div className={styles.campo}>
                    <label className={styles.label} id="label-recorrencia">
                      Frequência
                    </label>
                    <SelectMenu
                      value={watch('recorrencia.tipo') ?? 'MENSAL'}
                      onChange={(v) =>
                        setValue('recorrencia.tipo', (v || 'MENSAL') as RecorrenciaTipo, {
                          shouldValidate: true,
                          shouldDirty: true,
                        })
                      }
                      options={RECORRENCIA_OPCOES}
                      ariaLabel="Frequência"
                    />
                  </div>

                  <div className={styles.campo}>
                    <label className={styles.label} htmlFor="parcelaAtual">
                      Parcela atual
                    </label>
                    <input
                      id="parcelaAtual"
                      type="number"
                      min="1"
                      placeholder="1"
                      className={styles.input}
                      {...register('recorrencia.parcelaAtual')}
                    />
                  </div>

                  <div className={styles.campo}>
                    <label className={styles.label} htmlFor="totalParcelas">
                      Total de parcelas
                    </label>
                    <input
                      id="totalParcelas"
                      type="number"
                      min="1"
                      className={styles.input}
                      placeholder="Vazio = contínua"
                      {...register('recorrencia.totalParcelas')}
                    />
                  </div>
                </div>
              </div>
            </Colapsavel>
          </div>

          {/* Seção 5: Documentos & Observações */}
          <div className={styles.secao}>
            <div className={styles.secaoHeader}>
              <Paperclip size={15} className={styles.secaoIcone} aria-hidden="true" />
              <span className={styles.secaoTitulo}>Comprovante & Observações</span>
            </div>

            <div className={styles.grid2}>
              <div className={styles.colFull}>
                <UploadAnexo
                  valor={anexoId}
                  anexo={anexo}
                  onChange={(id) => setAnexoId(id)}
                  onAnexoChange={(a) => setAnexo(a)}
                />
              </div>

              <div className={`${styles.campo} ${styles.colFull}`}>
                <label className={styles.label} htmlFor="observacoes">
                  Observações internas
                </label>
                <textarea
                  id="observacoes"
                  className={styles.textarea}
                  placeholder="Informações adicionais para a tesouraria (código do boleto, autorizações...)"
                  rows={2}
                  {...register('observacoes')}
                />
              </div>
            </div>
          </div>
        </form>

        {/* Rodapé */}
        <div className={styles.footer}>
          <Button variant="ghost" onClick={aoSair}>
            Cancelar
          </Button>
          <Button type="submit" form="conta-form" variant="primary">
            {conta ? 'Salvar alterações' : 'Cadastrar conta'}
          </Button>
        </div>
      </div>
    </div>
  )
}
