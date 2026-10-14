'use client'

import React, { useState } from 'react'
import { X, AlertTriangle } from 'lucide-react'
import { cancelarAssinatura } from '@/services/assinatura.service'
import styles from './ModalAlterarPlano.module.css'

interface ModalCancelarAssinaturaProps {
    aoFechar: () => void;
    aoSucesso: () => void;
}

export function ModalCancelarAssinatura({ aoFechar, aoSucesso }: ModalCancelarAssinaturaProps) {
    const [salvando, setSalvando] = useState(false)
    const [erro, setErro] = useState<string | null>(null)

    const handleCancelar = async () => {
        setSalvando(true)
        setErro(null)
        try {
            await cancelarAssinatura()
            aoSucesso()
        } catch (err: any) {
            setErro(err.message || 'Erro ao cancelar assinatura.')
        } finally {
            setSalvando(false)
        }
    }

    return (
        <div className={styles.overlay} onClick={aoFechar}>
            <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
                <div className={styles.cabecalho}>
                    <h2 className={styles.titulo} style={{ color: '#dc2626' }}>Cancelar Assinatura</h2>
                    <button type="button" onClick={aoFechar} className={styles.btnFechar} aria-label="Fechar">
                        <X size={20} />
                    </button>
                </div>

                <div style={{ display: 'flex', gap: '12px', background: '#fef2f2', border: '1px solid #fecaca', padding: '16px', borderRadius: '12px', marginBottom: '20px' }}>
                    <AlertTriangle size={24} color="#dc2626" style={{ flexShrink: 0 }} />
                    <div style={{ fontSize: '0.875rem', color: '#991b1b', lineHeight: '1.5' }}>
                        Ao cancelar a assinatura:
                        <ul style={{ paddingLeft: '18px', marginTop: '6px' }}>
                            <li>Sua igreja continuará com acesso até o término do ciclo atual.</li>
                            <li>Congregações filhas perderão o vínculo de cobertura automática.</li>
                            <li>Recursos premium (Contas a Pagar, Eventos Pagos) serão bloqueados após o ciclo.</li>
                        </ul>
                    </div>
                </div>

                {erro && <div className={styles.erro} style={{ marginBottom: '16px' }}>{erro}</div>}

                <div className={styles.acoes}>
                    <button type="button" onClick={aoFechar} className={styles.btnCancelar} disabled={salvando}>
                        Voltar e Manter Assinatura
                    </button>
                    <button
                        type="button"
                        onClick={handleCancelar}
                        className={styles.btnConfirmar}
                        style={{ background: '#dc2626' }}
                        disabled={salvando}
                    >
                        {salvando ? 'Cancelando...' : 'Confirmar Cancelamento'}
                    </button>
                </div>
            </div>
        </div>
    )
}
