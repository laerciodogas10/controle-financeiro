import { useEffect, useState, useCallback } from 'react'
import { IconEye, IconEyeOff } from '@tabler/icons-react'
import { onAuthStateChanged, signOut, type User } from 'firebase/auth'
import { auth } from './firebase'
import { Login } from './components/Login'
import { subscribeRecentDailyProfits } from './services/sales'
import { getAllExpenses, deleteExpense, subscribeExpenses } from './services/expenses'
import { getAllRevenues, deleteRevenue, syncDailyRevenue, subscribeRevenues } from './services/revenues'
import { TransactionModal } from './components/TransactionModal'
import { SettingsModal } from './components/SettingsModal'
import { ChartsPage } from './components/ChartsPage'
import { MonthPickerModal } from './components/MonthPickerModal'
import { findCategory } from './services/categories'
import { CONTAS, contaDoLancamento, type Conta, type Expense, type Revenue, type TransactionItem } from './types'
import { CategoryIcon } from './components/CategoryIcon'

function formatBRL(n: number) {
  return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

type ContaFiltro = 'tudo' | Conta

const AJUSTE_KEYS: Record<Conta, string> = {
  pessoal: 'saldo_ajuste',
  didi_gas: 'saldo_ajuste_didi_gas',
}

function readAjustes(): Record<Conta, number> {
  return {
    pessoal: parseFloat(localStorage.getItem(AJUSTE_KEYS.pessoal) || '0') || 0,
    didi_gas: parseFloat(localStorage.getItem(AJUSTE_KEYS.didi_gas) || '0') || 0,
  }
}

function getCategoryMeta(catId: string, tipo: 'despesa' | 'receita', conta: Conta = 'pessoal') {
  const found = findCategory(catId, tipo, conta)
  if (found) return found
  // Fallback especial para venda_gas (auto)
  if (catId === 'venda_gas') return { id: 'venda_gas', label: 'Venda de Gás', emoji: 'fogo' }
  return { id: catId, label: catId, emoji: tipo === 'receita' ? 'receita' : 'outros' }
}

function getDateMs(dateObj: any): number {
  if (dateObj?.toDate) return dateObj.toDate().getTime()
  if (dateObj?.seconds) return dateObj.seconds * 1000
  if (dateObj) return new Date(dateObj).getTime()
  return 0
}

function formatDate(dateObj: any) {
  const ms = getDateMs(dateObj)
  if (!ms) return ''
  const d = new Date(ms)
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
}

function isSameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear()
    && a.getMonth() === b.getMonth()
    && a.getDate() === b.getDate()
}

