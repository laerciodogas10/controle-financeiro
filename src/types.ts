import { Timestamp } from 'firebase/firestore'

// Espelha o formato usado no Didi Gás (sales.ts)
export interface Sale {
  id?: string
  total: number
  custoTotal: number
  lucro: number
  formaPagto: string
  status: 'ATIVO' | 'CANCELADO' | 'LIQUIDADO'
  createdAt?: Timestamp | Date
}

/** Para qual "conta" vai o lançamento: finanças pessoais ou da empresa */
export type Conta = 'pessoal' | 'didi_gas'

export const CONTAS: { id: Conta; label: string }[] = [
  { id: 'pessoal', label: 'Pessoal' },
  { id: 'didi_gas', label: 'Didi Gás' },
]

export type ExpenseCategory =
  | 'mercado'
  | 'energia'
  | 'agua'
  | 'gasolina'
  | 'outros'
  | string

export interface Expense {
  id?: string
  categoria: ExpenseCategory
  valor: number
  descricao?: string
  conta?: Conta
  subcategoria?: string
  subcategoriaNome?: string
  origem: 'app' | 'whatsapp' | 'claude'
  createdAt?: Timestamp | Date
}

export interface Revenue {
  id?: string
  categoria: string
  valor: number
  descricao?: string
  conta?: Conta
  subcategoria?: string
  subcategoriaNome?: string
  origem: 'app' | 'auto'
  createdAt?: Timestamp | Date
}

// Tipo unificado para o histórico
export interface TransactionItem {
  id: string
  tipo: 'receita' | 'despesa'
  categoria: string
  valor: number
  descricao?: string
  conta: Conta
  subcategoriaNome?: string
  createdAt?: any
}

/**
 * Descobre a conta de um lançamento. Registros antigos (sem o campo) contam
 * como Pessoal, exceto o lucro automático do Didi Gás, que é da empresa.
 */
export function contaDoLancamento(item: { conta?: Conta; categoria?: string; origem?: string; id?: string }): Conta {
  if (item.conta === 'pessoal' || item.conta === 'didi_gas') return item.conta
  if (item.origem === 'auto' || item.id?.startsWith('auto_venda_gas_')) return 'didi_gas'
  return 'pessoal'
}
