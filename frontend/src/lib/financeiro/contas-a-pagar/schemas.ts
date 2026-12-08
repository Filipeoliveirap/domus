import { z } from 'zod'

// ─── Recorrência ─────────────────────────────────────────────────────────────

export const recorrenciaSchema = z.object({
  tipo: z.enum([
    'SEM_RECORRENCIA',
    'SEMANAL',
    'QUINZENAL',
    'MENSAL',
    'BIMESTRAL',
    'TRIMESTRAL',
    'SEMESTRAL',
    'ANUAL',
  ]),
  parcelaAtual: z
    .preprocess(
      (v) => (v === '' || v === undefined || v === null || Number.isNaN(Number(v)) ? undefined : Number(v)),
      z.number().int().positive().optional(),
    )
    .optional(),
  totalParcelas: z
    .preprocess(
      (v) => (v === '' || v === undefined || v === null || Number.isNaN(Number(v)) ? undefined : Number(v)),
      z.number().int().positive().optional(),
    )
    .optional(),
})

// ─── Beneficiário ────────────────────────────────────────────────────────────

export const beneficiarioSchema = z
  .object({
    pessoaId: z.string().nullable(),
    texto: z.string().max(255).nullable(),
  })
  .refine(
    (b) => b.pessoaId !== null || (b.texto !== null && b.texto.trim().length > 0),
    { message: 'Selecione uma pessoa ou digite um nome.', path: ['texto'] },
  )

// ─── Conta (formulário) ──────────────────────────────────────────────────────

export const contaSchema = z.object({
  descricao: z.string().max(255).optional(),
  valor: z
    .preprocess(
      (v) => (typeof v === 'number' ? v.toFixed(2) : v === null || v === undefined ? '' : String(v)),
      z.string().min(1, 'Valor é obrigatório'),
    )
    .refine((v) => parseFloat(v) > 0, 'Valor deve ser maior que zero'),
  vencimento: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Data de vencimento inválida'),
  beneficiario: beneficiarioSchema,
  categoriaId: z.string().optional().nullable(),
  competencia: z.string().optional().nullable(),
  recorrencia: recorrenciaSchema,
  observacoes: z.string().max(1000).optional(),
  anexoId: z.string().nullable().optional(),
})

export type ContaFormValues = z.infer<typeof contaSchema>

// ─── Pagamento ──────────────────────────────────────────────────────────────

export const pagamentoSchema = z.object({
  valor: z
    .preprocess(
      (v) => (typeof v === 'number' ? v.toFixed(2) : v === null || v === undefined ? '' : String(v)),
      z.string().min(1, 'Valor é obrigatório'),
    )
    .refine((v) => parseFloat(v) > 0, 'Valor deve ser maior que zero'),
  data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data inválida'),
  meioPagamento: z.enum([
    'PIX',
    'DINHEIRO',
    'TRANSFERENCIA',
    'BOLETO',
    'CARTAO_CREDITO',
    'CARTAO_DEBITO',
    'OUTRO',
  ]),
  observacao: z.string().max(500).optional(),
})

export type PagamentoFormValues = z.infer<typeof pagamentoSchema>
