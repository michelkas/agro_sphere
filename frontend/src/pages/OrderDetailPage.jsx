import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import apiAuth from '../services/apiAuth.jsx'
import { getApiErrorMessage } from '../services/auth.js'
import './orders.css'

const orderLabels = {
  PENDING: 'En attente de paiement',
  CONFIRMED: 'Confirmée',
  PROCESSING: 'En préparation',
  SHIPPED: 'Expédiée',
  DELIVERED: 'Livrée',
  CANCELLED: 'Annulée',
  REFUNDED: 'Remboursée',
}
const paymentLabels = {
  PENDING: 'En attente',
  PROCESSING: 'En cours',
  SUCCESS: 'Réussi',
  FAILED: 'Échoué',
  CANCELLED: 'Annulé',
  REFUNDED: 'Remboursé',
}
const stepStatuses = ['CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED']
const scenarioButtons = [
  { value: 'success', label: 'Simuler un succès', icon: 'bi-check-circle' },
  { value: 'failed', label: 'Simuler un échec', icon: 'bi-x-circle' },
  { value: 'cancelled', label: 'Simuler une annulation', icon: 'bi-slash-circle' },
  { value: 'processing', label: 'Simuler un paiement en attente', icon: 'bi-hourglass-split' },
]

function formatMoney(value) {
  return `${new Intl.NumberFormat('fr-CD', { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(Number(value) || 0)} CDF`
}

