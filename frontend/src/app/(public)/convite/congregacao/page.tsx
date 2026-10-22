'use client'

import React, { Suspense, useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/navigation'
import { useRouter, useSearchParams } from 'next/navigation'
import NextLink from 'next/link'
import { KeyRound, CheckCircle2, AlertCircle, ArrowRight, ArrowLeft } from 'lucide-react'
import { consultarCodigoConvite } from '@/services/plano.service'
import styles from './conviteCongregacao.module.css'

interface InfoMatrizValida {
  matrizNome: string
  planoNome: string
  limiteCongregacoes: number
  congregacoesAtuais: number
}

function ConviteCongregacaoConteudo() {
  const searchParams = useSearchParams()
  const router = useRouter()

  const [codigo, setCodigo] = useState('')
  const [validando, setValidando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [dadosValidados, setDadosValidados] = useState<InfoMatrizValida | null>(null)

  const validarCodigo = async (codigoParaTestar: string) => {
    const codLimpo = codigoParaTestar.trim().toUpperCase()
    if (!codLimpo || codLimpo.length < 5) {
      setErro('Informe um código de convite válido.')
      return
    }

    setErro(null)
    setValidando(true)

    try {
      const resp = await consultarCodigoConvite(codLimpo)
      if (resp.estado === 'VALIDO') {
        setDadosValidados({
          matrizNome: resp.matrizNome,
          planoNome: resp.planoNome || 'Pro',
          limiteCongregacoes: resp.limiteCongregacoes ?? 3,
          congregacoesAtuais: resp.congregacoesAtuais ?? 0,
        })
      } else if (resp.estado === 'LIMITE_EXCEDIDO' || resp.estado === 'MATRIZ_LIMITE_EXCEDIDO') {
        const termo = (resp.rotuloCongregacaoPlural || 'congregações').toLowerCase()
        const limiteTxt = resp.limiteCongregacoes ? ` (${resp.limiteCongregacoes})` : ''
        setErro(`A igreja matriz ${resp.matrizNome || ''} já atingiu o limite máximo de ${termo} permitidas no plano atual${limiteTxt}. Entre em contato com o administrador da matriz para fazer upgrade do plano.`)
        setDadosValidados(null)
      } else if (resp.estado === 'JA_UTILIZADO') {
        setErro(`Este código de convite já foi utilizado para vincular a matriz ${resp.matrizNome || ''}.`)
        setDadosValidados(null)
      } else {
        setErro('Código de convite inválido ou expirado.')
        setDadosValidados(null)
      }
    } catch {
      setErro('Não foi possível verificar o código de convite. Tente novamente em instantes.')
      setDadosValidados(null)
    } finally {
      setValidando(false)
    }
  }

  useEffect(() => {
    const codUrl = searchParams.get('codigo')
    if (codUrl) {
      const codFormatado = codUrl.trim().toUpperCase()
      setCodigo(codFormatado)
      validarCodigo(codFormatado)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    validarCodigo(codigo)
  }

  const limparValidacao = () => {
    setDadosValidados(null)
    setErro(null)
    setCodigo('')
  }

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <Image
          src="/images/logo.png"
          alt="Domus"
          width={240}
          height={60}
          priority
          className={styles.logoImg}
        />

        {!dadosValidados ? (
          <>
            <div className={styles.iconeTopo}>
              <KeyRound size={26} strokeWidth={2} aria-hidden="true" />
            </div>

            <h1 className={styles.titulo}>Código de Acesso</h1>
            <p className={styles.subtitulo}>
              Informe o código de convite enviado pela sua igreja matriz para conectar sua igreja sem custos de assinatura.
            </p>

            {erro && (
              <div className={styles.caixaErro} role="alert">
                <AlertCircle size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
                <span>{erro}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className={styles.form}>
              <div className={styles.campoCodigo}>
                <label htmlFor="input-codigo" className={styles.label}>
                  Código de Convite da Matriz
                </label>
                <input
                  id="input-codigo"
                  type="text"
                  value={codigo}
                  onChange={(e) => setCodigo(e.target.value.toUpperCase())}
                  placeholder="DOMUS-XXXX"
                  maxLength={16}
                  className={styles.inputCodigo}
                  autoComplete="off"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={validando || !codigo.trim()}
                className={styles.btnValidar}
              >
                {validando ? 'Verificando código…' : 'Validar código'}
              </button>
            </form>

            <NextLink href="/login" className={styles.linkVoltar}>
              <ArrowLeft size={14} />
              Voltar ao login
            </NextLink>
          </>
        ) : (
          <div className={styles.cardSucesso}>
            <div className={styles.aneisAprovado}>
              <div className={styles.anelAprovado} aria-hidden="true" />
              <CheckCircle2 size={48} strokeWidth={2.2} className={styles.iconeAprovado} />
            </div>

            <h2 className={styles.sucessoTitulo}>Código Válido!</h2>
            <p className={styles.sucessoTexto}>
              Sua igreja fará parte da{' '}
              <strong className={styles.matrizDestaque}>{dadosValidados.matrizNome}</strong>
            </p>

            <div className={styles.resumoBox}>
              <div className={styles.resumoLinha}>
                <span className={styles.resumoLabel}>Igreja Matriz</span>
                <span className={styles.resumoValor}>{dadosValidados.matrizNome}</span>
              </div>
              <div className={styles.resumoLinha}>
                <span className={styles.resumoLabel}>Plano Coberto</span>
                <span className={styles.resumoValor}>{dadosValidados.planoNome}</span>
              </div>
              <div className={styles.resumoLinha}>
                <span className={styles.resumoLabel}>Mensalidade</span>
                <span className={styles.resumoIsento}>Isento de cobrança</span>
              </div>
            </div>

            <NextLink
              href={`/cadastro?codigo=${encodeURIComponent(codigo)}`}
              className={styles.btnCadastrarIgreja}
            >
              <span>Cadastrar minha igreja agora</span>
              <ArrowRight size={16} />
            </NextLink>

            <NextLink
              href={`/configuracoes/igrejas-vinculadas?codigo=${encodeURIComponent(codigo)}`}
              className={styles.linkIgrejaExistente}
            >
              Já possui uma congregação cadastrada? Vincular agora
            </NextLink>

            <button
              type="button"
              onClick={limparValidacao}
              className={styles.btnTrocarCodigo}
            >
              Digitar outro código
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export default function ConviteCongregacaoPage() {
  return (
    <Suspense fallback={<div className={styles.container}><div className={styles.card}>Carregando…</div></div>}>
      <ConviteCongregacaoConteudo />
    </Suspense>
  )
}
