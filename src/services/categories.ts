import { resolveIconKey } from '../components/CategoryIcon'
import type { Conta } from '../types'

export interface SubcategoryItem {
  id: string
  label: string
  /** Texto fixo que explica a subcategoria (aparece como dica ao escolher) */
  descricao?: string
}

export interface CategoryItem {
  id: string
  label: string
  // Chave do ícone (ver components/CategoryIcon.tsx). Categorias antigas
  // podem ter um emoji aqui; ele é convertido ao ler.
  emoji: string
  subcategorias?: SubcategoryItem[]
}

function migrateIcons(list: CategoryItem[]): CategoryItem[] {
  return list.map((c) => ({ ...c, emoji: resolveIconKey(c.emoji) }))
}

// Categorias de DESPESAS
export const DEFAULT_CATEGORIES: CategoryItem[] = [
  { id: 'mercado', label: 'Mercado', emoji: 'mercado' },
  { id: 'energia', label: 'Energia', emoji: 'energia' },
  { id: 'agua', label: 'Água', emoji: 'agua' },
  { id: 'gasolina', label: 'Gasolina', emoji: 'gasolina' },
  { id: 'outros', label: 'Outros', emoji: 'outros' },
]

// Categorias de RECEITAS
export const DEFAULT_REVENUE_CATEGORIES: CategoryItem[] = [
  { id: 'venda_gas', label: 'Venda de Gás', emoji: 'fogo' },
  { id: 'servico', label: 'Serviço', emoji: 'servico' },
  { id: 'transferencia', label: 'Transferência', emoji: 'dinheiro' },
  { id: 'outros_receita', label: 'Outros', emoji: 'receita' },
]

// Categorias do DIDI GÁS (empresa)
export const DEFAULT_DIDI_CATEGORIES: CategoryItem[] = [
  { id: 'didi_compra_gas', label: 'Compra de Gás', emoji: 'fogo' },
  { id: 'didi_combustivel', label: 'Combustível', emoji: 'gasolina' },
  { id: 'didi_funcionario', label: 'Funcionário', emoji: 'pessoa' },
  { id: 'didi_manutencao', label: 'Manutenção', emoji: 'servico' },
  { id: 'didi_outros', label: 'Outros', emoji: 'outros' },
]

export const DEFAULT_DIDI_REVENUE_CATEGORIES: CategoryItem[] = [
  { id: 'venda_gas', label: 'Venda de Gás', emoji: 'fogo' },
  { id: 'didi_outros_receita', label: 'Outros', emoji: 'receita' },
]

// Pessoal mantém as chaves antigas, para não perder o que já foi configurado
const STORAGE_KEYS: Record<Conta, { despesa: string; receita: string }> = {
  pessoal: { despesa: 'user_categories', receita: 'user_revenue_categories' },
  didi_gas: { despesa: 'user_categories_didi_gas', receita: 'user_revenue_categories_didi_gas' },
}

const DEFAULTS: Record<Conta, { despesa: CategoryItem[]; receita: CategoryItem[] }> = {
  pessoal: { despesa: DEFAULT_CATEGORIES, receita: DEFAULT_REVENUE_CATEGORIES },
  didi_gas: { despesa: DEFAULT_DIDI_CATEGORIES, receita: DEFAULT_DIDI_REVENUE_CATEGORIES },
}

export function getCategoriesFor(conta: Conta, tipo: 'despesa' | 'receita'): CategoryItem[] {
  const data = localStorage.getItem(STORAGE_KEYS[conta][tipo])
  if (data) {
    try {
      return migrateIcons(JSON.parse(data))
    } catch (e) {
      console.error('Erro ao ler categorias:', e)
    }
  }
  return DEFAULTS[conta][tipo]
}

export function saveCategoriesFor(conta: Conta, tipo: 'despesa' | 'receita', categories: CategoryItem[]) {
  localStorage.setItem(STORAGE_KEYS[conta][tipo], JSON.stringify(categories))
}

export function getStoredCategories(): CategoryItem[] {
  return getCategoriesFor('pessoal', 'despesa')
}

export function saveCategories(categories: CategoryItem[]) {
  saveCategoriesFor('pessoal', 'despesa', categories)
}

export function getStoredRevenueCategories(): CategoryItem[] {
  return getCategoriesFor('pessoal', 'receita')
}

export function saveRevenueCategories(categories: CategoryItem[]) {
  saveCategoriesFor('pessoal', 'receita', categories)
}

/**
 * Procura uma categoria pelo id, primeiro na conta indicada e depois na outra
 * (assim o histórico e os gráficos acham o nome/ícone de qualquer lançamento).
 */
export function findCategory(catId: string, tipo: 'despesa' | 'receita', conta: Conta = 'pessoal'): CategoryItem | undefined {
  const ordem: Conta[] = conta === 'pessoal' ? ['pessoal', 'didi_gas'] : ['didi_gas', 'pessoal']
  const id = catId?.toLowerCase()
  for (const c of ordem) {
    const found = getCategoriesFor(c, tipo).find((x) => x.id === catId || x.id === id)
    if (found) return found
  }
  return undefined
}

// ─── Descrições mais usadas por categoria ─────────────────────────────────────

const DESC_STORAGE_KEY = 'desc_freq'
const MAX_SUGGESTIONS = 5 // máximo de sugestões por categoria

interface DescFreq {
  [categoriaId: string]: { text: string; count: number }[]
}

export function getDescSuggestions(categoriaId: string): string[] {
  try {
    const raw = localStorage.getItem(DESC_STORAGE_KEY)
    if (!raw) return []
    const data: DescFreq = JSON.parse(raw)
    const list = data[categoriaId] || []
    // Ordena por frequência decrescente
    return list
      .sort((a, b) => b.count - a.count)
      .slice(0, MAX_SUGGESTIONS)
      .map((d) => d.text)
  } catch {
    return []
  }
}

export function recordDescUsage(categoriaId: string, text: string) {
  if (!text.trim()) return
  try {
    const raw = localStorage.getItem(DESC_STORAGE_KEY)
    const data: DescFreq = raw ? JSON.parse(raw) : {}
    const list = data[categoriaId] || []
    const existing = list.find((d) => d.text.toLowerCase() === text.trim().toLowerCase())
    if (existing) {
      existing.count += 1
    } else {
      list.push({ text: text.trim(), count: 1 })
    }
    // Mantém só os top MAX_SUGGESTIONS para não crescer infinitamente
    list.sort((a, b) => b.count - a.count)
    data[categoriaId] = list.slice(0, MAX_SUGGESTIONS * 2)
    localStorage.setItem(DESC_STORAGE_KEY, JSON.stringify(data))
  } catch {
    // ignora erros de localStorage
  }
}
