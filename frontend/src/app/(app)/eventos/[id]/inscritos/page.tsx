'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useParams, useRouter } from 'next/navigation'
import { ChevronRight, Users, Ticket, Armchair, UserPlus, ArrowLeft, CheckCircle2, Check, ListChecks, X, Archive, XCircle } from 'lucide-react'
import { useDebounce } from '@/hooks/useDebounce'
import { useAuthStore } from '@/store/authStore'
import { AcessoRestrito } from '@/components/common/AcessoRestrito/AcessoRestrito'
import { useEvento } from '@/hooks/evento/useEvento'
import { useListaInscritos } from '@/hooks/inscricao/useListaInscritos'
import { useCancelarInscricao } from '@/hooks/inscricao/useCancelarInscricao'
import { useMarcarTodosPresentes } from '@/hooks/inscricao/useMarcarTodosPresentes'
import { useDesmarcarTodosPresentes } from '@/hooks/inscricao/useDesmarcarTodosPresentes'
import { useMarcarPresencaInscricao } from '@/hooks/inscricao/useMarcarPresencaInscricao'
import { useMarcarPresencaSelecionados, type ItemSelecionado } from '@/hooks/inscricao/useMarcarPresencaSelecionados'
import { useRelatorioEvento } from '@/hooks/evento/useRelatorioEvento'
import { ModalInscreverAlguem } from '@/components/module/eventos/ModalInscreverAlguem'
import { CardsRelatorioEvento } from '@/components/module/eventos/CardsRelatorioEvento'
import FeatureGuard from '@/components/auth/FeatureGuard'
import { ConfirmarCancelamentoInscricao } from '@/components/module/eventos/ConfirmarCancelamentoInscricao'
import { PendenciaCamposBadge } from '@/components/module/eventos/PendenciaCamposBadge'
import { PagamentoPendenteBadge } from '@/components/module/eventos/PagamentoPendenteBadge'
import { EstornoPendenteBadge } from '@/components/module/eventos/EstornoPendenteBadge'
import { useCamposPersonalizados } from '@/hooks/evento/useCamposPersonalizados'
import { ModalConfirmacao } from '@/components/common/ModalConfirmacao/ModalConfirmacao'
import { ModalDetalheInscrito } from '@/components/module/eventos/ModalDetalheInscrito'
import { VisualizadorFoto } from '@/components/common/VisualizadorFoto/VisualizadorFoto'
import { EstadoErro } from '@/components/common/EstadoErro/EstadoErro'
import { EstadoVazio } from '@/components/common/EstadoVazio/EstadoVazio'
import { SkeletonInscritos } from './SkeletonInscritos'
import { podeCancelarInscricao } from '@/lib/formats/eventoFormat'
import { podeVerListaCompletaDeInscritos } from '@/lib/permissoes'
import { iniciais } from '@/lib/formats/pessoaFormat'
import { formatarData } from '@/lib/formats/pessoaFormat'
import { urlFoto } from '@/lib/urlFoto'
import type { InscritoResponse } from '@/types/inscricao.type'
import styles from './inscritos.module.css'