function createIdempotencyKey() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`
}

export default function OrderDetailPage() {
  const { id } = useParams()
  const [order, setOrder] = useState(null)
  const [sandboxEnabled, setSandboxEnabled] = useState(false)
  const [loading, setLoading] = useState(true)
  const [working, setWorking] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [cancellationReason, setCancellationReason] = useState('')
  const [attemptKey, setAttemptKey] = useState(createIdempotencyKey)

  const loadOrder = useCallback(async () => {
    const { data } = await apiAuth.get(`/orders/${id}/`)
    setOrder(data)
    return data
  }, [id])

  useEffect(() => {
    let active = true
    Promise.all([
      apiAuth.get(`/orders/${id}/`),
      apiAuth.get('/payments/config/'),
    ]).then(([orderResponse, configResponse]) => {
      if (!active) return
      setOrder(orderResponse.data)
      setSandboxEnabled(configResponse.data.sandbox_enabled === true)
    }).catch((requestError) => {
      if (active) setError(getApiErrorMessage(requestError))
    }).finally(() => {
      if (active) setLoading(false)
    })
    return () => { active = false }
  }, [id])

  const latestTransaction = order?.payment?.latest_transaction
  const paymentStatus = order?.payment_status ?? order?.payment?.payment_status
  const canStartPayment = Boolean(
    sandboxEnabled
    && order?.status === 'PENDING'
    && !['SUCCESS', 'PROCESSING'].includes(paymentStatus)
    && !['PENDING', 'PROCESSING'].includes(latestTransaction?.status),
  )
  const canSimulate = Boolean(sandboxEnabled && latestTransaction && ['PENDING', 'PROCESSING'].includes(latestTransaction.status))
  const canCancel = Boolean(
    order
    && ['PENDING', 'CONFIRMED', 'PROCESSING'].includes(order.status)
    && latestTransaction?.status !== 'PROCESSING'
    && paymentStatus !== 'PROCESSING',
  )

  async function startPayment() {
    if (!order) return
    setWorking(true)
    setError('')
    setNotice('')
    try {
      await apiAuth.post(`/orders/${id}/payment-attempts/`, {}, { headers: { 'Idempotency-Key': attemptKey } })
      setAttemptKey(createIdempotencyKey())
      await loadOrder()
      setNotice('La tentative de paiement est prête. Choisissez un scénario Sandbox pour la traiter.')
    } catch (requestError) {
      setError(getApiErrorMessage(requestError))
    } finally {
      setWorking(false)
    }
  }

  async function simulatePayment(scenario) {
    if (!latestTransaction) return
    setWorking(true)
    setError('')
    setNotice('')
    try {
      const { data } = await apiAuth.post(`/payments/transactions/${latestTransaction.id}/sandbox/`, { scenario })
      setOrder(data.order)
      setNotice(data.message)
    } catch (requestError) {
      setError(getApiErrorMessage(requestError))
    } finally {
      setWorking(false)
    }
  }

  async function requestCancellation(event) {
    event.preventDefault()
    if (!cancellationReason.trim()) return
    setWorking(true)
    setError('')
    setNotice('')
    try {
      const { data } = await apiAuth.post(`/orders/${id}/cancel/`, { reason: cancellationReason })
      setOrder(data.order)
      setNotice(data.message)
      setCancellationReason('')
    } catch (requestError) {
      setError(getApiErrorMessage(requestError))
    } finally {
      setWorking(false)
    }
  }

  if (loading) return <main className="order-flow-page"><div className="order-flow-container"><p className="order-flow-loading" role="status">Chargement de la commande…</p></div></main>

  if (!order) {
    return (
      <main className="order-flow-page"><div className="order-flow-container">
        <p className="order-flow-alert" role="alert">{error || 'Cette commande est introuvable.'}</p>
        <Link className="order-flow-secondary-button" to="/commandes">Retour à mes commandes</Link>
      </div></main>
    )
  }

  return (
    <main className="order-flow-page">
      <div className="order-flow-container">
        <nav className="order-flow-breadcrumb" aria-label="Fil d’Ariane">
          <Link to="/">Accueil</Link><i className="bi bi-chevron-right" aria-hidden="true" />
          <Link to="/commandes">Mes commandes</Link><i className="bi bi-chevron-right" aria-hidden="true" />
          <span aria-current="page">{order.order_number}</span>
        </nav>
        <header className="order-detail-heading">
          <div><span className="order-flow-eyebrow">SUIVI DE COMMANDE</span><h1>Commande {order.order_number}</h1><p>Créée le {new Intl.DateTimeFormat('fr-CD', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(order.created_at))}</p></div>
          <span className={`order-status-badge status-${order.status.toLowerCase()}`}>{orderLabels[order.status] ?? order.status}</span>
        </header>

        {error && <p className="order-flow-alert" role="alert">{error}</p>}
        {notice && <p className="order-flow-notice" role="status">{notice}</p>}

        <div className="order-detail-layout">
          <div className="order-detail-main">
            <section className="checkout-panel order-detail-panel">
              <div className="checkout-panel-heading"><span><i className="bi bi-truck" aria-hidden="true" /></span><div><h2>Suivi</h2><p>Progression de votre commande</p></div></div>
              {['CANCELLED', 'REFUNDED'].includes(order.status) ? (
                <p className="order-terminal-status">Cette commande est {orderLabels[order.status]?.toLowerCase()}.</p>
              ) : order.status === 'PENDING' ? (
                <p className="order-pending-status"><i className="bi bi-hourglass-split" aria-hidden="true" /> Votre commande attend la confirmation du paiement.</p>
              ) : (
                <ol className="order-timeline">
                  {stepStatuses.map((step) => {
                    const currentIndex = stepStatuses.indexOf(order.status)
                    const stepIndex = stepStatuses.indexOf(step)
                    return <li className={stepIndex <= currentIndex ? 'is-complete' : ''} key={step}><span><i className="bi bi-check2" aria-hidden="true" /></span><strong>{orderLabels[step]}</strong></li>
                  })}
                </ol>
              )}
            </section>

            <section className="checkout-panel order-detail-panel">
              <div className="checkout-panel-heading"><span><i className="bi bi-basket2" aria-hidden="true" /></span><div><h2>Articles commandés</h2><p>Prix enregistrés au moment de la commande</p></div></div>
              <div className="checkout-preview-items">
                {order.items.map((item) => (
                  <article className="checkout-preview-item" key={item.id}>
                    <span className="checkout-preview-image">{item.product_image_url ? <img src={item.product_image_url} alt="" /> : <i className="bi bi-image" aria-hidden="true" />}</span>
                    <span className="checkout-preview-description"><strong>{item.product_name}</strong><small>{item.seller_name} · {item.quantity} × {formatMoney(item.unit_price)}{item.unit_measure ? ` / ${item.unit_measure}` : ''}</small></span>
                    <strong className="checkout-preview-subtotal">{formatMoney(item.subtotal)}</strong>
                  </article>
                ))}
              </div>
            </section>

            <section className="checkout-panel order-detail-panel">
              <div className="checkout-panel-heading"><span><i className="bi bi-geo-alt" aria-hidden="true" /></span><div><h2>Livraison</h2><p>Adresse indiquée pour cette commande</p></div></div>
              <p className="order-shipping-address">{order.shipping_address}</p>
              {order.cancellation_requested_at && order.status === 'REFUNDED' && <p className="order-terminal-status"><i className="bi bi-check-circle" aria-hidden="true" /> Demande traitée : le paiement a été remboursé.</p>}
              {order.cancellation_requested_at && !['REFUNDED', 'CANCELLED'].includes(order.status) && <p className="order-pending-status"><i className="bi bi-hourglass-split" aria-hidden="true" /> Demande d’annulation en examen : {order.cancellation_reason}</p>}
            </section>

            <section className="checkout-panel order-detail-panel">
              <div className="checkout-panel-heading"><span><i className="bi bi-credit-card" aria-hidden="true" /></span><div><h2>Paiement</h2><p>{order.payment?.payment_method === 'MOBILE_MONEY' ? 'Mobile Money' : 'Carte bancaire'} · {order.payment?.currency ?? 'CDF'}</p></div></div>
              <div className="order-payment-summary">
                <span>État <strong className={`order-payment-state payment-${paymentStatus?.toLowerCase()}`}>{paymentLabels[paymentStatus] ?? paymentStatus}</strong></span>
                <span>Montant <strong>{formatMoney(order.payment?.amount ?? order.total_amount)}</strong></span>
                {order.payment?.transaction_reference && <span>Référence <strong>{order.payment.transaction_reference}</strong></span>}
              </div>
              {order.payment?.transactions?.length > 0 && (
                <div className="order-transactions">
                  <h3>Tentatives de paiement</h3>
                  {order.payment.transactions.map((attempt) => (
                    <div className="order-transaction-row" key={attempt.id}>
                      <span><strong>{attempt.reference}</strong><small>{new Intl.DateTimeFormat('fr-CD', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(attempt.created_at))}</small></span>
                      <span className={`order-payment-state payment-${attempt.status.toLowerCase()}`}>{paymentLabels[attempt.status] ?? attempt.status}</span>
                      <strong>{formatMoney(attempt.amount)}</strong>
                    </div>
                  ))}
                </div>
              )}

              {canStartPayment && (
                <div className="order-payment-action">
                  <p>{latestTransaction ? 'La dernière tentative n’a pas abouti. Vous pouvez en démarrer une nouvelle.' : 'Démarrez une tentative sécurisée pour cette commande.'}</p>
                  <button type="button" className="order-flow-primary-button" onClick={startPayment} disabled={working}>
                    {working ? 'Préparation…' : 'Lancer le paiement'}
                  </button>
                </div>
              )}
              {canSimulate && (
                <div className="sandbox-panel">
                  <span className="sandbox-label"><i className="bi bi-flask" aria-hidden="true" /> SANDBOX · AUCUN ARGENT RÉEL</span>
                  <p>Choisissez un scénario de test. Le serveur Sandbox détermine et enregistre le résultat.</p>
                  <div className="sandbox-actions">
                    {scenarioButtons.map((scenario) => (
                      <button type="button" key={scenario.value} onClick={() => simulatePayment(scenario.value)} disabled={working}>
                        <i className={`bi ${scenario.icon}`} aria-hidden="true" /> {scenario.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {!sandboxEnabled && paymentStatus !== 'SUCCESS' && paymentStatus !== 'REFUNDED' && (
                <p className="order-flow-alert">Le traitement de paiement n’est pas configuré dans cet environnement.</p>
              )}
            </section>
          </div>

          <aside className="checkout-summary order-total-card">
            <h2>Total de la commande</h2>
            <div className="checkout-summary-row"><span>Sous-total</span><span>{formatMoney(order.total_amount)}</span></div>
            <div className="checkout-summary-row checkout-summary-total"><strong>Total</strong><strong>{formatMoney(order.total_amount)}</strong></div>
            {canCancel && (
              <form className="order-cancel-form" onSubmit={requestCancellation}>
                <label className="order-flow-label" htmlFor="cancel-reason">Annulation</label>
                <textarea id="cancel-reason" rows="2" maxLength="500" required value={cancellationReason} onChange={(event) => setCancellationReason(event.target.value)} placeholder="Motif de la demande" />
                <button type="submit" className="order-flow-secondary-button" disabled={working || !cancellationReason.trim()}>
                  {order.status === 'PENDING' ? 'Annuler cette commande' : 'Demander une annulation'}
                </button>
              </form>
            )}
            <Link className="checkout-back-link" to="/commandes">Retour à mes commandes</Link>
          </aside>
        </div>
      </div>
    </main>
  )
}
