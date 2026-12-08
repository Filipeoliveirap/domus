'use client'

import { Suspense, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Pencil, Archive, ArrowDownCircle, ArrowUpCircle } from 'lucide-react'
import { useDebounce } from '@/hooks/useDebounce'
import { useMovimentacoes } from '@/hooks/financeiro/movimentacao/useMovimentacoes'
import { useMovimentacao } from '@/hooks/financeiro/movimentacao/useMovimentacao'
import { useDestaqueRecente } from '@/hooks/useDestaqueRecente'
import { clsx } from 'clsx'
import { useMovimentacaoTotais } from '@/hooks/financeiro/movimentacao/useMovimentacaoTotais'
import { useCategoriasSelect } from '@/hooks/financeiro/categoria/useCategoriaSelect'
import { SelecaoPessoa } from '@/components/module/movimentacoes/SelecaoPessoa'
import { MenuAcoes, ItemAcao } from '@/components/common/menuacoes/MenuAcoes'
import { DrawerDetalheMovimentacao } from '@/app/(app)/financeiro/movimentacoes/(lista)/(detalhe)/DrawerDetalheMovimentacao'
import { ModalArquivarMovimentacao } from './ModalArquivarMovimentacao'
import { formatarMoeda, formatarData, rotuloTipo, varianteTipo } from '@/lib/formats/financeiro/movimentacaoFormat'
import type { MovimentacaoResponse, TipoMovimentacao } from '@/types/financeiro/movimentacao.type'
import styles from './movimentacoes.module.css'
import type { CategoriaResponse } from '@/types/financeiro/categoria.type'
import { useFiltrosUrl } from '@/hooks/busca/useFiltrosUrl'
import { SelectMenu } from '@/components/common/SelectMenu/SelectMenu'
import { Transicao } from '@/components/common/Transicao/Transicao'
import { usePaginaUrl } from '@/hooks/busca/usePaginaUrl'
import { AcessoRestrito } from '@/components/common/AcessoRestrito/AcessoRestrito'
import { useAuthStore } from '@/store/authStore'
import { podeGerenciarFinanceiro, podeVerFinanceiro } from '@/lib/permissoes'
import { EstadoVazio } from "@/components/common/EstadoVazio/EstadoVazio";
import { SearchX, Inbox } from 'lucide-react'
import { SkeletonMovimentacoes } from "./SkeletonMovimentacoes";
import { CampoData } from '@/components/common/CampoData/CampoData'
import { EstadoErro } from '@/components/common/EstadoErro/EstadoErro'

const TAMANHO_PAGINA = 15

function CabecalhoTabela({ podeGerenciar }: { podeGerenciar: boolean }) {
  return (
    <div className={clsx(styles.tabelaHeader, !podeGerenciar && styles.semAcoes)}>
      <span className={styles.colDesc}>DESCRIÇÃO</span>
      <span className={styles.colCat}>CATEGORIA</span>
      <span className={styles.colData}>DATA</span>
      <span className={styles.colTipo}>TIPO</span>
      <span className={styles.colValor}>VALOR</span>
      {podeGerenciar && <span className={styles.colAcoes}>AÇÕES</span>}
    </div>
  )
}

function PainelCarregando({ podeGerenciar = false }: { podeGerenciar?: boolean }) {
  return (
    <div className={styles.painel}>
      <CabecalhoTabela podeGerenciar={podeGerenciar} />
      <SkeletonMovimentacoes linhas={TAMANHO_PAGINA} />
    </div>
  )
}

