'use client'

import { useEffect, useRef, useState } from 'react'
import { ChevronDown, Check } from 'lucide-react'
import { clsx } from 'clsx'
import { useClickFora } from '@/hooks/useClickFora'
import styles from './SelectMenu.module.css'

export interface OpcaoSelectMenu {
  value: string
  label: string
}

interface SelectMenuProps {
  value: string
  onChange: (valor: string) => void
  options: OpcaoSelectMenu[]
  /** Rótulo mostrado quando `value` é vazio (também vira a 1ª opção, valor ''). */
  placeholder?: string
  className?: string
  ariaLabel?: string
  disabled?: boolean
  direcao?: 'baixo' | 'cima' | 'auto'
}

/**
 * Dropdown single-select com o visual do site (não o `<select>` nativo "quadradão").
 * Popup animado, `useClickFora` + Escape, opção marcada. Fecha ao escolher.
 */
export function SelectMenu({
  value,
  onChange,
  options,
  placeholder = 'Selecionar',
  className,
  ariaLabel,
  disabled = false,
  direcao = 'baixo',
}: SelectMenuProps) {
  const [aberto, setAberto] = useState(false)
  const [abrirParaCima, setAbrirParaCima] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useClickFora(ref, () => setAberto(false))

  useEffect(() => {
    if (!aberto) return
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAberto(false)
    }
    document.addEventListener('keydown', aoTeclar)
    return () => document.removeEventListener('keydown', aoTeclar)
  }, [aberto])

  const todas: OpcaoSelectMenu[] = placeholder ? [{ value: '', label: placeholder }, ...options] : options
  const selecionada = todas.find((o) => o.value === value)

  function alternar() {
    if (disabled) return
    if (!aberto && ref.current) {
      if (direcao === 'cima') {
        setAbrirParaCima(true)
      } else if (direcao === 'baixo') {
        setAbrirParaCima(false)
      } else {
        const rect = ref.current.getBoundingClientRect()
        const espacoAbaixo = window.innerHeight - rect.bottom
        // Se tiver menos de 300px abaixo e mais espaço acima, abre pra cima
        if (espacoAbaixo < 300 && rect.top > 180) {
          setAbrirParaCima(true)
        } else {
          setAbrirParaCima(false)
        }
      }
    }
    setAberto((a) => !a)
  }

  function escolher(valor: string) {
    onChange(valor)
    setAberto(false)
  }

  return (
    <div className={clsx(styles.container, className)} ref={ref}>
      <button
        type="button"
        className={styles.gatilho}
        onClick={alternar}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={aberto}
        aria-label={ariaLabel}
      >
        <span className={clsx(styles.valor, !value && styles.placeholder)}>
          {selecionada?.label ?? placeholder}
        </span>
        <ChevronDown size={16} className={clsx(styles.chevron, aberto && styles.chevronAberto)} aria-hidden="true" />
      </button>

      {/* Painel fica montado — anima abrir E fechar (opacity + slide/scale). */}
      <div
        className={clsx(
          styles.painel,
          abrirParaCima && styles.painelCima,
          aberto && styles.painelAberto
        )}
        role="listbox"
        inert={!aberto}
      >
        {todas.map((o) => (
          <button
            key={o.value || '__vazio__'}
            type="button"
            role="option"
            aria-selected={o.value === value}
            className={clsx(styles.opcao, o.value === value && styles.opcaoAtiva)}
            onClick={() => escolher(o.value)}
            tabIndex={aberto ? 0 : -1}
          >
            <span>{o.label}</span>
            {o.value === value && <Check size={14} aria-hidden="true" />}
          </button>
        ))}
      </div>
    </div>
  )
}
