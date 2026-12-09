import {
  collection,
  addDoc,
  getDocs,
  doc,
  setDoc,
  getDoc,
  Timestamp,
  onSnapshot,
} from 'firebase/firestore'
import { db, REVENUES_COLLECTION } from '../firebase'
import type { Conta, Revenue } from '../types'

function dateKey(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export async function syncDailyRevenue(lucro: number, quantidadeVendas: number, date = new Date()) {
  if (lucro <= 0 || quantidadeVendas <= 0) return

  const key = dateKey(date)
  const ref = doc(db, REVENUES_COLLECTION, `auto_venda_gas_${key}`)
  const descricao = `Didi Gás - Lucro do dia (${quantidadeVendas} vendas)`

  // Evita regravar (e mexer no horário) quando nada mudou desde a última vez
  const atual = await getDoc(ref)
  if (atual.exists()) {
    const d = atual.data() as any
    if (d.valor === lucro && d.descricao === descricao && d.conta === 'didi_gas') return
  }

  await setDoc(ref, {
    categoria: 'venda_gas',
    valor: lucro,
    descricao,
    conta: 'didi_gas',
    origem: 'auto',
    createdAt: Timestamp.fromDate(date),
  })
}

export async function addRevenue(
  categoria: string,
  valor: number,
  descricao: string,
  customDate?: Date,
  extra: { conta?: Conta; subcategoria?: string; subcategoriaNome?: string } = {}
) {
  const safeDate =
    customDate && customDate instanceof Date && !isNaN(customDate.getTime())
      ? customDate
      : new Date()

  await addDoc(collection(db, REVENUES_COLLECTION), {
    categoria: categoria || 'outros',
    valor,
    descricao: descricao || '',
    conta: extra.conta || 'pessoal',
    ...(extra.subcategoria ? { subcategoria: extra.subcategoria, subcategoriaNome: extra.subcategoriaNome || '' } : {}),
    origem: 'app',
    createdAt: Timestamp.fromDate(safeDate),
  })
}

export async function getAllRevenues(): Promise<Revenue[]> {
  try {
    const snap = await getDocs(collection(db, REVENUES_COLLECTION))
    const revenues: Revenue[] = []
    snap.docs.forEach((doc) => {
      revenues.push({ id: doc.id, ...(doc.data() as Revenue) })
    })

    // Ordena por data decrescente
    revenues.sort((a, b) => {
      const getMs = (item: any) => {
        if (item.createdAt?.toDate) return item.createdAt.toDate().getTime()
        if (item.createdAt?.seconds) return item.createdAt.seconds * 1000
        if (item.createdAt) return new Date(item.createdAt).getTime()
        return 0
      }
      return getMs(b) - getMs(a)
    })

    return revenues
  } catch (err) {
    console.error("Erro ao carregar receitas:", err)
    return []
  }
}

export async function deleteRevenue(id: string) {
  const { doc, deleteDoc } = await import('firebase/firestore')
  await deleteDoc(doc(db, REVENUES_COLLECTION, id))
}

/**
 * Escuta a coleção de receitas em tempo real. Qualquer registro feito por fora
 * do app (Claude/MCP, bot do WhatsApp, outro aparelho) dispara o callback.
 * Retorna a função de unsubscribe.
 */
export function subscribeRevenues(
  callback: (items: Revenue[]) => void,
  onError?: (err: unknown) => void
) {
  return onSnapshot(
    collection(db, REVENUES_COLLECTION),
    (snap) => {
      const items: Revenue[] = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Revenue) }))
      callback(items)
    },
    (err) => {
      console.error('Erro no listener de receitas:', err)
      onError?.(err)
    }
  )
}
