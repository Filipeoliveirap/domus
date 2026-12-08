'use client'

import { useEffect, useState } from 'react'
import {
  X,
  Pencil,
  Trash2,
  Banknote,
  CheckCircle,
  Clock,
  Calendar,
  Tag,
  User,
  Paperclip,
  Copy,
  Check,
  RefreshCw,
  FileText,
  AlertCircle,
  ExternalLink,
} from 'lucide-react'
import { clsx } from 'clsx'
import { useFecharAnimado } from '@/hooks/useFecharAnimado'
import { useConta } from '@/hooks/financeiro/contas-a-pagar/useContasAPagar'
import { formatarMoeda } from '@/lib/formats/financeiro/movimentacaoFormat'
import { formatarData } from '@/lib/formats/pessoaFormat'
import { Button } from '@/components/common/button/Button'
import type { ContaResponse, StatusConta } from '@/types/contas-a-pagar'
import type { AcoesGerenciamentoConta } from './ContasAPagarItem'
import styles from './ModalDetalheConta.module.css'

interface Props {
  contaId: string
  contaInicial?: ContaResponse | null
  onClose: () => void
  acoes?: AcoesGerenciamentoConta
}

const STATUS_CONFIG: Record<StatusConta, { rotulo: string; classe: string; Icone: typeof Clock }> = {
  EM_ABERTO: { rotulo: 'Em aberto', classe: styles.status_em_aberto, Icone: Clock },
  PAGA:      { rotulo: 'Paga',      classe: styles.status_paga,      Icone: CheckCircle },
  PARCIAL:   { rotulo: 'Parcial',   classe: styles.status_parcial,   Icone: RefreshCw },
}

