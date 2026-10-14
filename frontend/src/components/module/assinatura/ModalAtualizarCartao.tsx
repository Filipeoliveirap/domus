'use client'

import React, { useState } from 'react'
import { X, CreditCard, Lock } from 'lucide-react'
import { atualizarCartaoAssinatura } from '@/services/assinatura.service'
import styles from './ModalAlterarPlano.module.css'

interface ModalAtualizarCartaoProps {
    aoFechar: () => void;
    aoSucesso: () => void;
}

export function ModalAtualizarCartao({ aoFechar, aoSucesso }: ModalAtualizarCartaoProps) {
    const [cardToken, setCardToken] = useState('')
    const [salvando, setSalvando] = useState(false)
    const [erro, setErro] = useState<string | null>(null)

    const handleSalvar = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!cardToken.trim()) {
            setErro('Por favor, informe o token do novo cartão.')
            return
        }

        setSalvando(true)
        setErro(null)
        try {
            await atualizarCartaoAssinatura(cardToken.trim())
            aoSucesso()
        } catch (err: any) {
            setErro(err.message || 'Erro ao atualizar cartão.')
        } finally {
            setSalvando(false)
        }
    }

    return (
        <div className={styles.overlay} onClick={aoFechar}>
            <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
                <div className={styles.cabecalho}>
                    <h2 className={styles.titulo}>Atualizar Cartão de Crédito</h2>
                    <button type="button" onClick={aoFechar} className={styles.btnFechar} aria-label="Fechar">
                        <X size={20} />
                    </button>
                </div>

                <form onSubmit={handleSalvar}>
                    <p className={styles.detalhesPlano} style={{ marginBottom: '16px' }}>
                        Os próximos ciclos de faturamento serão cobrados no novo cartão cadastrado.
                    </p>

                    <div style={{ marginBottom: '16px' }}>
                        <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '6px' }}>
                            Novo Token de Cartão Mercado Pago
                        </label>
                        <input
                            type="text"
                            value={cardToken}
                            onChange={(e) => setCardToken(e.target.value)}
                            placeholder="tok_..."
                            style={{
                                width: '100%',
                                padding: '10px 14px',
                                border: '1px solid var(--color-border, #e2e8f0)',
                                borderRadius: '8px',
                                fontSize: '0.95rem'
                            }}
                        />
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#64748b', fontSize: '0.8rem', marginBottom: '20px' }}>
                        <Lock size={14} />
                        <span>Transação segura de ponta a ponta via Mercado Pago</span>
                    </div>

                    {erro && <div className={styles.erro} style={{ marginBottom: '16px' }}>{erro}</div>}

                    <div className={styles.acoes}>
                        <button type="button" onClick={aoFechar} className={styles.btnCancelar} disabled={salvando}>
                            Cancelar
                        </button>
                        <button type="submit" className={styles.btnConfirmar} disabled={salvando}>
                            {salvando ? 'Atualizando...' : 'Salvar Novo Cartão'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}
