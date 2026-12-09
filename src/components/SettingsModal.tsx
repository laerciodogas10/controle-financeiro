import { useEffect, useState } from 'react'
import { CategoryItem, SubcategoryItem, getCategoriesFor, saveCategoriesFor } from '../services/categories'
import { CategoryIcon, CategoryIconPicker, resolveIconKey } from './CategoryIcon'
import { CONTAS, type Conta } from '../types'

interface Props {
  isOpen: boolean
  /** Receitas - despesas de cada conta (sem o ajuste) */
  netPorConta: Record<Conta, number>
  /** Conta selecionada ao abrir */
  defaultConta?: Conta
  onClose: () => void
  onBalanceUpdated: (conta: Conta, newAjuste: number) => void
  onCategoriesUpdated: () => void
}

type Tipo = 'despesa' | 'receita'

const tabStyle = (active: boolean): React.CSSProperties => ({
  background: active ? 'var(--color-surface)' : 'transparent',
  color: active ? 'var(--color-ink)' : 'var(--color-muted)',
  border: 'none',
  padding: '8px 12px',
  borderRadius: 10,
  fontWeight: 700,
  fontSize: 13,
  cursor: 'pointer',
  transition: 'all 0.2s',
})

const tabsBox: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  gap: 8,
  background: 'var(--color-surface-muted)',
  padding: 4,
  borderRadius: 14,
  border: '1px solid var(--color-border)',
}

const smallBtn: React.CSSProperties = {
  background: 'var(--color-surface)',
  border: 'none',
  color: 'var(--color-ink)',
  padding: '6px 10px',
  borderRadius: 10,
  cursor: 'pointer',
  fontSize: 12,
  fontWeight: 600,
}

const dangerBtn: React.CSSProperties = {
  background: 'var(--color-danger-soft)',
  border: 'none',
  color: 'var(--color-danger-text)',
  padding: '6px 10px',
  borderRadius: 10,
  cursor: 'pointer',
  fontSize: 12,
}

const fieldInput: React.CSSProperties = {
  background: 'var(--color-surface)',
  padding: 10,
  borderRadius: 10,
}