function getDayLabel(date: Date) {
  const today = new Date()
  const yesterday = new Date()
  yesterday.setDate(today.getDate() - 1)

  if (isSameDay(date, today)) return 'Hoje'
  if (isSameDay(date, yesterday)) return 'Ontem'
  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

export default function App() {
  const [user, setUser] = useState<User | null>(null)
  const [checkingAuth, setCheckingAuth] = useState(true)

  const [lucro, setLucro] = useState(0)
  const [transactions, setTransactions] = useState<TransactionItem[]>([])
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  // Dia selecionado para o resumo diário (com navegação < / >)
  const [selectedDay, setSelectedDay] = useState(() => new Date())

  // Saldo Ajuste por conta (Local Storage)
  const [saldoAjustes, setSaldoAjustes] = useState<Record<Conta, number>>(readAjustes)

  // Qual conta a tela inicial mostra: Tudo, Pessoal ou Didi Gás
  const [contaFiltro, setContaFiltroState] = useState<ContaFiltro>(() => {
    const v = localStorage.getItem('conta_filtro')
    return v === 'pessoal' || v === 'didi_gas' ? v : 'tudo'
  })
  const setContaFiltro = (v: ContaFiltro) => {
    localStorage.setItem('conta_filtro', v)
    setContaFiltroState(v)
  }

  // Visibilidade dos valores (olho): saldo, resumo do mês e resumo do dia.
  // Fica salvo no aparelho para continuar escondido ao reabrir o app.
  const useVisibility = (key: string) => {
    const [visible, setVisible] = useState(() => localStorage.getItem(key) !== '0')
    const toggle = () =>
      setVisible((v) => {
        localStorage.setItem(key, v ? '0' : '1')
        return !v
      })
    return [visible, toggle] as const
  }
  const [showBalance, toggleBalance] = useVisibility('mostrar_saldo')
  const [showMonth, toggleMonth] = useVisibility('mostrar_mes')
  const [showDay, toggleDay] = useVisibility('mostrar_dia')

  // Modais
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [modalType, setModalType] = useState<'despesa' | 'receita'>('despesa')
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)

  // Aba ativa: 'home' | 'charts'
  const [activeTab, setActiveTab] = useState<'home' | 'charts'>('home')

  // Mês/Ano selecionado para filtrar transações
  const [selectedYear, setSelectedYear] = useState(() => new Date().getFullYear())
  const [selectedMonth, setSelectedMonth] = useState(() => new Date().getMonth())
  const [isMonthPickerOpen, setIsMonthPickerOpen] = useState(false)

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u)
      setCheckingAuth(false)
    })
    return unsubscribe
  }, [])

  const applyData = useCallback((exps: Expense[], revs: Revenue[]) => {
    const items: TransactionItem[] = []

    revs.forEach((r) => {
      items.push({
        id: r.id || 'rev_' + Math.random(),
        tipo: 'receita',
        categoria: r.categoria,
        valor: r.valor,
        descricao: r.descricao,
        conta: contaDoLancamento(r),
        subcategoriaNome: r.subcategoriaNome,
        createdAt: r.createdAt,
      })
    })

    exps.forEach((e) => {
      items.push({
        id: e.id || 'exp_' + Math.random(),
        tipo: 'despesa',
        categoria: e.categoria,
        valor: e.valor,
        descricao: e.descricao,
        conta: contaDoLancamento(e),
        subcategoriaNome: e.subcategoriaNome,
        createdAt: e.createdAt,
      })
    })

    items.sort((a, b) => getDateMs(b.createdAt) - getDateMs(a.createdAt))

    setTransactions(items)
  }, [])

  // Recarga manual (botão 🔄 / "Tentar novamente"). Não mostra a tela de
  // "Carregando" se já houver dados, para não piscar.
  const [refreshing, setRefreshing] = useState(false)
  const load = useCallback(async () => {
    setRefreshing(true)
    setErrorMsg(null)
    try {
      const [exps, revs] = await Promise.all([getAllExpenses(), getAllRevenues()])
      applyData(exps, revs)
    } catch (err) {
      console.error("Erro ao carregar dados:", err)
      setErrorMsg("Ocorreu um erro ao carregar os dados do Firebase.")
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [applyData])

  // Tempo real: escuta despesas e receitas no Firestore. Assim, o que for
  // registrado pelo Claude, pelo bot do WhatsApp ou por outro aparelho
  // aparece na hora, sem precisar fechar e abrir o app.
  useEffect(() => {
    if (!user) return
    let exps: Expense[] | null = null
    let revs: Revenue[] | null = null
    const update = () => {
      if (exps && revs) {
        applyData(exps, revs)
        setLoading(false)
        setErrorMsg(null)
      }
    }
    const onError = () => {
      setErrorMsg("Ocorreu um erro ao carregar os dados do Firebase.")
      setLoading(false)
    }
    const unsubExp = subscribeExpenses((items) => { exps = items; update() }, onError)
    const unsubRev = subscribeRevenues((items) => { revs = items; update() }, onError)
    return () => {
      unsubExp()
      unsubRev()
    }
  }, [user, applyData])

  // Ao voltar para o app (PWA em segundo plano), força uma recarga para
  // garantir que nada ficou para trás caso a conexão tenha caído.
  useEffect(() => {
    if (!user) return
    const onVisible = () => {
      if (document.visibilityState === 'visible') load()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [user, load])

  useEffect(() => {
    if (!user) return
    // Sincroniza o lucro do Didi Gás de hoje E dos últimos dias. Assim, se o
    // app não foi aberto num dia, o lucro daquele dia entra na próxima vez
    // que abrir (antes só o dia de hoje era gravado).
    const unsubscribe = subscribeRecentDailyProfits(async (porDia) => {
      const hoje = new Date()
      const hojeKey = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`
      setLucro(porDia.get(hojeKey)?.lucro || 0)
      for (const [key, p] of porDia) {
        const [y, m, d] = key.split('-').map(Number)
        const data = key === hojeKey ? hoje : (p.ultimaVenda || new Date(y, m - 1, d, 23, 59))
        try {
          await syncDailyRevenue(p.lucro, p.qtdVendas, data)
        } catch (err) {
          console.error(`Erro ao sincronizar lucro do dia ${key}:`, err)
        }
      }
    }, 7)
    return () => unsubscribe()
  }, [user])

  const handleDeleteTransaction = async (item: TransactionItem) => {
    try {
      if (item.tipo === 'despesa') {
        await deleteExpense(item.id)
      } else {
        await deleteRevenue(item.id)
      }
      load()
    } catch (err) {
      console.error(err)
    }
  }

  const openModal = (type: 'despesa' | 'receita') => {
    setModalType(type)
    setIsModalOpen(true)
  }

  const goToPreviousDay = () => {
    setSelectedDay((prev) => {
      const d = new Date(prev)
      d.setDate(d.getDate() - 1)
      return d
    })
  }

  const goToNextDay = () => {
    setSelectedDay((prev) => {
      const d = new Date(prev)
      d.setDate(d.getDate() + 1)
      return d
    })
  }

  if (checkingAuth) return null
  if (!user) return <Login />

  // Lançamentos da conta escolhida no seletor (Tudo / Pessoal / Didi Gás)
  const contaTransactions = contaFiltro === 'tudo'
    ? transactions
    : transactions.filter((t) => t.conta === contaFiltro)

  // Saldo líquido de cada conta (sem ajuste), usado nas Definições
  const netPorConta: Record<Conta, number> = { pessoal: 0, didi_gas: 0 }
  transactions.forEach((t) => {
    netPorConta[t.conta] += t.tipo === 'receita' ? (t.valor || 0) : -(t.valor || 0)
  })

  // Filtra transações pelo mês/ano selecionado
  const filteredTransactions = contaTransactions.filter((t) => {
    const d = new Date(getDateMs(t.createdAt))
    return d.getFullYear() === selectedYear && d.getMonth() === selectedMonth
  })

  const filteredReceitas = filteredTransactions
    .filter((t) => t.tipo === 'receita')
    .reduce((sum, t) => sum + t.valor, 0)

  const filteredDespesas = filteredTransactions
    .filter((t) => t.tipo === 'despesa')
    .reduce((sum, t) => sum + t.valor, 0)

  const saldoAtual = contaFiltro === 'tudo'
    ? saldoAjustes.pessoal + saldoAjustes.didi_gas + netPorConta.pessoal + netPorConta.didi_gas
    : saldoAjustes[contaFiltro] + netPorConta[contaFiltro]

  const selectedMonthDate = new Date(selectedYear, selectedMonth, 1)
  const currentMonthName = selectedMonthDate.toLocaleDateString('pt-BR', { month: 'long' })
  const capitalizedMonth = currentMonthName.charAt(0).toUpperCase() + currentMonthName.slice(1)

  const receitaDoDia = filteredTransactions
    .filter((t) => t.tipo === 'receita' && isSameDay(new Date(getDateMs(t.createdAt)), selectedDay))
    .reduce((sum, t) => sum + t.valor, 0)

  const despesaDoDia = filteredTransactions
    .filter((t) => t.tipo === 'despesa' && isSameDay(new Date(getDateMs(t.createdAt)), selectedDay))
    .reduce((sum, t) => sum + t.valor, 0)

  const isFutureDay = new Date(selectedDay).setHours(0, 0, 0, 0) > new Date().setHours(0, 0, 0, 0)

  return (
    <div className="app-container">
      <header className="top-bar">
        <div className="user-profile">
          <div className="avatar">
            L
          </div>
          <div className="user-info">
            <span className="greeting">Bem-vindo(a)</span>
            <span className="user-name">Láercio</span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            className="month-selector"
            title="Definições (Saldo & Categorias)"
            onClick={() => setIsSettingsOpen(true)}
          >
            <span>⚙️ Definições</span>
          </button>

          <button
            type="button"
            className="month-selector"
            onClick={() => setIsMonthPickerOpen(true)}
            title="Selecionar mês"
          >
            <span>{capitalizedMonth} {selectedYear !== new Date().getFullYear() ? selectedYear : ''}</span>
            <span style={{ fontSize: 10 }}>▼</span>
          </button>

          <button
            type="button"
            className="logout-btn"
            title="Atualizar"
            aria-label="Atualizar"
            onClick={() => load()}
            disabled={refreshing}
            style={{ opacity: refreshing ? 0.5 : 1 }}
          >
            <span className={refreshing ? 'spin' : ''} style={{ display: 'inline-block' }}>🔄</span>
          </button>

          <button className="logout-btn" title="Sair" onClick={() => signOut(auth)}>
            🚪
          </button>
        </div>
      </header>

      <main className="main-content">
        <div className="conta-filter" role="tablist" aria-label="Qual conta mostrar">
          {([{ id: 'tudo', label: 'Tudo' }, ...CONTAS] as { id: ContaFiltro; label: string }[]).map((c) => (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={contaFiltro === c.id}
              className={contaFiltro === c.id ? 'active' : ''}
              onClick={() => setContaFiltro(c.id)}
            >
              {c.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--color-muted)' }}>
            <p>Carregando finanças...</p>
          </div>
        ) : errorMsg ? (
          <div style={{ padding: 16, background: 'var(--color-danger-soft)', color: 'var(--color-danger-text)', borderRadius: 16, margin: '16px 0', textAlign: 'center', border: '1px solid var(--color-danger-border)' }}>
            <p>{errorMsg}</p>
            <button onClick={load} style={{ marginTop: 8, padding: '8px 16px', background: 'var(--color-danger)', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer' }}>
              Tentar novamente
            </button>
          </div>
        ) : activeTab === 'charts' ? (
          <ChartsPage transactions={contaTransactions} />
        ) : (
          <>
            <div className="balance-card">
              <div className="balance-header">
                <span>Saldo{contaFiltro !== 'tudo' ? ` · ${CONTAS.find((c) => c.id === contaFiltro)?.label}` : ''}</span>
                <button
                  type="button"
                  className="eye-btn"
                  onClick={toggleBalance}
                  aria-label={showBalance ? 'Esconder saldo' : 'Mostrar saldo'}
                >
                  {showBalance ? <IconEye size={18} stroke={1.75} /> : <IconEyeOff size={18} stroke={1.75} />}
                </button>
              </div>

              <div className={`balance-amount ${!showBalance ? 'hidden-val' : ''}`}>
                {showBalance ? formatBRL(saldoAtual) : '••••••••'}
              </div>

              <div className="balance-header section-header">
                <span>Resumo do mês · <span style={{ textTransform: 'capitalize' }}>{currentMonthName}</span></span>
                <button
                  type="button"
                  className="eye-btn"
                  onClick={toggleMonth}
                  aria-label={showMonth ? 'Esconder valores do mês' : 'Mostrar valores do mês'}
                >
                  {showMonth ? <IconEye size={18} stroke={1.75} /> : <IconEyeOff size={18} stroke={1.75} />}
                </button>
              </div>
              <div className="income-expense-row">
                <div className="indicator-pill">
                  <div className="pill-icon green">↑</div>
                  <div className="pill-details">
                    <span className="pill-label">Receitas do mês</span>
                    <span className="pill-value green">
                      {showMonth ? formatBRL(filteredReceitas) : '•••••'}
                    </span>
                  </div>
                </div>

                <div className="indicator-pill">
                  <div className="pill-icon red">↓</div>
                  <div className="pill-details">
                    <span className="pill-label">Despesas do mês</span>
                    <span className="pill-value red">
                      {showMonth ? formatBRL(filteredDespesas) : '•••••'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Resumo do dia selecionado, com navegação < Dia > */}
              <div style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid var(--color-border)' }}>
                <div className="balance-header section-header">
                  <span>Resumo do dia</span>
                  <button
                  type="button"
                  className="eye-btn"
                  onClick={toggleDay}
                  aria-label={showDay ? 'Esconder valores do dia' : 'Mostrar valores do dia'}
                >
                  {showDay ? <IconEye size={18} stroke={1.75} /> : <IconEyeOff size={18} stroke={1.75} />}
                </button>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16, marginBottom: 10 }}>
                  <button
                    type="button"
                    onClick={goToPreviousDay}
                    aria-label="Dia anterior"
                    style={{ background: 'none', border: 'none', color: 'var(--color-muted)', fontSize: 18, cursor: 'pointer', padding: 4 }}
                  >
                    ‹
                  </button>
                  <span style={{ fontWeight: 700, fontSize: 14 }}>{getDayLabel(selectedDay)}</span>
                  <button
                    type="button"
                    onClick={goToNextDay}
                    disabled={isFutureDay}
                    aria-label="Próximo dia"
                    style={{ background: 'none', border: 'none', color: isFutureDay ? 'var(--color-disabled)' : 'var(--color-muted)', fontSize: 18, cursor: isFutureDay ? 'default' : 'pointer', padding: 4 }}
                  >
                    ›
                  </button>
                </div>

                <div className="income-expense-row" style={{ gap: 8 }}>
                  <div className="indicator-pill" style={{ padding: '8px 10px', gap: 8 }}>
                    <div className="pill-icon green" style={{ width: 22, height: 22, fontSize: 11 }}>↑</div>
                    <div className="pill-details">
                      <span className="pill-label" style={{ fontSize: 11 }}>Receita do dia</span>
                      <span className="pill-value green" style={{ fontSize: 13 }}>
                        {showDay ? formatBRL(receitaDoDia) : '•••••'}
                      </span>
                    </div>
                  </div>

                  <div className="indicator-pill" style={{ padding: '8px 10px', gap: 8 }}>
                    <div className="pill-icon red" style={{ width: 22, height: 22, fontSize: 11 }}>↓</div>
                    <div className="pill-details">
                      <span className="pill-label" style={{ fontSize: 11 }}>Despesa do dia</span>
                      <span className="pill-value red" style={{ fontSize: 13 }}>
                        {showDay ? formatBRL(despesaDoDia) : '•••••'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="action-buttons-group">
              <button className="action-btn btn-revenue" onClick={() => openModal('receita')}>
                <span className="btn-icon-circle">+</span>
                Registrar Receita
              </button>

              <button className="action-btn btn-expense" onClick={() => openModal('despesa')}>
                <span className="btn-icon-circle">-</span>
                Registrar Despesa
              </button>
            </div>

            <section>
              <div className="section-title">
                <h2>Histórico</h2>
                <span className="badge-count">{filteredTransactions.length} lançamentos</span>
              </div>

              {filteredTransactions.length === 0 ? (
                <div className="empty-state">
                  <p>Nenhum lançamento em {capitalizedMonth}{selectedYear !== new Date().getFullYear() ? ` de ${selectedYear}` : ''}.</p>
                  <span style={{ fontSize: 12, color: 'var(--color-muted)', display: 'block', marginTop: 4 }}>
                    {contaTransactions.length > 0 ? 'Selecione outro mês para ver lançamentos.' : 'Use os botões acima para registrar.'}
                  </span>
                </div>
              ) : (
                <div className="transactions-list">
                  {(() => {
                    let lastDayKey: string | null = null
                    return filteredTransactions.map((t) => {
                      const isReceita = t.tipo === 'receita'
                      const catMeta = getCategoryMeta(t.categoria, t.tipo, t.conta)
                      const formattedDateStr = formatDate(t.createdAt)
                      const isAuto = t.id?.startsWith('auto_venda_gas_')

                      const itemDate = new Date(getDateMs(t.createdAt))
                      const dayKey = itemDate.toDateString()
                      const showSeparator = dayKey !== lastDayKey
                      lastDayKey = dayKey

                      return (
                        <div key={t.id}>
                          {showSeparator && (
                            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--color-muted)', textTransform: 'uppercase', padding: '12px 4px 6px', borderBottom: '1px solid var(--color-border)', marginBottom: 8 }}>
                              {getDayLabel(itemDate)}
                            </div>
                          )}
                          <div className="transaction-card">
                            <div className="tx-info">
                              <div className={`tx-icon ${isReceita ? 'revenue' : 'expense'}`}>
                                <CategoryIcon name={catMeta.emoji} size={20} />
                              </div>
                              <div>
                                <div className="tx-title" style={{ textTransform: 'capitalize' }}>
                                  {catMeta.label}
                                  {t.subcategoriaNome && (
                                    <span style={{ fontWeight: 500, color: 'var(--color-muted)' }}> › {t.subcategoriaNome}</span>
                                  )}
                                  {contaFiltro === 'tudo' && (
                                    <span className="conta-tag">{t.conta === 'didi_gas' ? 'Didi Gás' : 'Pessoal'}</span>
                                  )}
                                  {isAuto && (
                                    <span style={{ fontSize: 10, color: 'var(--color-muted)', marginLeft: 6, fontWeight: 400 }}>
                                      (auto)
                                    </span>
                                  )}
                                </div>
                                {t.descricao && (
                                  <div className="tx-sub">{t.descricao}</div>
                                )}
                                {formattedDateStr && (
                                  <div className="tx-sub" style={{ fontSize: 11, color: 'var(--color-muted)' }}>{formattedDateStr}</div>
                                )}
                              </div>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                              <div className={`tx-amount ${isReceita ? 'revenue' : 'expense'}`}>
                                {isReceita ? '+ ' : '- '}{formatBRL(t.valor)}
                              </div>
                              <button
                                type="button"
                                style={{ background: 'none', border: 'none', color: 'var(--color-muted)', fontSize: 14, cursor: 'pointer', padding: 4 }}
                                title="Excluir lançamento"
                                onClick={() => handleDeleteTransaction(t)}
                              >
                                🗑️
                              </button>
                            </div>
                          </div>
                        </div>
                      )
                    })
                  })()}
                </div>
              )}
            </section>
          </>
        )}
      </main>

      {/* Barra de Navegação Inferior */}
      <nav className="bottom-nav">
        <button
          type="button"
          className={`bottom-nav-item ${activeTab === 'home' ? 'active' : ''}`}
          onClick={() => setActiveTab('home')}
        >
          <span className="nav-icon">🏠</span>
          <span className="nav-label">Início</span>
        </button>
        <button
          type="button"
          className={`bottom-nav-item ${activeTab === 'charts' ? 'active' : ''}`}
          onClick={() => setActiveTab('charts')}
        >
          <span className="nav-icon">📊</span>
          <span className="nav-label">Gráficos</span>
        </button>
      </nav>

      <TransactionModal
        isOpen={isModalOpen}
        defaultType={modalType}
        defaultConta={contaFiltro === 'tudo' ? 'pessoal' : contaFiltro}
        onClose={() => setIsModalOpen(false)}
        onAdded={load}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        netPorConta={netPorConta}
        defaultConta={contaFiltro === 'tudo' ? 'pessoal' : contaFiltro}
        onClose={() => setIsSettingsOpen(false)}
        onBalanceUpdated={(conta, newAjuste) => {
          localStorage.setItem(AJUSTE_KEYS[conta], String(newAjuste))
          setSaldoAjustes((prev) => ({ ...prev, [conta]: newAjuste }))
          load()
        }}
        onCategoriesUpdated={load}
      />

      <MonthPickerModal
        isOpen={isMonthPickerOpen}
        selectedYear={selectedYear}
        selectedMonth={selectedMonth}
        onSelect={(y, m) => {
          setSelectedYear(y)
          setSelectedMonth(m)
          setSelectedDay(new Date(y, m, 1))
        }}
        onClose={() => setIsMonthPickerOpen(false)}
      />

    </div>
  )
}
