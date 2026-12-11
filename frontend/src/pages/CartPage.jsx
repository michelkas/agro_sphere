import { useState } from 'react'
import { Link } from 'react-router-dom'
import useCommerce from '../context/useCommerce.js'
import './commercePages.css'

function formatMoney(value) {
  return `${new Intl.NumberFormat('fr-CD', { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(Number(value) || 0)} CDF`
}

function CartLine({ item, busy, onQuantityChange, onRemove }) {
  const [draft, setDraft] = useState({ quantity: item.quantity, value: String(item.quantity) })
  const stock = item.article_stock_quantity
  const hasStock = stock != null && Number.isFinite(Number(stock))
  const available = item.article_available
  const overStock = hasStock && item.quantity > Number(stock)

  const draftValue = draft.quantity === item.quantity ? draft.value : String(item.quantity)

  const saveDraft = () => {
    const quantity = Number.parseInt(draftValue, 10)
    if (!Number.isInteger(quantity) || quantity < 1) {
      setDraft({ quantity: item.quantity, value: String(item.quantity) })
      return
    }
    const maximum = hasStock ? Number(stock) : Number.MAX_SAFE_INTEGER
    const boundedQuantity = Math.min(quantity, maximum)
    setDraft({ quantity: item.quantity, value: String(boundedQuantity) })
    if (boundedQuantity !== item.quantity) onQuantityChange(boundedQuantity)
  }

  const image = item.article_image

  return (
    <article className="commerce-line">
      <Link className="commerce-line-image" to={`/produit/${item.article}`} aria-label={`Voir ${item.article_name}`}>
        {image ? <img src={image} alt={item.article_name} /> : <i className="bi bi-image" aria-hidden="true" />}
      </Link>
      <div className="commerce-line-info">
        <Link className="commerce-line-title" to={`/produit/${item.article}`}>{item.article_name}</Link>
        <span className="commerce-line-unit">Prix unitaire : {formatMoney(item.unit_price)}</span>
        {!available && <span className="commerce-line-status commerce-line-status--bad">Produit indisponible</span>}
        {available && overStock && (
          <span className="commerce-line-status commerce-line-status--warn">
            Stock disponible : {stock}. Réduisez la quantité pour continuer.
          </span>
        )}
        <button type="button" className="commerce-link-button" disabled={busy} onClick={onRemove}>
          <i className="bi bi-trash3" aria-hidden="true" /> Retirer
        </button>
      </div>
      <div className="commerce-line-quantity">
        <label className="visually-hidden" htmlFor={`quantity-${item.id}`}>Quantité de {item.article_name}</label>
        <button
          type="button"
          aria-label={`Diminuer la quantité de ${item.article_name}`}
          disabled={busy || !available || item.quantity <= 1}
          onClick={() => onQuantityChange(item.quantity - 1)}
        >−</button>
        <input
          id={`quantity-${item.id}`}
          type="number"
          min="1"
          max={hasStock ? stock : undefined}
          value={draftValue}
          disabled={busy || !available}
          onChange={(event) => setDraft({ quantity: item.quantity, value: event.target.value })}
          onBlur={saveDraft}
          onKeyDown={(event) => event.key === 'Enter' && (event.currentTarget.blur())}
          aria-label={`Quantité : ${item.article_name}`}
        />
        <button
          type="button"
          aria-label={`Augmenter la quantité de ${item.article_name}`}
          disabled={busy || !available || (hasStock && item.quantity >= Number(stock))}
          onClick={() => onQuantityChange(item.quantity + 1)}
        >+</button>
      </div>
      <strong className="commerce-line-subtotal">{formatMoney(item.subtotal)}</strong>
    </article>
  )
}

export default function CartPage() {
  const {
    cart,
    cartItems,
    loading,
    updateCartQuantity,
    removeCartItem,
    clearCart,
  } = useCommerce()
  const [busyItem, setBusyItem] = useState(null)
  const [clearing, setClearing] = useState(false)

  async function withBusy(itemId, action) {
    setBusyItem(itemId)
    try {
      await action()
    } catch {
      // CommerceProvider displays the server message.
    } finally {
      setBusyItem(null)
    }
  }

  async function handleClear() {
    if (!cartItems.length || !window.confirm('Voulez-vous vraiment vider votre panier ?')) return
    setClearing(true)
    try {
      await clearCart()
    } catch {
      // CommerceProvider displays the server message.
    } finally {
      setClearing(false)
    }
  }

  if (loading && !cart) {
    return <main className="commerce-page"><div className="commerce-container"><p className="agro-empty-state" role="status">Chargement de votre panier…</p></div></main>
  }

  return (
    <main className="commerce-page">
      <div className="commerce-container">
        <nav className="commerce-breadcrumb" aria-label="Fil d’Ariane">
          <Link to="/">Accueil</Link><i className="bi bi-chevron-right" aria-hidden="true" /><span aria-current="page">Mon panier</span>
        </nav>
        <header className="commerce-heading">
          <div>
            <span className="commerce-overline">Votre sélection</span>
            <h1>Mon panier</h1>
            <p>Vérifiez vos articles et ajustez les quantités avant de poursuivre.</p>
          </div>
          {cartItems.length > 0 && (
            <button type="button" className="commerce-clear-button" onClick={handleClear} disabled={clearing}>
              {clearing ? 'Vidage…' : 'Vider le panier'}
            </button>
          )}
        </header>

        {!cartItems.length ? (
          <section className="commerce-empty card">
            <span className="commerce-empty-icon"><i className="bi bi-basket2" aria-hidden="true" /></span>
            <h2>Votre panier est encore vide</h2>
            <p>Parcourez les produits disponibles et ajoutez ceux qui vous intéressent.</p>
            <Link to="/articles" className="commerce-primary-button">Découvrir les produits</Link>
          </section>
        ) : (
          <div className="commerce-layout">
            <section className="commerce-items card" aria-label="Articles de votre panier">
              <div className="commerce-items-heading">
                <h2>Articles sélectionnés</h2>
                <span>{cart?.item_count ?? 0} article{cart?.item_count === 1 ? '' : 's'}</span>
              </div>
              {cartItems.map((item) => (
                <CartLine
                  key={item.id}
                  item={item}
                  busy={busyItem === item.id || clearing}
                  onQuantityChange={(quantity) => withBusy(item.id, () => updateCartQuantity(item.id, quantity))}
                  onRemove={() => withBusy(item.id, () => removeCartItem(item.id))}
                />
              ))}
            </section>
            <aside className="commerce-summary card" aria-label="Résumé du panier">
              <h2>Résumé</h2>
              <div className="commerce-summary-row"><span>Articles</span><span>{cart?.item_count ?? 0}</span></div>
              <div className="commerce-summary-row"><span>Sous-total</span><strong>{formatMoney(cart?.total_amount)}</strong></div>
              <p className="commerce-summary-note">Le montant est recalculé à partir des prix et des disponibilités enregistrés.</p>
              <Link to="/commande" className="commerce-primary-button">Passer à la commande <i className="bi bi-arrow-right" aria-hidden="true" /></Link>
              <Link to="/articles" className="commerce-primary-button">Continuer mes achats</Link>
              <p className="commerce-summary-footnote"><i className="bi bi-shield-check" aria-hidden="true" /> Votre panier est enregistré sur votre compte.</p>
            </aside>
          </div>
        )}
      </div>
    </main>
  )
}
