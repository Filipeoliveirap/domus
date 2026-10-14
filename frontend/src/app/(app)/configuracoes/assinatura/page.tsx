'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ChevronRight, Sparkles, CheckCircle2, CreditCard, ArrowUpRight, AlertOctagon, AlertTriangle, Lock } from 'lucide-react'
import { CompartilharConviteCongregacao } from '@/components/common/CompartilharConviteCongregacao/CompartilharConviteCongregacao'
import { obterResumoAssinatura, reativarAssinatura } from '@/services/assinatura.service'
import { buscarPlanosServidor } from '@/services/plano.service'
import { ModalAlterarPlano } from '@/components/module/assinatura/ModalAlterarPlano'
import { ModalAtualizarCartao } from '@/components/module/assinatura/ModalAtualizarCartao'
import { ModalCancelarAssinatura } from '@/components/module/assinatura/ModalCancelarAssinatura'
import styles from './assinatura.module.css'

export default function ConfigAssinaturaPage() {
    const queryClient = useQueryClient()
    const [modalPlanoAberto, setModalPlanoAberto] = useState(false)
    const [modalCartaoAberto, setModalCartaoAberto] = useState(false)
    const [modalCancelarAberto, setModalCancelarAberto] = useState(false)

    const { data: resumo, isLoading: carregandoResumo } = useQuery({
        queryKey: ['assinatura-resumo'],
        queryFn: obterResumoAssinatura,
        staleTime: 0,
        refetchOnMount: 'always',
        refetchOnWindowFocus: true,
    })

    const { data: planos = [] } = useQuery({
        queryKey: ['planos-servidor'],
        queryFn: buscarPlanosServidor,
        staleTime: 1000 * 60 * 30,
    })

    const handleAtualizacaoSucesso = () => {
        queryClient.invalidateQueries({ queryKey: ['assinatura-resumo'] })
        setModalPlanoAberto(false)
        setModalCartaoAberto(false)
        setModalCancelarAberto(false)
    }

    const handleReativar = async () => {
        try {
            await reativarAssinatura()
            queryClient.invalidateQueries({ queryKey: ['assinatura-resumo'] })
        } catch (err: any) {
            alert(err.message || 'Erro ao reativar assinatura')
        }
    }

    if (carregandoResumo) {
        return (
            <div className={styles.container}>
                <p style={{ padding: '32px', textAlign: 'center', color: 'var(--color-text-secondary)' }}>
                    Carregando dados da assinatura...
                </p>
            </div>
        )
    }

    if (!resumo) {
        return (
            <div className={styles.container}>
                <p style={{ padding: '32px', textAlign: 'center', color: 'var(--color-danger)' }}>
                    Não foi possível carregar as informações de assinatura.
                </p>
            </div>
        )
    }

    const ehTrial = resumo.status === 'TRIAL'
    const ehCancelada = resumo.status === 'CANCELADA'

    return (
        <div className={styles.container}>
            <div className={styles.card}>
                <div className={styles.cabecalhoPlano}>
                    <div className={styles.planoInfo}>
                        <span className={styles.badgePlano}>
                            <Sparkles size={13} aria-hidden="true" />
                            Plano Atual
                        </span>
                        <h2 className={styles.nomePlano}>
                            {resumo.nomePlano} (R$ {resumo.valorMensal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} / mês)
                        </h2>
                        {ehTrial && (
                            <p className={styles.statusTrial}>
                                Status: Período de Testes ({resumo.diasRestantesTrial} {resumo.diasRestantesTrial === 1 ? 'dia restante' : 'dias restantes'})
                            </p>
                        )}
                        {ehCancelada && (
                            <p className={styles.statusTrial} style={{ color: '#dc2626' }}>
                                Status: Assinatura Cancelada • Acesso garantido até{' '}
                                {resumo.cicloExpiraEm
                                    ? new Date(resumo.cicloExpiraEm).toLocaleDateString('pt-BR')
                                    : 'o término do ciclo'}{' '}
                                ({resumo.diasRestantesCiclo ?? 0} {resumo.diasRestantesCiclo === 1 ? 'dia restante' : 'dias restantes'})
                            </p>
                        )}
                    </div>
                    <span className={ehCancelada ? styles.badgeCancelada : styles.badgeEmDia}>
                        {ehCancelada ? <AlertTriangle size={14} /> : <CheckCircle2 size={14} aria-hidden="true" />}
                        {ehCancelada ? 'Cancelada' : 'Em dia'}
                    </span>
                </div>

                <div className={styles.gridConsumo}>
                    <div className={styles.boxConsumo}>
                        <div className={styles.consumoTopo}>
                            <p className={styles.labelConsumo}>Consumo de Pessoas Ativas</p>
                        </div>
                        <p className={styles.valorConsumo}>
                            {resumo.totalPessoas} de {resumo.limitePessoas === 99999 ? 'Ilimitadas' : resumo.limitePessoas} pessoas
                        </p>
                        <div className={styles.barraProgressoBg}>
                            <div
                                className={styles.barraProgressoFill}
                                style={{
                                    width: `${resumo.percentualPessoas}%`,
                                    background: resumo.percentualPessoas > 80 ? '#f59e0b' : 'var(--color-primary)'
                                }}
                            ></div>
                        </div>
                    </div>

                    {resumo.limiteCongregacoes > 0 ? (
                        <div className={styles.boxConsumo}>
                            <div className={styles.consumoTopo}>
                                <p className={styles.labelConsumo}>Congregações Vinculadas</p>
                            </div>
                            <p className={styles.valorConsumo}>
                                {resumo.totalCongregacoes} de {resumo.limiteCongregacoes} congregações
                            </p>
                            <div className={styles.barraProgressoBg}>
                                <div
                                    className={styles.barraProgressoFill}
                                    style={{
                                        width: `${resumo.percentualCongregacoes}%`,
                                        background: resumo.percentualCongregacoes > 80 ? '#f59e0b' : 'var(--color-primary)'
                                    }}
                                ></div>
                            </div>
                        </div>
                    ) : (
                        <div className={styles.boxBloqueado}>
                            <div className={styles.bloqueadoHeader}>
                                <Lock size={14} />
                                <span>Congregações Filhas</span>
                            </div>
                            <p className={styles.bloqueadoTexto}>
                                Exclusivo a partir do Plano Pro (até 2 congregações filhas inclusas).
                            </p>
                            <button
                                type="button"
                                onClick={() => setModalPlanoAberto(true)}
                                className={styles.btnUpgradeInline}
                            >
                                <span>Fazer upgrade para liberar filiais</span>
                                <ArrowUpRight size={14} />
                            </button>
                        </div>
                    )}
                </div>

                {resumo.ehMatriz && resumo.limiteCongregacoes > 0 && (
                    <CompartilharConviteCongregacao
                        codigo="DOMUS-DEMO"
                        nomeMatriz="Igreja Sede"
                    />
                )}

                <div className={styles.botoesAcao}>
                    <button
                        type="button"
                        onClick={() => setModalPlanoAberto(true)}
                        className={styles.btnPrimary}
                    >
                        <span>Alterar Plano</span>
                        <ArrowUpRight size={16} />
                    </button>
                    <button
                        type="button"
                        onClick={() => setModalCartaoAberto(true)}
                        className={styles.btnSecondary}
                    >
                        <CreditCard size={16} />
                        <span>Atualizar Cartão de Crédito</span>
                    </button>
                    {ehCancelada ? (
                        <button
                            type="button"
                            onClick={handleReativar}
                            className={styles.btnReativar}
                        >
                            <Sparkles size={16} />
                            <span>Reativar Assinatura</span>
                        </button>
                    ) : (
                        <button
                            type="button"
                            onClick={() => setModalCancelarAberto(true)}
                            className={styles.btnDanger}
                        >
                            <AlertOctagon size={16} />
                            <span>Cancelar Assinatura</span>
                        </button>
                    )}
                </div>
            </div>

            {modalPlanoAberto && (
                <ModalAlterarPlano
                    resumo={resumo}
                    planos={planos}
                    aoFechar={() => setModalPlanoAberto(false)}
                    aoSucesso={handleAtualizacaoSucesso}
                />
            )}

            {modalCartaoAberto && (
                <ModalAtualizarCartao
                    aoFechar={() => setModalCartaoAberto(false)}
                    aoSucesso={handleAtualizacaoSucesso}
                />
            )}

            {modalCancelarAberto && (
                <ModalCancelarAssinatura
                    aoFechar={() => setModalCancelarAberto(false)}
                    aoSucesso={handleAtualizacaoSucesso}
                />
            )}
        </div>
    )
}
