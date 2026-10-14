'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
    Sparkles,
    Users,
    Calendar,
    DollarSign,
    Check,
    CheckCircle2,
    ArrowRight
} from 'lucide-react';
import { buscarPlanosServidor, PlanoServidor } from '@/services/plano.service';
import styles from './LandingPage.module.css';

const PLANOS_DEFAULT = [
    {
        id: 'BASICO',
        nome: 'Básico',
        preco: '49,00',
        pessoas: 'Até 50 pessoas ativas',
        cgs: '0 congregações (Solo)',
        recursos: [
            'Todas as funcionalidades liberadas',
            'Membros, Células e Famílias',
            'Contas a Pagar & Dízimos',
            'Gestão de Cultos & Inscrições',
            'Balancete Anual Contábil (12 meses)',
            'Feed Social da Comunidade'
        ],
    },
    {
        id: 'PRO',
        nome: 'Pro',
        preco: '129,00',
        pessoas: 'Até 200 pessoas ativas',
        cgs: 'Até 2 congregações filhas',
        recursos: [
            'Todas as funcionalidades liberadas',
            'Até 200 pessoas ativas',
            'Até 2 congregações filhas inclusas',
            'Código de convite rápido para filiais',
            'Cobrança de Eventos (PIX/Cartão)',
            'Balancete Próprio & Consolidado',
            'Campos Personalizados'
        ],
        popular: true,
    },
    {
        id: 'PRO_PLUS',
        nome: 'Pro+',
        preco: '249,00',
        pessoas: 'Até 600 pessoas ativas',
        cgs: 'Até 5 congregações filhas',
        recursos: [
            'Todas as funcionalidades liberadas',
            'Até 600 pessoas ativas',
            'Até 5 congregações filhas inclusas',
            'Gestão multi-igreja integrada',
            'Relatórios Contábeis Avançados',
            'Código de convite para filiais',
            'Suporte prioritário'
        ],
    },
    {
        id: 'ENTERPRISE',
        nome: 'Enterprise',
        preco: '449,00',
        pessoas: 'Pessoas ilimitadas',
        cgs: 'Congregações ilimitadas',
        recursos: [
            'Todas as funcionalidades liberadas',
            'Pessoas e membros ilimitados',
            'Congregações e filiais ilimitadas',
            'Balancetes Consolidados e Matriz',
            'Cobrança de Eventos com Taxas Otimizadas',
            'Treinamento & Onboarding dedicado',
            'Gerente de conta e SLA garantido'
        ],
    },
];

