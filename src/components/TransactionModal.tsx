import { useState, useEffect, useMemo } from 'react'
import { addExpense } from '../services/expenses'
import { addRevenue } from '../services/revenues'
import { DatePickerModal } from './DatePickerModal'
import { getCategoriesFor, CategoryItem, getDescSuggestions, recordDescUsage } from '../services/categories'
import { CONTAS, type Conta, type ExpenseCategory } from '../types'
import { CategoryIcon } from './CategoryIcon'
import { IconCalendar, IconPencil, IconTag } from '@tabler/icons-react'

interface Props {
  isOpen: boolean
  defaultType?: 'despesa' | 'receita'
  /** Conta já selecionada ao abrir (a que estiver filtrada na tela inicial) */
  defaultConta?: Conta
  onClose: () => void
  onAdded: () => void
}

export function TransactionModal({ isOpen, defaultType = 'despesa', defaultConta = 'pessoal', onClose, onAdded }: Props) {
  const [type, setType] = useState<'despesa' | 'receita'>(defaultType)
  const [conta, setConta] = useState<Conta>(defaultConta)
  const [subcategoria, setSubcategoria] = useState<string>('')
  const [amountStr, setAmountStr] = useState('0')
  const [descricao, setDescricao] = useState('')
  
  // Categorias Dinâmicas (dependem da conta e do tipo)
  const [categories, setCategories] = useState<CategoryItem[]>(() => getCategoriesFor(defaultConta, defaultType))
  const [categoria, setCategoria] = useState<string>('')

  const [dateMode, setDateMode] = useState<'hoje' | 'ontem' | 'outros'>('hoje')
  const [customDate, setCustomDate] = useState<Date>(new Date())
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')

  const selectedCategory = categories.find((c) => c.id === categoria)
  const subcategorias = selectedCategory?.subcategorias || []
  const selectedSub = subcategorias.find((sc) => sc.id === subcategoria)

  // Sugestões de descrição para a categoria atual (deve vir ANTES de qualquer return condicional)
  const descSuggestions = useMemo(() => getDescSuggestions(categoria), [categoria])

  // Ao abrir: volta para o tipo e a conta padrão
  useEffect(() => {
    if (!isOpen) return
    setType(defaultType)
    setConta(defaultConta)
  }, [defaultType, defaultConta, isOpen])

  // Quando muda a conta ou o tipo, carrega as categorias certas e
  // seleciona a primeira
  useEffect(() => {
    const cats = getCategoriesFor(conta, type)
    setCategories(cats)
    setCategoria(cats[0]?.id || '')
    setSubcategoria('')
    setDescricao('')
  }, [conta, type, isOpen])

  if (!isOpen) return null

  // Trata o número inteiro (sem centavos)
  const getFormattedValue = () => {
    const numeric = parseInt(amountStr || '0', 10)
    return numeric.toLocaleString('pt-BR')
  }

  const getNumericValue = () => {
    return parseInt(amountStr || '0', 10)
  }

  // Teclado Numérico
  const handleKeyClick = (key: string) => {
    if (key === 'backspace') {
      if (amountStr.length <= 1) {
        setAmountStr('0')
      } else {
        setAmountStr(amountStr.slice(0, -1))
      }
    } else if (key === 'clear') {
      setAmountStr('0')
    } else if (key === '00') {
      if (amountStr !== '0' && amountStr.length < 8) {
        setAmountStr(amountStr + '00')
      }
    } else if (/^[0-9]$/.test(key)) {
      if (amountStr === '0') {
        setAmountStr(key)
      } else if (amountStr.length < 9) {
        setAmountStr(amountStr + key)
      }
    }
  }

  // Manipulação de Datas
  const handleDateModeChange = (mode: 'hoje' | 'ontem' | 'outros') => {
    setDateMode(mode)
    if (mode === 'hoje') {
      setCustomDate(new Date())
    } else if (mode === 'ontem') {
      const yesterday = new Date()
      yesterday.setDate(yesterday.getDate() - 1)
      setCustomDate(yesterday)
    } else if (mode === 'outros') {
      setIsDatePickerOpen(true)
    }
  }

  const handleCustomDateSelected = (selectedDate: Date) => {
    setCustomDate(selectedDate)
    setDateMode('outros')
  }

  const handleSubmit = async () => {
    const val = getNumericValue()
    if (val <= 0) return

    setSaving(true)
    setSaveError('')
    try {
      const extra = {
        conta,
        subcategoria: selectedSub?.id,
        subcategoriaNome: selectedSub?.label,
      }
      if (type === 'despesa') {
        await addExpense((categoria || 'outros') as ExpenseCategory, val, descricao, 'app', customDate, extra)
        // Registra uso da descrição para sugestões futuras
        if (descricao.trim()) recordDescUsage(categoria || 'outros', descricao)
      } else {
        await addRevenue(categoria || 'outros_receita', val, descricao, customDate, extra)
        if (descricao.trim()) recordDescUsage(categoria || 'outros_receita', descricao)
      }
      // Limpa formulário
      setAmountStr('0')
      setDescricao('')
      setSubcategoria('')
      setDateMode('hoje')
      setCustomDate(new Date())
      onAdded()
      onClose()
    } catch (err) {
      console.error('Erro ao salvar:', err)
      setSaveError('Não foi possível salvar. Verifique as regras do Firestore e tente novamente.')
    } finally {
      setSaving(false)
    }
  }

  const isDespesa = type === 'despesa'

  return (
    <>
      <div className="dark-modal-overlay" onClick={onClose}>
        <div className="dark-modal-container" onClick={(e) => e.stopPropagation()}>
          {/* Barra Superior */}
          <div className="dark-modal-topbar">
            <button className="dark-cancel-link" onClick={onClose}>
              Cancelar
            </button>

            {/* Alternador de Tipo */}
            <div className="type-toggle-dropdown">
              <button
                type="button"
                className={`type-badge-btn ${isDespesa ? 'red' : 'green'}`}
                onClick={() => setType(isDespesa ? 'receita' : 'despesa')}
              >
                {isDespesa ? '↓ Despesa' : '↑ Receita'}
              </button>
            </div>
          </div>

          {/* Exibição do Valor */}
          <div className="dark-amount-section">
            <span className="dark-amount-label">
              {isDespesa ? 'Valor da despesa' : 'Valor da receita'}
            </span>
            <div className="dark-amount-row">
              <div className="dark-amount-value">
                R$ {getFormattedValue()}
              </div>
            </div>
          </div>

          {/* Campos do Formulário */}
          <div className="dark-form-body">
            {/* Pessoal ou Didi Gás */}
            <div className="conta-toggle" role="radiogroup" aria-label="Para qual conta vai o registro">
              {CONTAS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  role="radio"
                  aria-checked={conta === c.id}
                  className={`conta-toggle-btn ${conta === c.id ? (isDespesa ? 'active-red' : 'active-green') : ''}`}
                  onClick={() => setConta(c.id)}
                >
                  {c.label}
                </button>
              ))}
            </div>

            {/* Seletor de Data */}
            <div className="dark-input-row">
              <span className="row-icon"><IconCalendar size={18} stroke={1.5} /></span>
              <div className="date-pills-group">
                <button
                  type="button"
                  className={`date-pill ${dateMode === 'hoje' ? (isDespesa ? 'active-red' : 'active-green') : ''}`}
                  onClick={() => handleDateModeChange('hoje')}
                >
                  Hoje
                </button>
                <button
                  type="button"
                  className={`date-pill ${dateMode === 'ontem' ? (isDespesa ? 'active-red' : 'active-green') : ''}`}
                  onClick={() => handleDateModeChange('ontem')}
                >
                  Ontem
                </button>
                <button
                  type="button"
                  className={`date-pill ${dateMode === 'outros' ? (isDespesa ? 'active-red' : 'active-green') : ''}`}
                  onClick={() => handleDateModeChange('outros')}
                >
                  {dateMode === 'outros'
                    ? customDate.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
                    : 'Outros'}
                </button>
              </div>
            </div>

            {/* Categorias — ANTES da Descrição */}
            <div className="dark-input-row category-row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 6 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span className="row-icon"><IconTag size={18} stroke={1.5} /></span>
                <span style={{ fontSize: 13, color: 'var(--color-muted)', fontWeight: 600 }}>
                  {isDespesa ? 'Categoria da Despesa' : 'Categoria da Receita'}
                </span>
              </div>
              <div className="dark-category-pills" style={{ width: '100%', marginTop: 4 }}>
                {categories.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className={`dark-cat-pill ${categoria === c.id ? 'active' : ''}`}
                    onClick={() => { setCategoria(c.id); setSubcategoria(''); setDescricao('') }}
                  >
                    <CategoryIcon name={c.emoji} size={14} />
                    <span>{c.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Subcategorias da categoria escolhida (opcional) */}
            {subcategorias.length > 0 && (
              <div className="dark-input-row category-row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 6 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span className="row-icon">↳</span>
                  <span style={{ fontSize: 13, color: 'var(--color-muted)', fontWeight: 600 }}>
                    Subcategoria
                  </span>
                </div>
                <div className="dark-category-pills" style={{ width: '100%', marginTop: 4 }}>
                  {subcategorias.map((sc) => (
                    <button
                      key={sc.id}
                      type="button"
                      className={`dark-cat-pill ${subcategoria === sc.id ? 'active' : ''}`}
                      onClick={() => setSubcategoria(subcategoria === sc.id ? '' : sc.id)}
                    >
                      <span>{sc.label}</span>
                    </button>
                  ))}
                </div>
                {selectedSub?.descricao && (
                  <p className="subcat-hint">{selectedSub.descricao}</p>
                )}
              </div>
            )}

            {/* Descrição — com chips de sugestão baseados na categoria */}
            <div className="dark-input-row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 6 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, width: '100%' }}>
                <span className="row-icon"><IconPencil size={18} stroke={1.5} /></span>
                <input
                  type="text"
                  className="dark-text-input"
                  placeholder="Descrição (opcional)"
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                />
              </div>
              {descSuggestions.length > 0 && (
                <div className="dark-category-pills" style={{ width: '100%', paddingLeft: 30 }}>
                  {descSuggestions.map((s) => (
                    <button
                      key={s}
                      type="button"
                      className={`dark-cat-pill desc-suggestion-pill ${descricao === s ? 'active' : ''}`}
                      onClick={() => setDescricao(descricao === s ? '' : s)}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Teclado Numérico */}
          <div className="numeric-keypad">
            <div className="keypad-row">
              <button type="button" onClick={() => handleKeyClick('7')}>7</button>
              <button type="button" onClick={() => handleKeyClick('8')}>8</button>
              <button type="button" onClick={() => handleKeyClick('9')}>9</button>
              <button type="button" className="op-key" onClick={() => handleKeyClick('clear')}>C</button>
            </div>
            <div className="keypad-row">
              <button type="button" onClick={() => handleKeyClick('4')}>4</button>
              <button type="button" onClick={() => handleKeyClick('5')}>5</button>
              <button type="button" onClick={() => handleKeyClick('6')}>6</button>
              <button type="button" className="op-key" onClick={() => handleKeyClick('00')}>00</button>
            </div>
            <div className="keypad-row">
              <button type="button" onClick={() => handleKeyClick('1')}>1</button>
              <button type="button" onClick={() => handleKeyClick('2')}>2</button>
              <button type="button" onClick={() => handleKeyClick('3')}>3</button>
              <button type="button" className="op-key" onClick={() => handleKeyClick('backspace')}>⌫</button>
            </div>
            <div className="keypad-row single-zero">
              <button type="button" className="wide-key" onClick={() => handleKeyClick('0')}>0</button>
            </div>
          </div>

          {/* Ações Inferiores */}
          <div className="dark-modal-actions">
            {saveError && (
              <p style={{ color: 'var(--color-danger-text)', fontSize: 12, margin: 0, textAlign: 'center' }}>
                {saveError}
              </p>
            )}
            <button type="button" className="dark-btn-outline" onClick={onClose}>
              Cancelar
            </button>
            <button
              type="button"
              className={`dark-btn-filled ${isDespesa ? 'red' : 'green'}`}
              disabled={getNumericValue() <= 0 || saving}
              onClick={handleSubmit}
            >
              {saving ? 'Salvando...' : 'Pronto'}
            </button>
          </div>
        </div>
      </div>

      {/* Roleta de Data */}
      <DatePickerModal
        isOpen={isDatePickerOpen}
        initialDate={customDate}
        onClose={() => setIsDatePickerOpen(false)}
        onSelectDate={handleCustomDateSelected}
      />
    </>
  )
}
