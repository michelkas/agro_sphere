import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import apiAuth from '../services/apiAuth.jsx'
import { getApiErrorMessage } from '../services/auth.js'
import useCommerce from '../context/useCommerce.js'
import './orders.css'

function formatMoney(value) {
  return `${new Intl.NumberFormat('fr-CD', { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(Number(value) || 0)} CDF`
}

function createIdempotencyKey() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`
}

export default function CheckoutPage() {
  const navigate = useNavigate()
  const { refreshCommerce } = useCommerce()
  const [preview, setPreview] = useState(null)
  const [configuration, setConfiguration] = useState(null)
  const [shippingAddress, setShippingAddress] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [idempotencyKey] = useState(createIdempotencyKey)

  useEffect(() => {
    let active = true
    Promise.allSettled([
      apiAuth.get('/checkout/preview/'),
      apiAuth.get('/payments/config/'),
    ]).then(([previewResult, configResult]) => {
      if (!active) return
      if (configResult.status === 'fulfilled') {
        setConfiguration(configResult.value.data)
        setPaymentMethod(configResult.value.data.payment_methods?.[0]?.value ?? '')
      } else {
        setError(getApiErrorMessage(configResult.reason))
      }
      if (previewResult.status === 'fulfilled') {
        setPreview(previewResult.value.data)
      } else {
        setPreview({ items: [], total_amount: 0 })
        setError(getApiErrorMessage(previewResult.reason))
      }
    }).finally(() => {
      if (active) setLoading(false)
    })
    return () => { active = false }
  }, [])

  async function submitOrder(event) {
    event.preventDefault()
    if (!configuration?.sandbox_enabled || !paymentMethod || !preview?.items?.length) return
    setSubmitting(true)
    setError('')
    try {
      const { data } = await apiAuth.post('/checkout/', {
        shipping_address: shippingAddress,
        payment_method: paymentMethod,
      }, { headers: { 'Idempotency-Key': idempotencyKey } })
      try {
        await refreshCommerce()
      } catch {
        // The order was created successfully; a cart refresh must not hide its receipt.
      }
      navigate(`/commandes/${data.id}`, { replace: true })
    } catch (requestError) {
      setError(getApiErrorMessage(requestError))
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return <main className="order-flow-page"><div className="order-flow-container"><p className="order-flow-loading" role="status">Vérification du panier et des moyens de paiement…</p></div></main>
  }

  return (
    <main className="order-flow-page">
      <div className="order-flow-container">
        <nav className="order-flow-breadcrumb" aria-label="Fil d’Ariane">
          <Link to="/">Accueil</Link><i className="bi bi-chevron-right" aria-hidden="true" />
          <Link to="/panier">Panier</Link><i className="bi bi-chevron-right" aria-hidden="true" />
          <span aria-current="page">Validation</span>
        </nav>
        <header className="order-flow-heading">
          <span>FINALISATION</span>
          <h1>Confirmer ma commande</h1>
          <p>Les montants sont recalculés par le serveur à partir des produits et de leurs prix actuels.</p>
        </header>

        {error && <p className="order-flow-alert" role="alert">{error}</p>}
        {!preview?.items?.length ? (
          <section className="order-flow-empty">
            <i className="bi bi-basket2" aria-hidden="true" />
            <h2>Votre panier est vide</h2>
            <Link to="/articles" className="order-flow-primary-button">Découvrir les produits</Link>
          </section>
        ) : !configuration?.sandbox_enabled ? (
          <section className="order-flow-empty">
            <i className="bi bi-shield-lock" aria-hidden="true" />
            <h2>Paiement indisponible</h2>
            <p>Aucun fournisseur de paiement n’est configuré pour cet environnement.</p>
            <Link to="/panier" className="order-flow-secondary-button">Retour au panier</Link>
          </section>
        ) : (
          <form className="checkout-layout" onSubmit={submitOrder}>
            <div className="checkout-main-column">
              <section className="checkout-panel">
                <div className="checkout-panel-heading"><span>01</span><div><h2>Articles commandés</h2><p>Prix confirmés par AgroSphere</p></div></div>
                <div className="checkout-preview-items">
                  {preview.items.map((item) => (
                    <article className="checkout-preview-item" key={item.article}>
                      <span className="checkout-preview-image">
                        {item.product_image ? <img src={item.product_image} alt="" /> : <i className="bi bi-image" aria-hidden="true" />}
                      </span>
                      <span className="checkout-preview-description">
                        <strong>{item.product_name}</strong>
                        <small>{item.seller_name} · {item.quantity} × {formatMoney(item.unit_price)}{item.unit_measure ? ` / ${item.unit_measure}` : ''}</small>
                      </span>
                      <strong className="checkout-preview-subtotal">{formatMoney(item.subtotal)}</strong>
                    </article>
                  ))}
                </div>
              </section>

              <section className="checkout-panel">
                <div className="checkout-panel-heading"><span>02</span><div><h2>Livraison</h2><p>Adresse de réception de la commande</p></div></div>
                <label className="order-flow-label" htmlFor="shipping-address">Adresse complète</label>
                <textarea
                  id="shipping-address"
                  value={shippingAddress}
                  onChange={(event) => setShippingAddress(event.target.value)}
                  rows="3"
                  maxLength="2000"
                  required
                  placeholder="Commune, quartier, avenue, repère…"
                />
              </section>

              <section className="checkout-panel">
                <div className="checkout-panel-heading"><span>03</span><div><h2>Moyen de paiement</h2><p>Paiement simulé dans l’environnement Sandbox</p></div></div>
                <div className="checkout-payment-methods">
                  {configuration.payment_methods.map((method) => (
                    <label className={`checkout-payment-option${paymentMethod === method.value ? ' is-selected' : ''}`} key={method.value}>
                      <input
                        type="radio"
                        name="payment-method"
                        value={method.value}
                        checked={paymentMethod === method.value}
                        onChange={() => setPaymentMethod(method.value)}
                      />
                      <span className="checkout-payment-icon"><i className={`bi ${method.value === 'CARD' ? 'bi-credit-card' : 'bi-phone'}`} aria-hidden="true" /></span>
                      <span><strong>{method.label}</strong><small>Résultat simulable après création</small></span>
                      <i className="bi bi-check-circle-fill checkout-payment-check" aria-hidden="true" />
                    </label>
                  ))}
                </div>
              </section>
            </div>

            <aside className="checkout-summary">
              <h2>Résumé de la commande</h2>
              <div className="checkout-summary-row"><span>{preview.items.reduce((sum, item) => sum + item.quantity, 0)} articles</span><span>{formatMoney(preview.total_amount)}</span></div>
              <div className="checkout-summary-row checkout-summary-total"><strong>Total à payer</strong><strong>{formatMoney(preview.total_amount)}</strong></div>
              <p><i className="bi bi-lock" aria-hidden="true" /> Aucun numéro de carte ni code secret n’est demandé dans le Sandbox.</p>
              <button type="submit" className="order-flow-primary-button" disabled={submitting || !shippingAddress.trim() || !paymentMethod}>
                {submitting ? 'Création en cours…' : 'Créer la commande'}
                {!submitting && <i className="bi bi-arrow-right" aria-hidden="true" />}
              </button>
              <Link className="checkout-back-link" to="/panier">Retourner au panier</Link>
            </aside>
          </form>
        )}
      </div>
    </main>
  )
}