function MovimentacoesConteudo() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const detalheId = searchParams.get('detalhe')
  const hidratado = useAuthStore((s) => s.hidratado)
  const role = useAuthStore((s) => s.role)
  const capacidadesExtras = useAuthStore(s => s.capacidadesExtras)
  const autorizado = podeVerFinanceiro(role, capacidadesExtras)
  const podeGerenciar = podeGerenciarFinanceiro(role, capacidadesExtras)

  const { filtros, setFiltro, setFiltros } = useFiltrosUrl({
    tipo: '',
    categoriaId: '',
    dataInicio: '',
    dataFim: '',
    q: '',
    pessoaId: '',
  })

  const { pagina, setPagina } = usePaginaUrl()
  // Lista cronológica: o realce expira em ~5s (o hook zera o destaqueId) — some sozinho e
  // não gruda na linha se a pessoa continuar mexendo na tela.
  const { destaqueId, ehNovo } = useDestaqueRecente('destaque', 4000)
  const { data: movDestaque } = useMovimentacao(destaqueId ?? undefined)
  const [movArquivando, setMovArquivando] = useState<MovimentacaoResponse | null>(null)
  // Nome só existe enquanto durar a navegação (a URL guarda o id, não o nome) — some num
  // refresh de página, o que é aceitável: o filtro continua aplicado, só perde o rótulo.
  const [pessoaFiltroNome, setPessoaFiltroNome] = useState<string | undefined>(undefined)

  const qDebounced = useDebounce(filtros.q, 250)

  const { data: categorias } = useCategoriasSelect(autorizado)
  const { data, isLoading, isError, isFetching, refetch } = useMovimentacoes({
    tipo: (filtros.tipo as TipoMovimentacao) || undefined,
    categoriaId: filtros.categoriaId || undefined,
    dataInicio: filtros.dataInicio || undefined,
    dataFim: filtros.dataFim || undefined,
    q: qDebounced || undefined,
    pessoaId: filtros.pessoaId || undefined,
    page: pagina,
    size: TAMANHO_PAGINA,
  }, autorizado)

  const movimentacoesPagina = data?.content ?? []
  const destaqueNaPagina = !!destaqueId && movimentacoesPagina.some((m) => m.id === destaqueId)

  // Rede de segurança: navegou com ?destaque mas a linha não veio na página (cache velho
  // que não revalidou) — força um refetch uma vez, pra não depender de reload manual.
  const jaForcouRefetch = useRef(false)
  useEffect(() => {
    if (destaqueId && !destaqueNaPagina && !isLoading && !isFetching && !jaForcouRefetch.current) {
      jaForcouRefetch.current = true
      refetch()
    }
  }, [destaqueId, destaqueNaPagina, isLoading, isFetching, refetch])
  const movimentacoes = (() => {
    if (!destaqueId) return movimentacoesPagina
    // A lista ainda não trouxe a linha nova (cache em atualização) — ponte: mostra a busca
    // avulsa no topo até o refetch chegar.
    if (!destaqueNaPagina) {
      return movDestaque ? [movDestaque, ...movimentacoesPagina] : movimentacoesPagina
    }
    // A lista já tem a linha. Cadastro: deixa na posição cronológica natural (já é o topo).
    // Edição: fixa no topo enquanto o destaque não expira (~5s).
    if (ehNovo) return movimentacoesPagina
    return [
      movimentacoesPagina.find((m) => m.id === destaqueId)!,
      ...movimentacoesPagina.filter((m) => m.id !== destaqueId),
    ]
  })()
  const totalPaginas = data?.totalPages ?? 0
  const totalElementos = data?.totalElements ?? 0

  const { data: totais } = useMovimentacaoTotais({
    tipo: (filtros.tipo as TipoMovimentacao) || undefined,
    categoriaId: filtros.categoriaId || undefined,
    dataInicio: filtros.dataInicio || undefined,
    dataFim: filtros.dataFim || undefined,
    q: qDebounced || undefined,
    pessoaId: filtros.pessoaId || undefined,
  }, autorizado)

  function resetarPagina() {
    setPagina(0)
  }

  function limparFiltros() {
    setFiltros({ tipo: '', categoriaId: '', dataInicio: '', dataFim: '', q: '', pessoaId: '' })
    setPessoaFiltroNome(undefined)
    setPagina(0)
  }

  const temFiltro = filtros.tipo || filtros.categoriaId || filtros.dataInicio || filtros.dataFim || filtros.q || filtros.pessoaId

  function abrirDetalhe(mov: MovimentacaoResponse) {
    router.push(`/financeiro/movimentacoes?detalhe=${mov.id}`, { scroll: false })
  }
  function fecharDetalhe() {
    router.push('/financeiro/movimentacoes', { scroll: false })
  }

  function acoesDaLinha(mov: MovimentacaoResponse): ItemAcao[] {
    return [
      { label: 'Editar', icone: Pencil, onClick: () => router.push(`/financeiro/movimentacoes/${mov.id}`) },
      { label: 'Arquivar', icone: Archive, onClick: () => setMovArquivando(mov), perigo: true, separadorAntes: true },
    ]
  }

  if (!hidratado) {
    return (
      <div className={styles.pagina}>
        <PainelCarregando />
      </div>
    )
  }

  if (!autorizado) {
    return <AcessoRestrito />
  }

  return (
    <div className={styles.pagina}>
      <header className={styles.cabecalho}>
        <div>
          <div className={styles.tituloLinha}>
            <h1 className={styles.titulo}>Movimentações</h1>
            {totalElementos > 0 && <span className={styles.contador}>{totalElementos}</span>}
          </div>
          <p className={styles.subtitulo}>Entradas e saídas registradas.</p>
        </div>
        {podeGerenciar && (
          <Link href="/financeiro/movimentacoes/cadastrar" className={styles.botaoPrimario}>
            Nova movimentação
          </Link>
        )}
      </header>

      {/* Filtros */}
      <div className={styles.filtros}>
        <div className={styles.filtroCampo}>
          <label className={styles.filtroLabel}>TIPO</label>
          <SelectMenu
            value={filtros.tipo}
            onChange={(v) => { setFiltro('tipo', v); resetarPagina() }}
            placeholder="Todos os tipos"
            ariaLabel="Filtrar por tipo"
            options={[
              { value: 'ENTRADA', label: 'Entrada' },
              { value: 'SAIDA', label: 'Saída' },
            ]}
          />
        </div>

        <div className={styles.filtroCampo}>
          <label className={styles.filtroLabel}>CATEGORIA</label>
          <SelectMenu
            value={filtros.categoriaId}
            onChange={(v) => { setFiltro('categoriaId', v); resetarPagina() }}
            placeholder="Todas as categorias"
            ariaLabel="Filtrar por categoria"
            options={(categorias ?? []).map((c: CategoriaResponse) => ({ value: c.id, label: c.nome }))}
          />
        </div>

        <div className={styles.filtroCampo}>
          <label className={styles.filtroLabel}>DE</label>
          <CampoData
            semLabel
            value={filtros.dataInicio}
            onChange={(v) => { setFiltro('dataInicio', v); resetarPagina() }}
          />
        </div>

        <div className={styles.filtroCampo}>
          <label className={styles.filtroLabel}>ATÉ</label>
          <CampoData
            semLabel
            value={filtros.dataFim}
            onChange={(v) => { setFiltro('dataFim', v); resetarPagina() }}
          />
        </div>

        <div className={styles.filtroCampo} style={{ flex: 1 }}>
          <label className={styles.filtroLabel}>BUSCAR</label>
          <input
            type="text"
            className={styles.filtroInput}
            placeholder="Buscar na descrição..."
            value={filtros.q}
            onChange={(e) => { setFiltro('q', e.target.value); resetarPagina() }}
          />
        </div>

        <div className={styles.filtroCampo} style={{ flex: 1 }}>
          <label className={styles.filtroLabel}>CONTRIBUINTE / BENEFICIÁRIO</label>
          <SelecaoPessoa
            pessoaIdSelecionado={filtros.pessoaId || undefined}
            nomeSelecionado={pessoaFiltroNome}
            label="pessoa"
            onSelecionar={(id, nome) => {
              setFiltro('pessoaId', id ?? '')
              setPessoaFiltroNome(nome)
              resetarPagina()
            }}
          />
        </div>

        {temFiltro && (
          <button className={styles.btnLimpar} onClick={limparFiltros}>Limpar</button>
        )}
      </div>

      {temFiltro && totais && (
        <Transicao modo="subir" className={styles.totais}>
          <div className={styles.totalItem}>
            <span className={styles.totalLabel}>Entradas</span>
            <span className={`${styles.totalValor} ${styles.entrada}`}>{formatarMoeda(totais.totalEntradas)}</span>
          </div>
          <div className={styles.totalItem}>
            <span className={styles.totalLabel}>Saídas</span>
            <span className={`${styles.totalValor} ${styles.saida}`}>{formatarMoeda(totais.totalSaidas)}</span>
          </div>
          <div className={styles.totalItem}>
            <span className={styles.totalLabel}>Saldo</span>
            <span className={styles.totalValor}>
              {formatarMoeda(String(parseFloat(totais.totalEntradas) - parseFloat(totais.totalSaidas)))}
            </span>
          </div>
        </Transicao>
      )}

      {/* Tabela — remonta ao trocar filtro/página; digitar na busca NÃO remonta:
          as linhas atualizam no lugar e a
          tabela só amortece enquanto o fetch corre. */}
      <div className={styles.painel}>
       <Transicao
         key={`${filtros.tipo}|${filtros.categoriaId}|${filtros.dataInicio}|${filtros.dataFim}|${filtros.pessoaId}|${pagina}`}
         modo="fade"
       >
        {isLoading ? (
          <>
            <CabecalhoTabela podeGerenciar={podeGerenciar} />
            <SkeletonMovimentacoes linhas={TAMANHO_PAGINA} />
          </>
        ) : isError ? (
          <EstadoErro
            titulo="Não foi possível carregar as movimentações"
            mensagem="Verifique sua conexão e tente novamente."
            aoTentarNovamente={() => refetch()}
          />
        ) : movimentacoes.length === 0 ? (
          <EstadoVazio
            icone={temFiltro ? SearchX : Inbox}
            titulo={temFiltro ? 'Nenhuma movimentação encontrada' : 'Nenhuma movimentação registrada'}
            mensagem={
              temFiltro
                ? 'Nenhuma movimentação corresponde aos filtros aplicados. Tente ajustá-los.'
                : podeGerenciar ? 'Comece registrando a primeira entrada ou saída.' : 'As entradas e saídas registradas aparecem aqui.'
            }
            acaoSecundaria={temFiltro ? { label: 'Limpar filtros', onClick: limparFiltros } : undefined}
            acaoPrimaria={podeGerenciar && !temFiltro ? { label: 'Nova movimentação', onClick: () => router.push('/financeiro/movimentacoes/cadastrar') } : undefined}
          />
        ) : (
          <>
            <CabecalhoTabela podeGerenciar={podeGerenciar} />

            <div className={`${styles.linhas} ${isFetching && !isLoading ? styles.listaAtualizando : ''}`}>
              {movimentacoes.map((mov) => (
                <div key={mov.id} className={clsx(styles.linha, !podeGerenciar && styles.semAcoes, destaqueId === mov.id && styles.destacada)} onClick={() => abrirDetalhe(mov)}>
                  <div className={styles.colDesc}>
                    <span className={styles.descTexto}>{mov.descricao || '—'}</span>
                    {mov.contribuintes.length > 0 && (
                      <span className={styles.descMembro}>
                        {mov.contribuintes[0].pessoaNome}
                        {mov.contribuintes.length > 1 && ` +${mov.contribuintes.length - 1}`}
                      </span>
                    )}
                  </div>
                  <div className={styles.colCat}>{mov.categoriaNome}</div>
                  <div className={styles.colData}>{formatarData(mov.dataMovimentacao)}</div>
                  <div className={styles.colTipo}>
                    <span className={`${styles.selo} ${styles[varianteTipo(mov.tipo)]}`}>
                      {mov.tipo === 'ENTRADA' ? <ArrowDownCircle size={14} /> : <ArrowUpCircle size={14} />}
                      {rotuloTipo(mov.tipo)}
                    </span>
                  </div>
                  <div className={`${styles.colValor} ${styles[varianteTipo(mov.tipo)]}`}>
                    {mov.tipo === 'SAIDA' && '- '}{formatarMoeda(mov.valor)}
                  </div>
                  {podeGerenciar && (
                    <div className={styles.colAcoes} onClick={(e) => e.stopPropagation()}>
                      <MenuAcoes itens={acoesDaLinha(mov)} />
                    </div>
                  )}
                </div>
              ))}
            </div>

            <footer className={styles.rodape}>
              <span className={styles.contagem}>Exibindo {movimentacoesPagina.length} de {totalElementos}</span>
              <div className={styles.paginacao}>
                <button onClick={() => setPagina((p) => Math.max(0, p - 1))} disabled={pagina === 0} className={styles.botaoPagina}>‹</button>
                <span className={styles.infoPagina}>{pagina + 1} de {totalPaginas}</span>
                <button onClick={() => setPagina((p) => p + 1)} disabled={pagina + 1 >= totalPaginas} className={styles.botaoPagina}>›</button>
              </div>
            </footer>
          </>
        )}
       </Transicao>
      </div>

      {detalheId && (
        <DrawerDetalheMovimentacao movimentacaoId={detalheId} podeGerenciar={podeGerenciar} onClose={fecharDetalhe} />
      )}
      {podeGerenciar && movArquivando && (
        <ModalArquivarMovimentacao movimentacao={movArquivando} onClose={() => setMovArquivando(null)} />
      )}
    </div>
  )
}

export default function MovimentacoesPage() {
  return (
    <Suspense fallback={<div className={styles.pagina}><PainelCarregando /></div>}>
      <MovimentacoesConteudo />
    </Suspense>
  )
}