export default function InscritosPage() {
  const params = useParams()
  const eventoId = params.id as string
  const router = useRouter()

  const hidratado = useAuthStore((s) => s.hidratado)
  const role = useAuthStore((s) => s.role)
  const autorizado = podeVerListaCompletaDeInscritos(role)

  const { data: evento } = useEvento(eventoId)
  const { data: camposPersonalizados } = useCamposPersonalizados(eventoId)
  const camposObrigatorios = (camposPersonalizados ?? []).filter((c) => c.obrigatorio)

  const [busca, setBusca] = useState('')
  const buscaDebounced = useDebounce(busca)
  const [pagina, setPagina] = useState(0)

  const { data: lista, isPending, isError, refetch } = useListaInscritos(
    eventoId, autorizado, buscaDebounced, pagina,
  )

  const [modalInscreverAberto, setModalInscreverAberto] = useState(false)
  const [inscritoCancelando, setInscritoCancelando] = useState<InscritoResponse | null>(null)
  // Linha que colapsa antes de o refetch tirá-la da lista — o sumiço fica gradual.
  const [saindoId, setSaindoId] = useState<string | null>(null)
  const [fotoVisualizando, setFotoVisualizando] = useState<{ id: string; nome: string } | null>(null)

  // Sem toast: quando o gestor remove alguém, a linha colapsa na cara dele.
  const cancelarInscricao = useCancelarInscricao(true)
  const marcarTodos = useMarcarTodosPresentes(eventoId)
  const desmarcarTodos = useDesmarcarTodosPresentes(eventoId)
  const marcarPresencaInscricao = useMarcarPresencaInscricao(eventoId)
  const marcarPresencaSelecionados = useMarcarPresencaSelecionados(eventoId)
  const [confirmarMarcarTodos, setConfirmarMarcarTodos] = useState(false)
  const [confirmarDesmarcarTodos, setConfirmarDesmarcarTodos] = useState(false)

  // Detalhe de um inscrito (pessoa com cadastro ou convidado, mesma UI pros dois) — só o
  // que é relevante pro evento, sem dado de perfil da pessoa.
  const [inscritoDetalhe, setInscritoDetalhe] = useState<InscritoResponse | null>(null)

  // Modo seleção: checkboxes para marcar subconjunto.
  const [modoSelecao, setModoSelecao] = useState(false)
  const [selecionados, setSelecionados] = useState<Set<string>>(new Set())

  function chaveSelecao(item: ItemSelecionado) {
    return item.id
  }

  function alternarSelecao(item: ItemSelecionado) {
    const chave = chaveSelecao(item)
    setSelecionados((atual) => {
      const proximo = new Set(atual)
      if (proximo.has(chave)) proximo.delete(chave)
      else proximo.add(chave)
      return proximo
    })
  }

  function aoTeclarLinha(e: React.KeyboardEvent, acao: () => void) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      acao()
    }
  }

  function sairDoModoSelecao() {
    setModoSelecao(false)
    setSelecionados(new Set())
  }

  function aoMarcarSelecionados() {
    const itens: ItemSelecionado[] = Array.from(selecionados).map((id) => ({ id }))
    marcarPresencaSelecionados.mutate(itens, { onSuccess: sairDoModoSelecao })
  }

  function aoDigitarBusca(valor: string) {
    setBusca(valor)
    setPagina(0)
    setSelecionados(new Set())
  }

  function irParaPagina(proxima: number) {
    setPagina(proxima)
    setSelecionados(new Set())
  }

  // Presença só faz sentido em evento que já começou — backend recusa com 409
  const mostraPresenca = autorizado && !!evento?.controlaPresenca && evento!.situacao !== 'AGENDADO'

  // Relatório busca sempre que há inscrições; cards de comparecimento são condicionados em CardsRelatorioEvento
  const { data: relatorio } = useRelatorioEvento(eventoId, autorizado && !!evento?.requerInscricao)

  // "Marcar todos vieram" vira "Desmarcar todos" quando não sobra ninguém pra marcar — permite
  // desfazer um "marcar todos" clicado sem querer, ou reiniciar a contagem do zero.
  const todosPresentes = !!relatorio?.compareceram
    && relatorio.inscritos.pessoas > 0
    && relatorio.compareceram.pessoas === relatorio.inscritos.pessoas
    && relatorio.compareceram.convidados === relatorio.inscritos.convidados

  // Fora de AGENDADO o backend recusa cancelar, mesmo para ADMIN/LÍDER
  const podeCancelar = evento ? podeCancelarInscricao(evento.situacao) : true
  // ENCERRADO mostra "Participou"; EM_ANDAMENTO mostra "Em andamento"
  const textoBloqueado = evento?.situacao === 'ENCERRADO' ? 'Participou' : 'Em andamento'

  const igrejasDistintas = new Set(
    (lista?.inscritos.content ?? []).map((i) => i.igrejaDaPessoa.id),
  )
  const mostrarIgreja = !evento?.restritoPropriaIgreja || igrejasDistintas.size > 1

  if (!hidratado) {
    return <div className={styles.pagina} />
  }

  if (!autorizado) {
    return <AcessoRestrito />
  }

  function aoConfirmarCancelamento() {
    if (!inscritoCancelando) return
    const id = inscritoCancelando.id
    setInscritoCancelando(null)
    setSaindoId(id)
    // deixa a linha colapsar antes de disparar o cancelamento; NÃO limpa `saindoId` no
    // sucesso (o refetch mantém a lista antiga por um instante — a linha "piscava de volta"
    // antes de sumir). Só limpa se der erro.
    window.setTimeout(() => {
      cancelarInscricao.mutate(id, { onError: () => setSaindoId(null) })
    }, 360)
  }

  // A linha só fica colapsada enquanto ainda está na lista; quando o refetch a remove, ela
  // some de vez sem passar pelo estado "de volta".
  const colapsandoId =
    saindoId && lista?.inscritos.content.some((i) => i.id === saindoId) ? saindoId : null

  return (
    <div className={styles.pagina}>
      <nav className={styles.breadcrumb} aria-label="breadcrumb">
        <Link href="/inicio" className={styles.breadcrumbLink}>Início</Link>
        <ChevronRight size={16} className={styles.breadcrumbSep} />
        <Link href="/eventos" className={styles.breadcrumbLink}>Eventos</Link>
        <ChevronRight size={16} className={styles.breadcrumbSep} />
        <span className={styles.breadcrumbAtual}>Inscritos</span>
      </nav>

      {evento?.arquivado && (
        <Link href="/eventos/arquivados" className={styles.avisoArquivado}>
          <Archive size={16} />
          <span>Este evento está arquivado. Toque para restaurá-lo na lista de arquivados.</span>
        </Link>
      )}

      <header className={styles.cabecalho}>
        <div className={styles.cabecalhoTextos}>
          <button
            type="button"
            className={styles.voltar}
            onClick={() => router.back()}
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Voltar
          </button>
          {evento && <span className={styles.eventoTitulo}>{evento.titulo}</span>}
          <h1 className={styles.titulo}>Lista de Inscritos</h1>
        </div>
        <button
          type="button"
          className={styles.botaoPrimario}
          onClick={() => setModalInscreverAberto(true)}
        >
          <UserPlus size={18} />
          Nova Inscrição
        </button>
      </header>

      {isPending ? (
        <SkeletonInscritos />
      ) : isError || !lista ? (
        <div className={styles.painel}>
          <EstadoErro
            titulo="Não foi possível carregar os inscritos"
            mensagem="Verifique sua conexão e tente novamente."
            aoTentarNovamente={() => refetch()}
          />
        </div>
      ) : (
        <>
          <div className={styles.stats}>
            <div className={styles.statCard}>
              <span className={styles.statIcone}><Users size={18} /></span>
              <div>
                <p className={styles.statValor}>{lista.totalPessoas}</p>
                <p className={styles.statLabel}>Total de pessoas</p>
              </div>
            </div>
            <div className={styles.statCard}>
              <span className={styles.statIcone}><Ticket size={18} /></span>
              <div>
                <p className={styles.statValor}>{lista.vagas ?? 'Sem limite'}</p>
                <p className={styles.statLabel}>Vagas</p>
              </div>
            </div>
            {lista.vagas != null && (
              <div className={styles.statCard}>
                <span className={styles.statIcone}><Armchair size={18} /></span>
                <div>
                  <p className={styles.statValor}>{lista.vagasRestantes}</p>
                  <p className={styles.statLabel}>Vagas restantes</p>
                </div>
              </div>
            )}
          </div>

          {lista.totalPessoas > 0 && (
            <div className={styles.buscaLinha}>
              <input
                type="text"
                className={styles.inputBusca}
                placeholder="Buscar por nome…"
                value={busca}
                onChange={(e) => aoDigitarBusca(e.target.value)}
                aria-label="Buscar inscrito por nome"
              />
              {mostraPresenca && (
                <button
                  type="button"
                  className={styles.botaoSelecionar}
                  onClick={() => (modoSelecao ? sairDoModoSelecao() : setModoSelecao(true))}
                >
                  {modoSelecao ? <X size={16} aria-hidden="true" /> : <ListChecks size={16} aria-hidden="true" />}
                  {modoSelecao ? 'Cancelar seleção' : 'Selecionar'}
                </button>
              )}
              {mostraPresenca && lista.totalPessoas > 0 && (
                <button
                  type="button"
                  className={styles.botaoMarcarTodos}
                  onClick={() => (todosPresentes ? setConfirmarDesmarcarTodos(true) : setConfirmarMarcarTodos(true))}
                  disabled={marcarTodos.isPending || desmarcarTodos.isPending}
                >
                  {todosPresentes
                    ? <><XCircle size={16} aria-hidden="true" /> Desmarcar todos</>
                    : <><CheckCircle2 size={16} aria-hidden="true" /> Marcar todos vieram</>}
                </button>
              )}
            </div>
          )}

          <div className={styles.painel}>
            {lista.inscritos.content.length === 0 ? (
              <EstadoVazio
                icone={Users}
                titulo={busca ? 'Nenhum inscrito encontrado' : 'Ninguém se inscreveu ainda'}
                mensagem={busca ? `Nenhum nome bate com "${busca}".` : undefined}
                acaoPrimaria={busca ? undefined : { label: 'Nova Inscrição', onClick: () => setModalInscreverAberto(true) }}
              />
            ) : (
              <>
                <div className={`${styles.tabelaHeader} ${mostraPresenca ? styles.tabelaHeaderComPresenca : ''}`}>
                  <span className={styles.colParticipante}>PARTICIPANTE</span>
                  <span className={styles.colData}>DATA</span>
                  <span className={styles.colInscritoPor}>INSCRITO POR</span>
                  {mostraPresenca && <span className={styles.colPresenca}>PRESENÇA</span>}
                  <span className={styles.colAcoes}>AÇÕES</span>
                </div>

                <div className={styles.linhas}>
                  {lista.inscritos.content.map((inscrito) => {
                    const ehConvidadoSemCadastro = !inscrito.pessoaId && !inscrito.pessoaRemovida
                    const clicavel = modoSelecao || !!inscrito.pessoaId || ehConvidadoSemCadastro
                    const aoClicarLinha = () => {
                      if (modoSelecao) alternarSelecao({ id: inscrito.id })
                      else setInscritoDetalhe(inscrito)
                    }
                    return (
                    <div key={inscrito.id} className={`${styles.grupo} ${colapsandoId === inscrito.id ? styles.grupoSaindo : ''}`}>
                      <div
                        className={`${styles.linha} ${mostraPresenca ? styles.linhaComPresenca : ''} ${clicavel ? styles.linhaClicavel : ''}`}
                        onClick={clicavel ? aoClicarLinha : undefined}
                        onKeyDown={clicavel ? (e) => aoTeclarLinha(e, aoClicarLinha) : undefined}
                        role={clicavel ? 'button' : undefined}
                        tabIndex={clicavel ? 0 : undefined}
                      >
                        <div className={styles.colParticipante}>
                          {urlFoto(inscrito.fotoId, 'THUMB') ? (
                            <button
                              type="button"
                              className={styles.avatar}
                              onClick={(e) => {
                                e.stopPropagation()
                                setFotoVisualizando({ id: inscrito.fotoId!, nome: inscrito.nome })
                              }}
                              aria-label={`Ver foto de ${inscrito.nome}`}
                            >
                              <Image src={urlFoto(inscrito.fotoId, 'THUMB')!} alt="" width={36} height={36} unoptimized className={styles.avatarFoto} />
                            </button>
                          ) : (
                            <span className={styles.avatar}>{iniciais(inscrito.nome)}</span>
                          )}
                          <span className={styles.colParticipanteTextos}>
                            <span className={styles.nome}>{inscrito.nome}</span>
                            {inscrito.convidadoPorNome && (
                              <span className={styles.subtitulo}>Convidado por {inscrito.convidadoPorNome}</span>
                            )}
                          </span>
                          {!inscrito.pessoaId && !inscrito.pessoaRemovida && (
                            <span className={styles.pillConvidado}>Convidado</span>
                          )}
                          {mostrarIgreja && (
                            <span className={styles.pillIgreja}>
                              {inscrito.igrejaDaPessoa.sigla ?? inscrito.igrejaDaPessoa.nome}
                            </span>
                          )}
                          {camposObrigatorios.length > 0 && (
                            <PendenciaCamposBadge nome={inscrito.nome} inscricaoId={inscrito.id} camposObrigatorios={camposObrigatorios} />
                          )}
                          {(inscrito.status === 'AGUARDANDO_PAGAMENTO' || inscrito.pagamentoParcial) && (
                            <PagamentoPendenteBadge
                              nome={inscrito.nome}
                              eventoId={eventoId}
                              inscricaoId={inscrito.id}
                              pagamentoParcial={inscrito.pagamentoParcial}
                            />
                          )}
                          {inscrito.cobrancaEstornoPendenteId && (
                            <EstornoPendenteBadge
                              nome={inscrito.nome}
                              eventoId={eventoId}
                              cobrancaId={inscrito.cobrancaEstornoPendenteId}
                            />
                          )}
                        </div>
                        <div className={styles.colData}>{formatarData(inscrito.inscritoEm)}</div>
                        <div className={styles.colInscritoPor}>
                          {inscrito.inscritoPorUsuarioId === null ? (
                            <span className={styles.textoMuted}>Ele mesmo</span>
                          ) : inscrito.inscritoPorNome ? (
                            <span className={styles.inscritoPor}>
                              <span className={styles.avatarInscritoPor}>
                                {urlFoto(inscrito.inscritoPorFotoId, 'THUMB') ? (
                                  <Image src={urlFoto(inscrito.inscritoPorFotoId, 'THUMB')!} alt="" width={20} height={20} unoptimized className={styles.avatarFoto} />
                                ) : (
                                  iniciais(inscrito.inscritoPorNome)
                                )}
                              </span>
                              <span>{inscrito.inscritoPorNome}</span>
                            </span>
                          ) : (
                            <span className={styles.textoMuted}>Cadastro removido</span>
                          )}
                        </div>
                        {mostraPresenca && (
                          <div className={styles.colPresenca}>
                            {modoSelecao ? (
                              <input
                                type="checkbox"
                                className={styles.checkboxSelecao}
                                checked={selecionados.has(chaveSelecao({ id: inscrito.id }))}
                                aria-label={`Selecionar ${inscrito.nome}`}
                                onChange={() => alternarSelecao({ id: inscrito.id })}
                                onClick={(e) => e.stopPropagation()}
                              />
                            ) : (
                              <button
                                type="button"
                                className={`${styles.botaoPresenca} ${inscrito.compareceu ? styles.presente : ''}`}
                                aria-pressed={inscrito.compareceu}
                                disabled={
                                  marcarPresencaInscricao.isPending
                                  && marcarPresencaInscricao.variables?.inscricaoId === inscrito.id
                                }
                                onClick={(e) => {
                                  e.stopPropagation()
                                  marcarPresencaInscricao.mutate({
                                    inscricaoId: inscrito.id,
                                    compareceu: !inscrito.compareceu,
                                  })
                                }}
                              >
                                {inscrito.compareceu
                                  ? <><Check size={14} aria-hidden="true" /> Presente</>
                                  : 'Marcar presença'}
                              </button>
                            )}
                          </div>
                        )}
                        <div className={styles.colAcoes}>
                          {podeCancelar ? (
                            <button
                              type="button"
                              className={styles.btnCancelar}
                              onClick={(e) => { e.stopPropagation(); setInscritoCancelando(inscrito) }}
                            >
                              Cancelar
                            </button>
                          ) : (
                            <span className={styles.textoMuted}>{textoBloqueado}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  )})}
                </div>

                {lista.inscritos.totalPages > 1 && (
                  <footer className={styles.rodape}>
                    <span className={styles.contagem}>
                      Exibindo {lista.inscritos.content.length} de {lista.inscritos.totalElements} inscritos
                    </span>
                    <div className={styles.paginacao}>
                      <button
                        type="button"
                        onClick={() => irParaPagina(Math.max(0, pagina - 1))}
                        disabled={pagina === 0}
                        className={styles.botaoPagina}
                      >‹</button>
                      <span className={styles.infoPagina}>
                        Página {pagina + 1} de {lista.inscritos.totalPages}
                      </span>
                      <button
                        type="button"
                        onClick={() => irParaPagina(pagina + 1)}
                        disabled={pagina + 1 >= lista.inscritos.totalPages}
                        className={styles.botaoPagina}
                      >›</button>
                    </div>
                  </footer>
                )}
              </>
            )}
          </div>

          {modoSelecao && selecionados.size > 0 && (
            <div className={styles.barraSelecao}>
              <span className={styles.barraSelecaoTexto}>
                {selecionados.size === 1 ? '1 selecionado' : `${selecionados.size} selecionados`}
              </span>
              <div className={styles.barraSelecaoAcoes}>
                <button
                  type="button"
                  className={styles.btnCancelar}
                  onClick={sairDoModoSelecao}
                  disabled={marcarPresencaSelecionados.isPending}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  className={styles.botaoMarcarTodos}
                  onClick={aoMarcarSelecionados}
                  disabled={marcarPresencaSelecionados.isPending}
                >
                  <CheckCircle2 size={16} aria-hidden="true" />
                  {marcarPresencaSelecionados.isPending
                    ? 'Marcando…'
                    : `Marcar presença (${selecionados.size})`}
                </button>
              </div>
            </div>
          )}
        </>
      )}

      <FeatureGuard feature="RELATORIOS_AVANCADOS" fallback={null}>
        {relatorio && <CardsRelatorioEvento relatorio={relatorio} />}
      </FeatureGuard>

      {modalInscreverAberto && evento && (
        <ModalInscreverAlguem
          eventoId={eventoId}
          tituloEvento={evento.titulo}
          exclusivoMembros={evento.exclusivoMembros}
          preco={evento.preco}
          situacaoInscricao={evento.situacaoInscricao}
          onClose={() => setModalInscreverAberto(false)}
        />
      )}

      {inscritoCancelando && (
        <ConfirmarCancelamentoInscricao
          nome={inscritoCancelando.nome}
          proprio={false}
          // Titular e convidado agora são a mesma InscricaoEvento, cada um cancelado por
          // conta própria — cancelar um não leva mais nenhum outro junto (Task 4 Step 7).
          quantidadeConvidados={0}
          semReembolso={evento?.preco != null && evento?.situacaoInscricao === 'ENCERRADA_POR_PRAZO' && evento?.politicaCancelamentoAposPrazo === 'PERMITIDO_SEM_REEMBOLSO' && inscritoCancelando.status === 'CONFIRMADA'}
          isLoading={cancelarInscricao.isPending}
          onConfirmar={aoConfirmarCancelamento}
          onClose={() => setInscritoCancelando(null)}
        />
      )}

      {confirmarMarcarTodos && (
        <ModalConfirmacao
          titulo="Marcar todos como presentes?"
          mensagem="Todo inscrito confirmado e seus convidados serão marcados como presentes. Você pode corrigir exceções (quem não veio) depois, um por um."
          textoConfirmar="Marcar todos"
          isLoading={marcarTodos.isPending}
          onConfirmar={() => marcarTodos.mutate(undefined, { onSuccess: () => setConfirmarMarcarTodos(false) })}
          onClose={() => setConfirmarMarcarTodos(false)}
        />
      )}

      {confirmarDesmarcarTodos && (
        <ModalConfirmacao
          titulo="Desmarcar presença de todos?"
          mensagem="Todo inscrito e seus convidados voltam a ficar sem presença marcada. Use se marcou todos por engano ou quer reiniciar a contagem."
          textoConfirmar="Desmarcar todos"
          isLoading={desmarcarTodos.isPending}
          onConfirmar={() => desmarcarTodos.mutate(undefined, { onSuccess: () => setConfirmarDesmarcarTodos(false) })}
          onClose={() => setConfirmarDesmarcarTodos(false)}
        />
      )}

      {inscritoDetalhe && (
        <ModalDetalheInscrito
          inscrito={inscritoDetalhe}
          ehConvidado={!inscritoDetalhe.pessoaId && !inscritoDetalhe.pessoaRemovida}
          mostraPresenca={mostraPresenca}
          temCamposPersonalizados={(camposPersonalizados ?? []).length > 0}
          onClose={() => setInscritoDetalhe(null)}
        />
      )}

      {fotoVisualizando && (
        <VisualizadorFoto
          fotoId={fotoVisualizando.id}
          descricao={`Foto de ${fotoVisualizando.nome}`}
          onClose={() => setFotoVisualizando(null)}
        />
      )}
    </div>
  )
}