export function SettingsModal({
  isOpen,
  netPorConta,
  defaultConta = 'pessoal',
  onClose,
  onBalanceUpdated,
  onCategoriesUpdated,
}: Props) {
  const [activeTab, setActiveTab] = useState<'saldo' | 'categorias'>('saldo')
  const [conta, setConta] = useState<Conta>(defaultConta)
  const [tipo, setTipo] = useState<Tipo>('despesa')

  // Saldo State
  const [novoSaldoStr, setNovoSaldoStr] = useState('')

  // Categorias State
  const [categories, setCategories] = useState<CategoryItem[]>(() => getCategoriesFor(defaultConta, 'despesa'))
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editLabel, setEditLabel] = useState('')
  const [editEmoji, setEditEmoji] = useState('outros')
  const [editSubs, setEditSubs] = useState<SubcategoryItem[]>([])

  useEffect(() => {
    if (isOpen) setConta(defaultConta)
  }, [isOpen, defaultConta])

  useEffect(() => {
    setCategories(getCategoriesFor(conta, tipo))
    setEditingId(null)
  }, [conta, tipo, isOpen])

  if (!isOpen) return null

  const contaLabel = CONTAS.find((c) => c.id === conta)?.label || ''

  // --- Saldo Handlers ---
  const handleResetToZero = () => {
    onBalanceUpdated(conta, -netPorConta[conta])
    onClose()
  }

  const handleCustomSet = (e: React.FormEvent) => {
    e.preventDefault()
    const num = parseFloat(novoSaldoStr.replace(/\./g, '').replace(',', '.'))
    if (!isNaN(num)) {
      onBalanceUpdated(conta, num - netPorConta[conta])
      setNovoSaldoStr('')
      onClose()
    }
  }

  // --- Categorias Handlers ---
  const persist = (updated: CategoryItem[]) => {
    setCategories(updated)
    saveCategoriesFor(conta, tipo, updated)
    onCategoriesUpdated()
  }

  const handleStartEdit = (cat: CategoryItem) => {
    setEditingId(cat.id)
    setEditLabel(cat.label)
    setEditEmoji(resolveIconKey(cat.emoji))
    setEditSubs((cat.subcategorias || []).map((s) => ({ ...s })))
  }

  const handleStartNew = () => {
    setEditingId('NEW_CAT')
    setEditLabel('')
    setEditEmoji('outros')
    setEditSubs([])
  }

  const handleSaveCategory = () => {
    if (!editLabel.trim()) return
    const subcategorias = editSubs
      .filter((s) => s.label.trim())
      .map((s) => ({ id: s.id, label: s.label.trim(), descricao: s.descricao?.trim() || '' }))

    let updated: CategoryItem[]
    if (editingId === 'NEW_CAT') {
      const newId = (conta === 'didi_gas' ? 'didi_cat_' : 'cat_') + Date.now()
      updated = [...categories, { id: newId, label: editLabel.trim(), emoji: editEmoji, subcategorias }]
    } else {
      updated = categories.map((c) =>
        c.id === editingId ? { ...c, label: editLabel.trim(), emoji: editEmoji, subcategorias } : c
      )
    }
    persist(updated)
    setEditingId(null)
  }

  const handleDeleteCategory = (id: string) => {
    if (categories.length <= 1) return
    persist(categories.filter((c) => c.id !== id))
  }

  const addSub = () =>
    setEditSubs((prev) => [...prev, { id: 'sub_' + Date.now(), label: '', descricao: '' }])
  const updateSub = (id: string, patch: Partial<SubcategoryItem>) =>
    setEditSubs((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)))
  const removeSub = (id: string) => setEditSubs((prev) => prev.filter((s) => s.id !== id))

  return (
    <div className="dark-modal-overlay" onClick={onClose}>
      <div className="dark-modal-container" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="dark-modal-topbar">
          <h3 style={{ color: 'var(--color-ink)', fontSize: 18, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
            ⚙️ Definições
          </h3>
          <button className="dark-cancel-link" onClick={onClose}>
            Fechar
          </button>
        </div>

        {/* Pessoal / Didi Gás */}
        <div className="conta-toggle">
          {CONTAS.map((c) => (
            <button
              key={c.id}
              type="button"
              className={`conta-toggle-btn ${conta === c.id ? 'active-green' : ''}`}
              onClick={() => setConta(c.id)}
            >
              {c.label}
            </button>
          ))}
        </div>

        {/* Tabs */}
        <div style={tabsBox}>
          <button type="button" style={tabStyle(activeTab === 'saldo')} onClick={() => setActiveTab('saldo')}>
            💰 Saldo
          </button>
          <button type="button" style={tabStyle(activeTab === 'categorias')} onClick={() => setActiveTab('categorias')}>
            🏷️ Categorias
          </button>
        </div>

        {/* Tab 1: Saldo */}
        {activeTab === 'saldo' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, padding: '4px 0' }}>
            <div style={{ background: 'var(--color-surface-muted)', padding: 16, borderRadius: 16, border: '1px solid var(--color-border)', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <span style={{ color: 'var(--color-ink)', fontWeight: 700, fontSize: 14 }}>🔴 Zerar Saldo · {contaLabel}</span>
              <p style={{ color: 'var(--color-muted)', fontSize: 13, margin: 0 }}>
                Redefinir o saldo de <strong>{contaLabel}</strong> para <strong>R$ 0,00</strong>.
              </p>
              <button
                type="button"
                className="action-btn btn-expense"
                style={{ padding: 12, borderRadius: 12, marginTop: 4, fontSize: 13 }}
                onClick={handleResetToZero}
              >
                Zerar Saldo Agora (R$ 0,00)
              </button>
            </div>

            <form onSubmit={handleCustomSet} style={{ background: 'var(--color-surface-muted)', padding: 16, borderRadius: 16, border: '1px solid var(--color-border)', display: 'flex', flexDirection: 'column', gap: 10 }}>
              <span style={{ color: 'var(--color-ink)', fontWeight: 700, fontSize: 14 }}>✏️ Definir Saldo Atual · {contaLabel}</span>
              <p style={{ color: 'var(--color-muted)', fontSize: 13, margin: 0 }}>
                Digite o valor que deseja definir como saldo de {contaLabel}:
              </p>

              <input
                type="text"
                inputMode="decimal"
                className="dark-text-input"
                style={{ background: 'var(--color-surface)', padding: 12, borderRadius: 12, fontSize: 15 }}
                placeholder="Ex: 1500"
                value={novoSaldoStr}
                onChange={(e) => setNovoSaldoStr(e.target.value)}
              />

              <button
                type="submit"
                className="dark-btn-filled green"
                style={{ padding: 12, borderRadius: 12, fontSize: 13 }}
                disabled={!novoSaldoStr.trim()}
              >
                Atualizar Saldo
              </button>
            </form>
          </div>
        )}

        {/* Tab 2: Categorias */}
        {activeTab === 'categorias' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={tabsBox}>
              <button type="button" style={tabStyle(tipo === 'despesa')} onClick={() => setTipo('despesa')}>
                ↓ Despesas
              </button>
              <button type="button" style={tabStyle(tipo === 'receita')} onClick={() => setTipo('receita')}>
                ↑ Receitas
              </button>
            </div>

            {editingId ? (
              <div className="dark-form-body" style={{ padding: 14, background: 'var(--color-surface-muted)', borderRadius: 16 }}>
                <h4 style={{ color: 'var(--color-ink)', fontSize: 14, marginBottom: 10 }}>
                  {editingId === 'NEW_CAT' ? 'Nova Categoria' : 'Editar Categoria'} · {contaLabel}
                </h4>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <label style={{ fontSize: 12, color: 'var(--color-muted)' }}>Escolha um ícone:</label>
                  <CategoryIconPicker value={editEmoji} onChange={setEditEmoji} />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 10 }}>
                  <label style={{ fontSize: 12, color: 'var(--color-muted)' }}>Nome da Categoria:</label>
                  <input
                    type="text"
                    className="dark-text-input"
                    style={fieldInput}
                    placeholder="Ex: Alimentação..."
                    value={editLabel}
                    onChange={(e) => setEditLabel(e.target.value)}
                  />
                </div>

                {/* Subcategorias */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 14 }}>
                  <label style={{ fontSize: 12, color: 'var(--color-muted)', fontWeight: 600 }}>Subcategorias (opcional):</label>
                  {editSubs.map((sc) => (
                    <div
                      key={sc.id}
                      style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: 10, borderRadius: 12, background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}
                    >
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                        <input
                          type="text"
                          className="dark-text-input"
                          style={{ ...fieldInput, flex: 1, background: 'var(--color-surface-muted)' }}
                          placeholder="Nome da subcategoria"
                          value={sc.label}
                          onChange={(e) => updateSub(sc.id, { label: e.target.value })}
                        />
                        <button type="button" style={dangerBtn} onClick={() => removeSub(sc.id)} aria-label="Remover subcategoria">
                          Excluir
                        </button>
                      </div>
                      <textarea
                        className="dark-text-input"
                        style={{ ...fieldInput, background: 'var(--color-surface-muted)', minHeight: 54, resize: 'vertical', fontFamily: 'inherit' }}
                        placeholder="Descrição (opcional)"
                        value={sc.descricao || ''}
                        onChange={(e) => updateSub(sc.id, { descricao: e.target.value })}
                      />
                    </div>
                  ))}
                  <button type="button" style={{ ...smallBtn, padding: 10, border: '1px dashed var(--color-border)' }} onClick={addSub}>
                    + Adicionar subcategoria
                  </button>
                </div>

                <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
                  <button
                    type="button"
                    className="dark-btn-outline"
                    style={{ flex: 1, padding: 10, fontSize: 13 }}
                    onClick={() => setEditingId(null)}
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    className="dark-btn-filled green"
                    style={{ flex: 1, padding: 10, fontSize: 13 }}
                    disabled={!editLabel.trim()}
                    onClick={handleSaveCategory}
                  >
                    Salvar
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 300, overflowY: 'auto' }}>
                  {categories.map((c) => (
                    <div
                      key={c.id}
                      className="dark-input-row"
                      style={{ justifyContent: 'space-between' }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                        <span className="cat-list-icon"><CategoryIcon name={c.emoji} size={20} /></span>
                        <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                          <span style={{ color: 'var(--color-ink)', fontWeight: 600, fontSize: 14 }}>{c.label}</span>
                          {(c.subcategorias?.length || 0) > 0 && (
                            <span style={{ color: 'var(--color-muted)', fontSize: 11, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {c.subcategorias!.map((s) => s.label).join(', ')}
                            </span>
                          )}
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                        <button type="button" style={smallBtn} onClick={() => handleStartEdit(c)}>
                          Editar
                        </button>
                        {categories.length > 1 && (
                          <button type="button" style={dangerBtn} onClick={() => handleDeleteCategory(c.id)}>
                            Excluir
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  className="action-btn btn-revenue"
                  style={{ padding: 12, borderRadius: 14, fontSize: 14 }}
                  onClick={handleStartNew}
                >
                  + Criar Nova Categoria
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
