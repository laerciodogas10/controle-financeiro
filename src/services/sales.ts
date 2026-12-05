import { collection, getDocs, onSnapshot } from 'firebase/firestore'
import { didiGasDb, SALES_COLLECTION } from '../firebase'
import type { Sale } from '../types'

function startOfDay(date: Date) {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  return d
}

function endOfDay(date: Date) {
  const d = new Date(date)
  d.setHours(23, 59, 59, 999)
  return d
}

/**
 * Resolve a data de uma venda em qualquer formato que o Didi Gás use
 * (Timestamp do Firestore, segundos, string ISO, campo "data" alternativo, etc).
 */
function resolveSaleDate(sale: any): Date | null {
  if (sale.createdAt?.toDate) return sale.createdAt.toDate()
  if (sale.createdAt?.seconds) return new Date(sale.createdAt.seconds * 1000)
  if (sale.createdAt) return new Date(sale.createdAt)
  if (sale.data?.toDate) return sale.data.toDate()
  if (sale.data) return new Date(sale.data)
  return null
}

/**
 * Verifica se o documento é um registro de "baixa de fiado" (o Didi Gás cria
 * uma venda extra tipo PAGAMENTO FIADO quando você recebe um fiado). Esse
 * registro NÃO deve contar como lucro extra: o lucro da venda original (à
 * vista ou fiado) já foi contado no dia em que a venda aconteceu. Contar de
 * novo aqui duplicaria o lucro no dia em que a baixa foi dada.
 */
function isFiadoPaymentEntry(sale: any): boolean {
  if (sale.produtoNome && String(sale.produtoNome).toUpperCase().includes('PAGAMENTO FIADO')) {
    return true
  }
  if (Array.isArray(sale.items)) {
    return sale.items.some((item: any) =>
      item?.produtoNome && String(item.produtoNome).toUpperCase().includes('PAGAMENTO FIADO')
    )
  }
  return false
}

function summarize(snap: any, start: Date, end: Date) {
  let faturamento = 0
  let lucro = 0
  let qtdVendas = 0

  snap.forEach((doc: any) => {
    const sale = doc.data() as any
    if (sale.status === 'CANCELADO') return
    if (isFiadoPaymentEntry(sale)) return

    const saleDate = resolveSaleDate(sale)
    // Só descarta se a data existir E estiver claramente fora do dia.
    // Vendas sem data reconhecível não são descartadas aqui (evita perder
    // registros com campos de data em formatos inesperados).
    if (saleDate && (saleDate < start || saleDate > end)) return

    faturamento += Number(sale.total || sale.faturamento || sale.valor || 0)
    lucro += Number(sale.lucro || 0)
    qtdVendas += 1
  })

  return { faturamento, lucro, qtdVendas }
}

/**
 * Lê TODAS as vendas da coleção do Didi Gás (sem filtro de data no Firestore)
 * e filtra o dia no cliente. Isso evita o problema de vendas ficarem de fora
 * quando o campo createdAt não é um Timestamp "puro" (ex: string, formato
 * diferente), o que faz o Firestore excluir o documento silenciosamente de
 * uma query com where(">=") / where("<=").
 */
export async function getDailyProfit(date: Date = new Date()) {
  try {
    const start = startOfDay(date)
    const end = endOfDay(date)

    const snap = await getDocs(collection(didiGasDb, SALES_COLLECTION))
    return summarize(snap, start, end)
  } catch (err) {
    console.error("Erro ao carregar lucro diario:", err)
    return { faturamento: 0, lucro: 0, qtdVendas: 0 }
  }
}

/**
 * Escuta a coleção de vendas do Didi Gás em tempo real (sem filtro de data
 * no Firestore, pelo mesmo motivo do getDailyProfit) e chama o callback com
 * o resumo do dia sempre que houver mudança.
 * Retorna a função de unsubscribe (chame no cleanup do useEffect).
 */
export function subscribeDailyProfit(
  callback: (data: { faturamento: number; lucro: number; qtdVendas: number }) => void,
  date: Date = new Date()
) {
  const start = startOfDay(date)
  const end = endOfDay(date)

  return onSnapshot(
    collection(didiGasDb, SALES_COLLECTION),
    (snap) => {
      const result = summarize(snap, start, end)
      callback(result)
    },
    (err) => {
      console.error('Erro no listener de vendas do Didi Gas:', err)
    }
  )
}

export type DailyProfit = {
  faturamento: number
  lucro: number
  qtdVendas: number
  /** Horário da última venda do dia (usado como data da receita automática) */
  ultimaVenda: Date | null
}

function dayKey(date: Date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/**
 * Agrupa as vendas dos últimos `dias` dias (incluindo hoje) por dia.
 * Vendas sem data reconhecível contam para hoje (mesmo comportamento antigo).
 */
function summarizeByDay(snap: any, dias: number): Map<string, DailyProfit> {
  const hoje = new Date()
  const inicio = startOfDay(hoje)
  inicio.setDate(inicio.getDate() - (dias - 1))
  const fim = endOfDay(hoje)

  const porDia = new Map<string, DailyProfit>()
  snap.forEach((doc: any) => {
    const sale = doc.data() as any
    if (sale.status === 'CANCELADO') return
    if (isFiadoPaymentEntry(sale)) return

    const saleDate = resolveSaleDate(sale)
    const valida = saleDate && !isNaN(saleDate.getTime())
    if (valida && (saleDate! < inicio || saleDate! > fim)) return

    const key = dayKey(valida ? saleDate! : hoje)
    const atual = porDia.get(key) || { faturamento: 0, lucro: 0, qtdVendas: 0, ultimaVenda: null }
    atual.faturamento += Number(sale.total || sale.faturamento || sale.valor || 0)
    atual.lucro += Number(sale.lucro || 0)
    atual.qtdVendas += 1
    if (valida && (!atual.ultimaVenda || saleDate! > atual.ultimaVenda)) atual.ultimaVenda = saleDate!
    porDia.set(key, atual)
  })
  return porDia
}

/**
 * Escuta as vendas do Didi Gás e entrega o resumo de cada um dos últimos
 * `dias` dias. Serve para preencher os dias em que o app de finanças não foi
 * aberto (antes só o dia de hoje era sincronizado, e só com o app aberto).
 * A chave do Map é "AAAA-MM-DD".
 */
export function subscribeRecentDailyProfits(
  callback: (porDia: Map<string, DailyProfit>) => void,
  dias = 7
) {
  return onSnapshot(
    collection(didiGasDb, SALES_COLLECTION),
    (snap) => callback(summarizeByDay(snap, dias)),
    (err) => console.error('Erro no listener de vendas do Didi Gas:', err)
  )
}