export function ModalDetalheConta({
  contaId,
  contaInicial,
  onClose,
  acoes,
}: Props) {
  const { saindo, fechar } = useFecharAnimado(onClose, 260)
  const { data: contaAtualizada } = useConta(contaId)
  const conta = contaAtualizada ?? contaInicial

  const [copiado, setCopiado] = useState(false)

  // Trava scroll da tela enquanto o modal/drawer estiver aberto
  useEffect(() => {
    const anterior = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = anterior
    }
  }, [])

  // Tecla Escape para fechar
  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') fechar()
    }
    document.addEventListener('keydown', aoTeclar)
    return () => document.removeEventListener('keydown', aoTeclar)
  }, [fechar])

  if (!conta) return null

  const statusKey = conta.status as StatusConta
  const statusConfig = STATUS_CONFIG[statusKey] ?? STATUS_CONFIG.EM_ABERTO
  const StatusIcon = statusConfig.Icone

  const valorTotal = parseFloat(conta.valor) || 0
  const valorPago = parseFloat(conta.valorPago) || 0
  const valorRestante = Math.max(0, valorTotal - valorPago)
  const percentualPago = valorTotal > 0 ? Math.min(100, Math.round((valorPago / valorTotal) * 100)) : 0

  const ehVencido = conta.diasParaVencimento !== null && conta.diasParaVencimento < 0 && conta.status !== 'PAGA'
  const ehHoje = conta.diasParaVencimento === 0 && conta.status !== 'PAGA'

  function copiarLinhaDigitavel(texto: string) {
    navigator.clipboard.writeText(texto)
    setCopiado(true)
    setTimeout(() => setCopiado(false), 2200)
  }

  return (
    <div
      className={clsx(styles.overlay, saindo && styles.saindo)}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) fechar()
      }}
      role="dialog"
      aria-modal="true"
      aria-label={`Detalhes da conta: ${conta.descricao || 'Sem descrição'}`}
    >
      <aside
        className={styles.drawer}
        onMouseDown={(e) => e.stopPropagation()}
      >
        {/* Botão de edição rápida no cabeçalho */}
        {acoes && (
          <button
            type="button"
            className={styles.btnEditarHeader}
            onClick={() => { fechar(); acoes.editar(conta) }}
            aria-label="Editar conta"
            title="Editar conta"
          >
            <Pencil size={17} />
          </button>
        )}

        {/* Botão de fechar */}
        <button
          type="button"
          className={styles.btnClose}
          onClick={fechar}
          aria-label="Fechar detalhes"
        >
          <X size={20} />
        </button>

        <div className={styles.conteudo}>
          {/* Topo - Badges, Valor e Título */}
          <div className={styles.topo}>
            <div className={styles.topoBadges}>
              <span className={clsx(styles.seloStatus, statusConfig.classe)}>
                <StatusIcon size={13} />
                {statusConfig.rotulo}
              </span>

              {conta.recorrencia && (
                <span className={styles.badgeRecorrente}>
                  <RefreshCw size={12} />
                  {conta.recorrencia.tipo}
                  {conta.recorrencia.parcelaAtual && conta.recorrencia.totalParcelas && (
                    ` (${conta.recorrencia.parcelaAtual}/${conta.recorrencia.totalParcelas})`
                  )}
                </span>
              )}
            </div>

            <h2 className={styles.valorDestaque}>{formatarMoeda(conta.valor)}</h2>
            <p className={styles.descricaoTitulo}>{conta.descricao || 'Conta sem descrição'}</p>
          </div>

          {/* Banner de Pagamento Parcial */}
          {conta.status === 'PARCIAL' && (
            <div className={styles.bannerParcial}>
              <div className={styles.bannerParcialValores}>
                <span>
                  <strong>{formatarMoeda(conta.valorPago)}</strong> pago ({percentualPago}%)
                </span>
                <span>
                  Restante: <strong>{formatarMoeda(valorRestante)}</strong>
                </span>
              </div>
              <div className={styles.barraProgressoBg}>
                <div
                  className={styles.barraProgressoFill}
                  style={{ width: `${percentualPago}%` }}
                />
              </div>
            </div>
          )}

          {/* Seção: Informações Principais */}
          <div className={styles.secaoCard}>
            <span className={styles.secaoTitulo}>
              <FileText size={13} />
              Dados do lançamento
            </span>

            <div className={styles.gradeInfos}>
              {/* Beneficiário */}
              <div className={styles.infoLinha}>
                <div className={styles.infoIcone}>
                  <User size={16} />
                </div>
                <div className={styles.infoConteudo}>
                  <span className={styles.infoRotulo}>Beneficiário (Quem recebe)</span>
                  <span className={styles.infoValor}>
                    {conta.beneficiario.pessoaRemovida
                      ? 'Pessoa removida do sistema'
                      : conta.beneficiario.pessoaNome ?? conta.beneficiario.texto ?? 'Não informado'}
                  </span>
                </div>
              </div>

              {/* Vencimento */}
              <div className={styles.infoLinha}>
                <div className={styles.infoIcone}>
                  <Calendar size={16} />
                </div>
                <div className={styles.infoConteudo}>
                  <span className={styles.infoRotulo}>Data de vencimento</span>
                  <div className={styles.infoValor}>
                    <span>{formatarData(conta.vencimento)}</span>
                    {ehVencido && (
                      <span className={styles.badgeVencido}>
                        <AlertCircle size={11} style={{ marginRight: 3 }} />
                        {Math.abs(conta.diasParaVencimento!)} dias em atraso
                      </span>
                    )}
                    {ehHoje && (
                      <span className={styles.badgeVenceHoje}>
                        Vence hoje
                      </span>
                    )}
                    {conta.diasParaVencimento !== null && conta.diasParaVencimento > 0 && conta.status !== 'PAGA' && (
                      <span className={styles.badgeNoPrazo}>
                        Em {conta.diasParaVencimento} dias
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Mês de Referência (Competência) */}
              {conta.competencia && (
                <div className={styles.infoLinha}>
                  <div className={styles.infoIcone}>
                    <Clock size={16} />
                  </div>
                  <div className={styles.infoConteudo}>
                    <span className={styles.infoRotulo}>Mês de referência (Competência)</span>
                    <span className={styles.infoValor}>
                      {conta.competencia.slice(0, 7)}
                    </span>
                  </div>
                </div>
              )}

              {/* Categoria Financeira */}
              <div className={styles.infoLinha}>
                <div className={styles.infoIcone}>
                  <Tag size={16} />
                </div>
                <div className={styles.infoConteudo}>
                  <span className={styles.infoRotulo}>Categoria financeira</span>
                  <span className={styles.infoValor}>
                    {conta.categoriaCor && (
                      <span
                        className={styles.categoriaCor}
                        style={{ background: conta.categoriaCor }}
                        aria-hidden="true"
                      />
                    )}
                    {conta.categoriaNome || 'Sem categoria'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Seção: Código de Barras / Linha Digitável */}
          {conta.linhaDigitavel && (
            <div className={styles.blocoLinhaDigitavel}>
              <span className={styles.secaoTitulo}>Linha digitável / Código de barras</span>
              <code className={styles.linhaDigitavelValor}>{conta.linhaDigitavel}</code>
              <button
                type="button"
                className={clsx(styles.btnCopiar, copiado && styles.btnCopiarSucesso)}
                onClick={() => copiarLinhaDigitavel(conta.linhaDigitavel!)}
              >
                {copiado ? (
                  <>
                    <Check size={14} />
                    Código copiado!
                  </>
                ) : (
                  <>
                    <Copy size={14} />
                    Copiar código de barras
                  </>
                )}
              </button>
            </div>
          )}

          {/* Seção: Comprovante / Anexo */}
          {conta.anexoId && (
            <div className={styles.secaoCard}>
              <span className={styles.secaoTitulo}>
                <Paperclip size={13} />
                Documento anexado
              </span>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>
                  Boleto ou comprovante fiscal disponível
                </span>
                <a
                  href={`/api/anexos/${conta.anexoId}`}
                  target="_blank"
                  rel="noreferrer"
                  className={styles.btnCopiar}
                >
                  <ExternalLink size={13} />
                  Visualizar anexo
                </a>
              </div>
            </div>
          )}

          {/* Seção: Observações */}
          {conta.observacoes && (
            <div className={styles.blocoObservacoes}>
              <span className={styles.secaoTitulo}>Observações da tesouraria</span>
              <p className={styles.observacoesTexto}>{conta.observacoes}</p>
            </div>
          )}

          {/* Seção: Histórico de Pagamentos */}
          {conta.pagamentos && conta.pagamentos.length > 0 && (
            <div className={styles.blocoPagamentos}>
              <span className={styles.secaoTitulo}>Histórico de pagamentos ({conta.pagamentos.length})</span>
              {conta.pagamentos.map((p) => (
                <div key={p.id} className={styles.pagamentoItem}>
                  <div>
                    <span className={styles.pagamentoItemValor}>{formatarMoeda(p.valorPago)}</span>
                    <span style={{ margin: '0 6px', color: 'var(--color-text-muted)' }}>·</span>
                    <span style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>{p.forma ?? 'PIX'}</span>
                    {p.estornadoPorTexto && (
                      <span className={styles.badgeEstornado} style={{ marginLeft: 8 }}>
                        Estornado
                      </span>
                    )}
                  </div>
                  <span className={styles.pagamentoItemData}>{formatarData(p.data)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Rodapé com Ações */}
        {acoes && (
          <footer className={styles.rodape}>
            <div className={styles.acoesPrimarias}>
              {conta.podeReceberPagamento && (
                <Button
                  variant="primary"
                  size="md"
                  onClick={() => { fechar(); acoes.pagar(conta) }}
                  style={{ flex: 1 }}
                >
                  <Banknote size={16} />
                  Registrar pagamento
                </Button>
              )}

              {conta.status === 'PARCIAL' && (
                <Button
                  variant="secondary"
                  size="md"
                  onClick={() => { fechar(); acoes.baixarRestante(conta) }}
                >
                  <CheckCircle size={16} />
                  Baixar restante
                </Button>
              )}
            </div>

            <div className={styles.acoesSecundarias}>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => { fechar(); acoes.editar(conta) }}
                style={{ flex: 1 }}
              >
                <Pencil size={14} />
                Editar conta
              </Button>

              <Button
                variant="danger"
                size="sm"
                onClick={() => { fechar(); acoes.excluir(conta) }}
                style={{ flex: 1 }}
              >
                <Trash2 size={14} />
                Excluir
              </Button>
            </div>
          </footer>
        )}
      </aside>
    </div>
  )
}

// Export alternativo para ergonomia
export const DrawerDetalheConta = ModalDetalheConta