export default function LandingPage() {
    const [planosServidor, setPlanosServidor] = useState<PlanoServidor[]>([]);

    useEffect(() => {
        buscarPlanosServidor()
            .then(setPlanosServidor)
            .catch(() => undefined);
    }, []);

    const listaPlanos = PLANOS_DEFAULT.map((p) => {
        const doServidor = planosServidor.find((s) => s.id === p.id);
        if (!doServidor) return p;

        return {
            ...p,
            nome: doServidor.nomeExibicao,
            preco: doServidor.valorMensal.toLocaleString('pt-BR', { minimumFractionDigits: 2 }),
            pessoas: doServidor.limitePessoas === 99999 ? 'Pessoas ilimitadas' : `Até ${doServidor.limitePessoas} pessoas ativas`,
            cgs: doServidor.limiteCongregacoes === 0 ? '0 congregações (Solo)' : doServidor.limiteCongregacoes === 9999 ? 'Congregações ilimitadas' : `Até ${doServidor.limiteCongregacoes} congregações filhas`,
        };
    });

    const basico = planosServidor.find(s => s.id === 'BASICO');
    const pro = planosServidor.find(s => s.id === 'PRO');
    const proPlus = planosServidor.find(s => s.id === 'PRO_PLUS');

    return (
        <div className={styles.page}>
            {/* Header */}
            <header className={styles.header}>
                <nav className={styles.navContainer}>
                    <Link href="/" className={styles.logo}>
                        <Image
                            src="/images/logo2.png"
                            alt="Domus"
                            width={24}
                            height={38}
                            priority
                            className={styles.logoImg}
                        />
                        <span className={styles.logoText}>Domus</span>
                    </Link>
                    <div className={styles.navLinks}>
                        <a href="#recursos" className={styles.navLink}>Funcionalidades</a>
                        <a href="#planos" className={styles.navLink}>Preços</a>
                        <Link href="/login" className={styles.btnAcessar}>
                            Acessar minha conta
                        </Link>
                    </div>
                </nav>
            </header>

            <main>
                {/* Hero */}
                <section className={styles.heroSection}>
                    <div className={styles.heroContainer}>
                        <div>
                            <div className={styles.heroBadge}>
                                <Sparkles size={14} aria-hidden="true" />
                                <span>Gestão Eclesial Moderna</span>
                            </div>
                            <h1 className={styles.heroTitle}>
                                Domus: <span className={styles.heroTitleItalic}>tecnologia</span> a serviço da fé.
                            </h1>
                            <p className={styles.heroSubtitle}>
                                Gerencie sua igreja com a serenidade de um sistema desenhado para servir. Membros, eventos e finanças em um único lugar.
                            </p>
                            <div className={styles.heroCtas}>
                                <Link href="/cadastro?plano=PRO" className={styles.btnPrimary}>
                                    Cadastrar minha igreja
                                </Link>
                                <a href="#planos" className={styles.btnSecondary}>
                                    Ver planos
                                </a>
                            </div>
                        </div>

                        <div>
                            <div className={styles.metricCard}>
                                <div className={styles.metricHeader}>
                                    <h3 className={styles.metricTitulo}>Resumo da Igreja</h3>
                                    <span className={styles.metricBadge}>Ao vivo</span>
                                </div>
                                <p className={styles.metricValor}>
                                    142 Membros
                                </p>
                                <div className={styles.metricFooter}>
                                    <CheckCircle2 size={16} aria-hidden="true" />
                                    <span>Financeiro em dia</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Features Grid */}
                <section id="recursos" className={styles.section}>
                    <div className={styles.sectionHeader}>
                        <h2 className={styles.sectionTitle}>Funcionalidades desenhadas para servir</h2>
                        <p className={styles.sectionSubtitle}>
                            Acreditamos que a gestão não deve ser um fardo, mas uma ferramenta para ampliar o alcance da sua missão.
                        </p>
                    </div>

                    <div className={styles.bentoGrid}>
                        <div className={styles.bentoLarge}>
                            <div className={styles.cardIcon}>
                                <Users size={24} aria-hidden="true" />
                            </div>
                            <h3>Gestão de Membros & Células</h3>
                            <p className={styles.sectionSubtitle}>
                                Acompanhe a jornada de cada pessoa na sua comunidade com ficha cadastral, histórico de batismo e organização de células.
                            </p>
                        </div>
                        <div className={styles.bentoCard}>
                            <div className={styles.cardIcon}>
                                <Calendar size={24} aria-hidden="true" />
                            </div>
                            <h3>Eventos & Escalas</h3>
                            <p className={styles.sectionSubtitle}>
                                Organize cultos, conferências e inscrições de forma simples e intuitiva.
                            </p>
                        </div>
                        <div className={styles.bentoCard}>
                            <div className={styles.cardIcon}>
                                <DollarSign size={24} aria-hidden="true" />
                            </div>
                            <h3>Finanças Transparentes</h3>
                            <p className={styles.sectionSubtitle}>
                                Controle entradas, saídas e relatórios para tesouraria com segurança.
                            </p>
                        </div>
                    </div>
                </section>

                {/* Planos Section */}
                <section id="planos" className={styles.section}>
                    <div className={styles.sectionHeader}>
                        <h2 className={styles.sectionTitle}>Escolha o plano ideal para a sua comunidade</h2>
                        <p className={styles.sectionSubtitle}>
                            Todas as modalidades contam com 14 dias de teste gratuito sem cobrança imediata.
                        </p>
                    </div>

                    <div className={styles.plansGrid}>
                        {listaPlanos.map((p) => (
                            <div
                                key={p.id}
                                className={`${styles.planCard} ${p.popular ? styles.planCardPopular : ''}`}
                            >
                                {p.popular && <span className={styles.badgePopular}>Mais Escolhido</span>}
                                <div>
                                    <h3 className={styles.planName}>{p.nome}</h3>
                                    <p className={styles.planDesc}>{p.pessoas} • {p.cgs}</p>
                                    <div className={styles.planPrice}>
                                        R$ {p.preco}<span className={styles.planPeriod}>/mês</span>
                                    </div>
                                    <ul className={styles.planList}>
                                        {p.recursos.map((rec, i) => (
                                            <li key={i} className={styles.planItem}>
                                                <span className={styles.checkIcon}>
                                                    <Check size={14} aria-hidden="true" />
                                                </span>{' '}
                                                {rec}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                                <Link
                                    href={`/cadastro?plano=${p.id}`}
                                    className={p.popular ? styles.btnPrimary : styles.btnSecondary}
                                >
                                    <span>Testar 14 dias grátis</span>
                                </Link>
                            </div>
                        ))}
                    </div>

                    {/* Matriz Comparativa */}
                    <div className={styles.tableWrapper}>
                        <h3 className={styles.sectionTitle} style={{ fontSize: '1.5rem', marginBottom: '1.5rem' }}>
                            Matriz Refinada de Recursos
                        </h3>
                        <table className={styles.table}>
                            <thead>
                                <tr>
                                    <th>Recurso / Capacidade</th>
                                    <th>Básico</th>
                                    <th>Pro</th>
                                    <th>Pro+</th>
                                    <th>Enterprise</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr>
                                    <td>Pessoas Ativas</td>
                                    <td>Até {basico?.limitePessoas ?? 50}</td>
                                    <td>Até {pro?.limitePessoas ?? 200}</td>
                                    <td>Até {proPlus?.limitePessoas ?? 600}</td>
                                    <td>Ilimitado</td>
                                </tr>
                                <tr>
                                    <td>Congregações Filhas</td>
                                    <td>0 (Solo)</td>
                                    <td>Até {pro?.limiteCongregacoes ?? 2}</td>
                                    <td>Até {proPlus?.limiteCongregacoes ?? 5}</td>
                                    <td>Ilimitado</td>
                                </tr>
                                <tr>
                                    <td>Membros, Células e Famílias</td>
                                    <td className={styles.tableCheck}><Check size={18} /></td>
                                    <td className={styles.tableCheck}><Check size={18} /></td>
                                    <td className={styles.tableCheck}><Check size={18} /></td>
                                    <td className={styles.tableCheck}><Check size={18} /></td>
                                </tr>
                                <tr>
                                    <td>Ministérios & Escalas de Voluntários</td>
                                    <td className={styles.tableCheck}><Check size={18} /></td>
                                    <td className={styles.tableCheck}><Check size={18} /></td>
                                    <td className={styles.tableCheck}><Check size={18} /></td>
                                    <td className={styles.tableCheck}><Check size={18} /></td>
                                </tr>
                                <tr>
                                    <td>Gestão de Cultos & Eventos</td>
                                    <td className={styles.tableCheck}><Check size={18} /></td>
                                    <td className={styles.tableCheck}><Check size={18} /></td>
                                    <td className={styles.tableCheck}><Check size={18} /></td>
                                    <td className={styles.tableCheck}><Check size={18} /></td>
                                </tr>
                                <tr>
                                    <td>Dízimos & Ofertas Básicos</td>
                                    <td className={styles.tableCheck}><Check size={18} /></td>
                                    <td className={styles.tableCheck}><Check size={18} /></td>
                                    <td className={styles.tableCheck}><Check size={18} /></td>
                                    <td className={styles.tableCheck}><Check size={18} /></td>
                                </tr>
                                <tr>
                                    <td>Contas a Pagar & Despesas</td>
                                    <td className={styles.tableCheck}><Check size={18} /></td>
                                    <td className={styles.tableCheck}><Check size={18} /></td>
                                    <td className={styles.tableCheck}><Check size={18} /></td>
                                    <td className={styles.tableCheck}><Check size={18} /></td>
                                </tr>
                                <tr>
                                    <td>Cobrança de Eventos (PIX/Cartão)</td>
                                    <td className={styles.tableCheck}><Check size={18} /></td>
                                    <td className={styles.tableCheck}><Check size={18} /></td>
                                    <td className={styles.tableCheck}><Check size={18} /></td>
                                    <td className={styles.tableCheck}><Check size={18} /></td>
                                </tr>
                                <tr>
                                    <td>Mural & Feed Social</td>
                                    <td className={styles.tableCheck}><Check size={18} /></td>
                                    <td className={styles.tableCheck}><Check size={18} /></td>
                                    <td className={styles.tableCheck}><Check size={18} /></td>
                                    <td className={styles.tableCheck}><Check size={18} /></td>
                                </tr>
                                <tr>
                                    <td>Balancete Anual (Próprio & Consolidado)</td>
                                    <td className={styles.tableCheck}><Check size={18} /></td>
                                    <td className={styles.tableCheck}><Check size={18} /></td>
                                    <td className={styles.tableCheck}><Check size={18} /></td>
                                    <td className={styles.tableCheck}><Check size={18} /></td>
                                </tr>
                                <tr>
                                    <td>Campos Personalizados</td>
                                    <td className={styles.tableCheck}><Check size={18} /></td>
                                    <td className={styles.tableCheck}><Check size={18} /></td>
                                    <td className={styles.tableCheck}><Check size={18} /></td>
                                    <td className={styles.tableCheck}><Check size={18} /></td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </section>
            </main>

            {/* Footer */}
            <footer className={styles.footer}>
                <div className={styles.footerContainer}>
                    <div>
                        <div className={styles.logo}>
                            <Image
                                src="/images/logo2.png"
                                alt="Domus"
                                width={24}
                                height={32}
                                className={styles.footerLogo}
                            />
                            <span className={styles.logoText}>Domus</span>
                        </div>
                        <p className={styles.sectionSubtitle} style={{ marginTop: '0.5rem' }}>
                            Tecnologia a serviço da fé.
                        </p>
                    </div>
                </div>
                <div className={styles.footerCopy}>
                    © 2026 Domus Tecnologia Eclesial. Todos os direitos reservados.
                </div>
            </footer>
        </div>
    );
}
