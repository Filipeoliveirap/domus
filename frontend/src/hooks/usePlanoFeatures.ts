'use client'

import { useQuery } from '@tanstack/react-query'
import { obterResumoAssinatura } from '@/services/assinatura.service'

export function usePlanoFeatures(featuresHabilitadasProp?: string[]) {
    const { data: resumo } = useQuery({
        queryKey: ['assinatura-resumo'],
        queryFn: obterResumoAssinatura,
        staleTime: 1000 * 60 * 5,
        retry: false,
    })

    const temFeature = (feature: string): boolean => {
        // Se fornecido explicitamente como prop (ex.: em testes ou SSR)
        if (featuresHabilitadasProp && featuresHabilitadasProp.length > 0) {
            return featuresHabilitadasProp.includes(feature);
        }

        // Se ainda não carregou os dados do plano, assume liberado para não piscar tela
        if (!resumo) {
            return true;
        }

        // No Plano Básico, as 5 features premium são bloqueadas
        if (resumo.plano === 'BASICO') {
            const featuresBloqueadas = [
                'CONTAS_A_PAGAR',
                'CHECKOUT_EVENTO',
                'FEED_SOCIAL',
                'RELATORIOS_AVANCADOS',
                'CAMPOS_PERSONALIZADOS'
            ];
            return !featuresBloqueadas.includes(feature);
        }

        // Pro, Pro+ e Enterprise possuem todas as features liberadas
        return true;
    };

    return {
        temFeature,
        plano: resumo?.plano,
        statusAssinatura: resumo?.status,
    };
}
