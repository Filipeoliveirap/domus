# Spec de Design: Cobrança de Assinatura SaaS Domus v2

**Data:** 2026-10-14  
**Status:** Aprovado no Gate 1  
**Módulos Afetados:** `backend` (Igreja, Pagamento, Assinatura, Relatórios), `frontend` (Landing Page, Checkout, Configurações de Assinatura, Planos)

---

## 1. Visão Geral e Modelo de Precificação

O SaaS Domus adota modelo de precificação acessível focado na realidade de igrejas evangélicas brasileiras (onde mais de 70% das congregações possuem até 70 membros):

### 1.1. Catálogo Oficial de Planos

| Plano | Valor Mensal | Limite Pessoas | Congregações Filhas | Features Habilitadas |
|---|---|---|---|---|
| **BÁSICO** | **R$ 49,00** | Até 50 pessoas | 0 (sem congregações) | Membros, Visitantes, Células, Ministérios/Escalas, Cultos/Eventos, Dízimos/Ofertas básicos |
| **PRO** (Carro-chefe) | **R$ 129,00** | Até 200 pessoas | Até 2 congregações inclusas | Tudo do Básico + Contas a Pagar + Checkout de Eventos + Feed Social + Balancete Anual + Campos Personalizados |
| **PRO_PLUS** | **R$ 249,00** | Até 600 pessoas | Até 5 congregações inclusas | Tudo do Pro + Balancete Consolidado Matriz/Filhas |
| **ENTERPRISE** | **R$ 449,00** | 99.999 (Ilimitado) | 9.999 (Ilimitado) | Todas as features + Suporte prioritário |

---

## 2. Regras de Negócio e Guardrails

1. **Isolamento de Tenant**:
   - `igreja_id` nunca trafega no frontend; sempre extraído do JWT via `SecurityContext`.
2. **Gatilhos de Upgrade Naturais**:
   - Igreja precisa de contas a pagar (despesas), vender eventos online, balancete contábil ou abrir filial -> migração direta para plano PRO.
3. **Validação de Downgrade Rígida**:
   - Downgrade para plano inferior é bloqueado com HTTP 409 se:
     - Total de pessoas ativas > limite do novo plano.
     - Total de congregações filhas ativas > limite do novo plano.
4. **Ciclo de Cobrança e Trial**:
   - Trial de 14 dias com cartão de crédito via Mercado Pago preapproval.
   - Status da assinatura: `TRIAL`, `ATIVA`, `PAUSADA` (inadimplente), `CANCELADA`.

---

## 3. Contratos de API Backend

### 3.1. `GET /api/igrejas/minha/assinatura`
Retorna resumo completo da assinatura da igreja autenticada:
```json
{
  "plano": "PRO",
  "nomePlano": "Pro",
  "valorMensal": 129.00,
  "status": "TRIAL",
  "diasRestantesTrial": 11,
  "totalPessoas": 142,
  "limitePessoas": 200,
  "percentualPessoas": 71,
  "totalCongregacoes": 1,
  "limiteCongregacoes": 2,
  "percentualCongregacoes": 50,
  "ultimosQuatroDigitosCartao": "4242",
  "bandeiraCartao": "visa",
  "ehMatriz": true
}
```

### 3.2. `POST /api/igrejas/minha/assinatura/alterar-plano`
Request:
```json
{
  "novoPlano": "PRO_PLUS"
}
```
Regras:
- Valida se `totalPessoas <= novoPlano.limitePessoas` e `totalCongregacoes <= novoPlano.limiteCongregacoes`.
- Atualiza `transaction_amount` no Mercado Pago via `PUT /preapproval/{id}`.
- Atualiza campo `plano` na tabela `igreja`.

### 3.3. `PUT /api/igrejas/minha/assinatura/cartao`
Request:
```json
{
  "cardTokenId": "tok_xxxx"
}
```
Regras:
- Atualiza `card_id` / token no Mercado Pago preapproval.

### 3.4. `POST /api/igrejas/minha/assinatura/cancelar`
Regras:
- Cancela assinatura no Mercado Pago (`status: cancelled`).
- Agenda alteração no banco e preserva acesso até fim do período pago.

---

## 4. Frontend: Telas e Componentes

1. **Landing Page & Catálogo (`TabelaPlanos.tsx` e `plano.service.ts`)**:
   - Exibir R$ 49 (Básico), R$ 129 (Pro), R$ 249 (Pro+), R$ 449 (Enterprise).
   - Destacar itens inclusos no Básico: Células, Ministérios, Eventos, Dízimos.
2. **Painel de Assinatura (`/configuracoes/assinatura/page.tsx`)**:
   - Consumo dinâmico de `GET /api/igrejas/minha/assinatura` via TanStack Query.
   - Barras de progresso com alerta visual >80% de consumo.
   - Modais interativos com visual Domus Craft:
     - Modal de Alteração de Plano com comparativo e cálculo de limites.
     - Modal de Atualização de Cartão integrado com tokenizer Mercado Pago.
     - Modal de Confirmação de Cancelamento.

---

## 5. Estratégia de Testes

- **Unitários Backend**:
  - `PlanoAssinaturaTest`: validação de limites, preços e features de cada plano.
  - `AssinaturaServiceTest`: upgrade permitido, downgrade bloqueado por excesso de pessoas/filhas, atualização de cartão.
- **Integração / Webhook**:
  - `AssinaturaWebhookControllerTest`: eventos `authorized`, `paused`, `cancelled`.
- **Frontend (Vitest)**:
  - `TabelaPlanos.test.tsx`: renderização dos 4 planos com novos preços e textos.
  - `ConfigAssinaturaPage.test.tsx`: consumo da API, estados de loading, bloqueio e disparo de modais.
