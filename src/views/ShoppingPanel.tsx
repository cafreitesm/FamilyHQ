import { useState } from 'react'
import { useStore } from '../data/store'
import { useToast } from '../ui/Toast'
import { CartIcon, CloseIcon, PlusIcon } from '../ui/Icon'
import './shopping.css'

/** Lista de la compra con "habituales" (los más pedidos que faltan, a un toque). */
export function ShoppingPanel() {
  const { shopping, addShopping, toggleShopping, deleteShopping } = useStore()
  const toast = useToast()
  const [text, setText] = useState('')

  const pending = shopping.filter((i) => !i.done)
  const habituales = shopping
    .filter((i) => i.done)
    .sort((a, b) => b.times - a.times)
    .slice(0, 3)

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    addShopping(text)
    setText('')
  }

  const tick = (id: string, name: string) => {
    toggleShopping(id)
    toast.show(`Comprado: ${name}`, { actionLabel: 'Deshacer', onAction: () => toggleShopping(id) })
  }

  return (
    <section className="shop">
      <header className="shop-head">
        <span className="shop-icon"><CartIcon size={20} /></span>
        <h2>Lista de la compra</h2>
        <span className="shop-count">{pending.length}</span>
      </header>

      <form className="shop-add" onSubmit={submit}>
        <input
          className="field-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Añadir producto…"
          aria-label="Añadir producto"
          enterKeyHint="done"
        />
        <button type="submit" className="shop-add-btn pressable" aria-label="Añadir" disabled={!text.trim()}>
          <PlusIcon size={22} />
        </button>
      </form>

      <ul className="shop-list">
        {pending.map((i) => (
          <li key={i.id} className="shop-item">
            <button type="button" className="shop-item-name pressable" onClick={() => tick(i.id, i.name)}
              aria-label={`Marcar comprado: ${i.name}`}>
              <span className="shop-dot" />
              {i.name}
            </button>
            <button type="button" className="shop-del pressable" aria-label={`Borrar ${i.name}`}
              onClick={() => deleteShopping(i.id)}>
              <CloseIcon size={16} />
            </button>
          </li>
        ))}
        {pending.length === 0 && <li className="shop-empty">No falta nada 🎉</li>}
      </ul>

      {habituales.length > 0 && (
        <footer className="shop-habituales">
          <div className="shop-hab-title">Habituales · toca para añadir</div>
          <div className="shop-hab-grid">
            {habituales.map((h) => (
              <button type="button" key={h.id} className="shop-hab pressable" onClick={() => addShopping(h.name)}>
                <span className="shop-hab-name">{h.name}</span>
                <span className="shop-hab-add">+ Añadir</span>
              </button>
            ))}
          </div>
        </footer>
      )}
    </section>
  )
}
