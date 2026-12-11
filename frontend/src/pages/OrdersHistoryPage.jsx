import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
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
const dateFormat = new Intl.DateTimeFormat('fr-CD', { dateStyle: 'medium', timeStyle: 'short' })
const moneyFormat = new Intl.NumberFormat('fr-CD', { minimumFractionDigits: 0, maximumFractionDigits: 2 })

export default function OrdersHistoryPage() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    apiAuth.get('/orders/').then(({ data }) => {
      if (active) setOrders(Array.isArray(data) ? data : data.results ?? [])
    }).catch((requestError) => {
      if (active) setError(getApiErrorMessage(requestError))
    }).finally(() => {
      if (active) setLoading(false)
    })
    return () => { active = false }
  }, [])

  return (
    <main className="order-flow-page">
      <div className="order-flow-container">
        <nav className="order-flow-breadcrumb" aria-label="Fil d’Ariane">
          <Link to="/">Accueil</Link><i className="bi bi-chevron-right" aria-hidden="true" /><Link to="/compte">Mon espace</Link><i className="bi bi-chevron-right" aria-hidden="true" /><span aria-current="page">Mes commandes</span>
        </nav>
        <header className="order-flow-heading">
          <span>ESPACE ACHETEUR</span>
          <h1>Mes commandes</h1>
          <p>Consultez les détails, le suivi et l’état des paiements de vos commandes.</p>
        </header>

        {error && <p className="order-flow-alert" role="alert">{error}</p>}
        {loading ? <p className="order-flow-loading" role="status">Chargement de votre historique…</p> : orders.length ? (
          <section className="buyer-order-list" aria-label="Historique des commandes">
            {orders.map((order) => (
              <article className="buyer-order-card" key={order.id}>
                <span className="buyer-order-icon"><i className="bi bi-receipt" aria-hidden="true" /></span>
                <div className="buyer-order-info">
                  <div className="buyer-order-title-row"><strong>Commande {order.order_number}</strong><span className={`order-status-badge status-${order.status.toLowerCase()}`}>{orderLabels[order.status] ?? order.status}</span></div>
                  <small>{dateFormat.format(new Date(order.created_at))} · {order.items?.length ?? 0} article(s)</small>
                  <span className="buyer-order-payment">Paiement : {paymentLabels[order.payment_status] ?? order.payment_status}</span>
                </div>
                <strong className="buyer-order-amount">{moneyFormat.format(Number(order.total_amount) || 0)} CDF</strong>
                <Link className="buyer-order-open" to={`/commandes/${order.id}`}>Suivre <i className="bi bi-arrow-right" aria-hidden="true" /></Link>
              </article>
            ))}
          </section>
        ) : (
          <section className="order-flow-empty">
            <i className="bi bi-bag" aria-hidden="true" />
            <h2>Aucune commande pour le moment</h2>
            <p>Une fois votre commande confirmée, son suivi apparaîtra ici.</p>
            <Link to="/articles" className="order-flow-primary-button">Découvrir les produits</Link>
          </section>
        )}
      </div>
    </main>
  )
}
