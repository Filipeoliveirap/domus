'use client'

import { useRef, useState, useEffect } from 'react'
import { Search, X, User } from 'lucide-react'
import { clsx } from 'clsx'
import { useDebounce } from '@/hooks/useDebounce'
import { usePessoas } from '@/hooks/pessoa/usePessoas'
import { useClickFora } from '@/hooks/useClickFora'
import type { BeneficiarioInput } from '@/types/contas-a-pagar'
import styles from './BeneficiarioField.module.css'

interface BeneficiarioFieldProps {
  value: BeneficiarioInput
  onChange: (v: BeneficiarioInput) => void
  erroPessoa?: string
  erroTexto?: string
  label?: string
  disabled?: boolean
}

const TAMANHO_BUSCA = 10

export function BeneficiarioField({
  value,
  onChange,
  erroPessoa,
  erroTexto,
  label = 'Beneficiário',
  disabled,
}: BeneficiarioFieldProps) {
  const [modo, setModo] = useState<'pessoa' | 'avulso'>(() => {
    return Boolean(value?.texto) ? 'avulso' : 'pessoa'
  })
  const modoPessoa = modo === 'pessoa'

  const [busca, setBusca] = useState('')
  const [menuAberto, setMenuAberto] = useState(false)
  const [nomeSelecionado, setNomeSelecionado] = useState<string>('')
  const ref = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Sincroniza o modo quando value externo mudar
  useEffect(() => {
    if (value?.pessoaId) {
      setModo('pessoa')
    } else if (value?.texto) {
      setModo('avulso')
    }
  }, [value?.pessoaId, value?.texto])

  // Fecha o dropdown ao clicar fora do componente
  useClickFora(ref, () => setMenuAberto(false))

  // Fecha o dropdown com tecla Escape
  useEffect(() => {
    if (!menuAberto) return
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuAberto(false)
    }
    document.addEventListener('keydown', aoTeclar)
    return () => document.removeEventListener('keydown', aoTeclar)
  }, [menuAberto])

  const debouncedBusca = useDebounce(busca, 250)

  const { data: pessoasData, isLoading: buscando } = usePessoas({
    q: debouncedBusca,
    page: 0,
    size: TAMANHO_BUSCA,
    vinculo: '',
  })

  const pessoas = pessoasData?.content ?? []

  // Sincroniza o nome da pessoa caso value.pessoaId venha preenchido de fora (edição)
  useEffect(() => {
    if (!value.pessoaId) {
      setNomeSelecionado('')
      return
    }
    const encontrada = pessoas.find((p) => p.id === value.pessoaId)
    if (encontrada) {
      setNomeSelecionado(encontrada.nome)
    }
  }, [value.pessoaId, pessoas])

  function selecionarPessoa(p: { id: string; nome: string }) {
    setNomeSelecionado(p.nome)
    onChange({ pessoaId: p.id, texto: null })
    setBusca('')
    setMenuAberto(false)
  }

  function removerPessoaSelecionada() {
    setNomeSelecionado('')
    onChange({ pessoaId: null, texto: null })
    setBusca('')
    setTimeout(() => inputRef.current?.focus(), 50)
  }

  function setarNomeAvulso(texto: string) {
    onChange({ pessoaId: null, texto })
  }

  return (
    <div ref={ref} className={styles.campo}>
      {label && <label className={styles.label}>{label}</label>}

      {/* Toggle entre Pessoa cadastrada e Nome avulso */}
      <div className={styles.toggle}>
        <button
          type="button"
          className={clsx(styles.toggleBtn, modoPessoa && styles.toggleAtivo)}
          onClick={() => {
            setModo('pessoa')
            onChange({ pessoaId: value.pessoaId, texto: null })
          }}
          disabled={disabled}
        >
          Pessoa cadastrada
        </button>
        <button
          type="button"
          className={clsx(styles.toggleBtn, !modoPessoa && styles.toggleAtivo)}
          onClick={() => {
            setModo('avulso')
            onChange({ pessoaId: null, texto: value.texto ?? '' })
          }}
          disabled={disabled}
        >
          Nome avulso
        </button>
      </div>

      {modoPessoa ? (
        <div className={styles.buscaWrapper}>
          {value.pessoaId ? (
            /* Pessoa já selecionada: exibe chip com botão de remoção */
            <div className={styles.chip}>
              <div className={styles.chipConteudo}>
                <User size={15} style={{ color: 'var(--color-primary)' }} />
                <span className={styles.chipNome}>
                  {nomeSelecionado || 'Pessoa cadastrada selecionada'}
                </span>
              </div>
              <button
                type="button"
                className={styles.chipRemover}
                onClick={removerPessoaSelecionada}
                title="Trocar pessoa"
                aria-label="Trocar pessoa selecionada"
                disabled={disabled}
              >
                <X size={15} />
              </button>
            </div>
          ) : (
            /* Campo de busca digitável com dropdown */
            <div className={styles.buscaInput}>
              <Search size={16} className={styles.buscaIcone} aria-hidden="true" />
              <input
                ref={inputRef}
                type="text"
                placeholder="Digite o nome para buscar..."
                value={busca}
                onChange={(e) => {
                  setBusca(e.target.value)
                  setMenuAberto(true)
                }}
                onFocus={() => setMenuAberto(true)}
                className={clsx(erroPessoa && styles.erro)}
                disabled={disabled}
                aria-label="Buscar pessoa cadastrada"
              />
            </div>
          )}

          {erroPessoa && <span className={styles.erroMsg}>{erroPessoa}</span>}

          {/* Menu suspenso de resultados */}
          {menuAberto && !value.pessoaId && busca.trim().length > 0 && (
            <ul className={styles.menu} role="listbox">
              {pessoas.length > 0 ? (
                pessoas.map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      className={styles.menuItem}
                      onMouseDown={(e) => {
                        e.preventDefault()
                        selecionarPessoa(p)
                      }}
                    >
                      <span className={styles.menuNome}>{p.nome}</span>
                      {p.email && <span className={styles.menuEmail}>{p.email}</span>}
                    </button>
                  </li>
                ))
              ) : !buscando ? (
                <li className={styles.menuVazio}>
                  Nenhuma pessoa encontrada com "{busca}"
                </li>
              ) : null}
            </ul>
          )}
        </div>
      ) : (
        /* Modo Nome Avulso */
        <div>
          <input
            type="text"
            placeholder="Nome do beneficiário sem cadastro..."
            value={value.texto ?? ''}
            onChange={(e) => setarNomeAvulso(e.target.value)}
            className={clsx(styles.input, erroTexto && styles.erro)}
            disabled={disabled}
            aria-label="Nome do beneficiário avulso"
          />
          {erroTexto && <span className={styles.erroMsg}>{erroTexto}</span>}
        </div>
      )}
    </div>
  )
}
