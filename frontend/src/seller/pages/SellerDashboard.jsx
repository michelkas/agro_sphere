import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import apiAuth from '../../services/apiAuth.jsx'
import { getApiErrorMessage } from '../../services/auth.js'
import { formatCurrency, formatNumber, getStockStatus } from '../utils/formatters.js'
import { useSellerProfile } from '../context/SellerContext.jsx'
import MetricCard from '../components/MetricCard.jsx'
import OrderTable from '../components/OrderTable.jsx'
import PageHeader from '../components/PageHeader.jsx'
import Panel from '../components/Panel.jsx'
import StatusBadge from '../components/StatusBadge.jsx'

const orderStatus = {
  PENDING: 'À confirmer',
  CONFIRMED: 'Confirmée',
  PROCESSING: 'En préparation',
  SHIPPED: 'Expédiée',
  DELIVERED: 'Livrée',
  CANCELLED: 'Annulée',
  REFUNDED: 'Remboursée',
}
const paymentStatus = { PENDING: 'En attente', PROCESSING: 'En cours', SUCCESS: 'Payé', PAID: 'Payé', FAILED: 'Échoué', CANCELLED: 'Annulé', REFUNDED: 'Remboursé' }
const dateFormatter = new Intl.DateTimeFormat('fr-CD', { dateStyle: 'medium', timeStyle: 'short' })

function normalizeOrder(order) {
  const customer = order.customer
  return {
    id: order.id,
    customer,
    initials: customer.split(/\s+/).slice(0, 2).map((part) => part[0] ?? '').join('').toUpperCase(),
    date: order.date ? dateFormatter.format(new Date(order.date)) : '—',
    itemCount: Number(order.item_count || 0),
    total: Number(order.total || 0),
    status: orderStatus[order.status] ?? order.status,
    payment: paymentStatus[order.payment] ?? order.payment,
    items: order.items.map((item) => `${item.product_name} × ${item.quantity}`),
  }
}

export default function SellerDashboard() {
  const navigate = useNavigate()
  const { profile } = useSellerProfile()
  const [products, setProducts] = useState([])
  const [orders, setOrders] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const lowStockProducts = products.filter((product) => getStockStatus(product) !== 'Disponible')
  const firstName = profile.owner.trim().split(/\s+/)[0]
  const today = new Intl.DateTimeFormat('fr-CD', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date())

  useEffect(() => {
    let active = true
    async function loadDashboard() {
      setIsLoading(true)
      try {
        const [productResponse, orderResponse] = await Promise.all([
          apiAuth.get('/marketplace/articles/mine/'),
          apiAuth.get('/seller/orders/'),
        ])
        const productItems = Array.isArray(productResponse.data) ? productResponse.data : productResponse.data.results ?? []
        const orderItems = Array.isArray(orderResponse.data) ? orderResponse.data : orderResponse.data.results ?? []
        if (active) {
          setProducts(productItems.map((article) => ({
            id: article.id,
            name: article.name,
            stock: Number(article.stock?.quantity ?? 0),
            minStock: Number(article.stock?.min_quantity ?? 0),
            unit: article.unit_measure || 'unité',
          })))
          setOrders(orderItems.map(normalizeOrder))
        }
      } catch (requestError) {
        if (active) setError(getApiErrorMessage(requestError))
      } finally {
        if (active) setIsLoading(false)
      }
    }
    loadDashboard()
    return () => { active = false }
  }, [])

  const pendingCount = orders.filter((order) => ['À confirmer', 'Confirmée'].includes(order.status)).length
  const revenue = useMemo(() => orders.filter((order) => order.payment === 'Payé' && order.status !== 'Remboursée').reduce((sum, order) => sum + order.total, 0), [orders])
  const statusSummary = [
    { label: 'À confirmer', count: orders.filter((order) => ['À confirmer', 'Confirmée'].includes(order.status)).length, color: 'amber' },
    { label: 'En préparation', count: orders.filter((order) => order.status === 'En préparation').length, color: 'blue' },
    { label: 'Expédiées', count: orders.filter((order) => order.status === 'Expédiée').length, color: 'violet' },
    { label: 'Livrées', count: orders.filter((order) => order.status === 'Livrée').length, color: 'green' },
  ]

  return (
    <div className="seller-page seller-dashboard-page">
      <PageHeader
        eyebrow={today}
        title={`Bonjour, ${firstName} 👋`}
        description="Voici l’activité réelle de votre boutique sur AgroSphere."
        action={(
          <button type="button" className="seller-button seller-button-secondary" onClick={() => navigate('/seller/inventory')}>
            <i className="bi bi-box-seam" aria-hidden="true" /> Gérer mes produits
          </button>
        )}
      />

      {error ? <p className="seller-page-error" role="alert">{error}</p> : null}

      <section className="seller-metrics-grid" aria-label="Indicateurs de la boutique">
        <MetricCard label="Ventes associées" value={isLoading ? '—' : formatCurrency(revenue)} change="Commandes reçues" comparison="somme de vos articles" icon="bi-wallet2" tone="green" trend="neutral" />
        <MetricCard label="Commandes reçues" value={isLoading ? '—' : formatNumber(orders.length)} change="À traiter" comparison={`${pendingCount} en attente de traitement`} icon="bi-bag-check" tone="blue" trend="neutral" />
        <MetricCard label="Produits au catalogue" value={isLoading ? '—' : formatNumber(products.length)} change="Inventaire" comparison="articles enregistrés" icon="bi-box-seam" tone="violet" trend="neutral" />
        <MetricCard label="Stock à surveiller" value={isLoading ? '—' : formatNumber(lowStockProducts.length)} change="À vérifier" comparison="ruptures et stocks faibles" icon="bi-exclamation-triangle" tone="amber" trend="neutral" />
      </section>

      <div className="seller-dashboard-primary-grid">
        <Panel
          title="Suivi des commandes"
          description="État des commandes contenant vos produits"
          action={<button type="button" className="seller-text-link" onClick={() => navigate('/seller/orders')}>Voir tout <i className="bi bi-arrow-right" aria-hidden="true" /></button>}
        >
          <div className="seller-order-total"><strong>{isLoading ? '—' : formatNumber(orders.length)}</strong><span>commandes enregistrées</span><span className="seller-order-total-icon"><i className="bi bi-bag-check" aria-hidden="true" /></span></div>
          <div className="seller-order-status-list">
            {statusSummary.map((item) => (
              <div className="seller-order-status-row" key={item.label}>
                <span className={`seller-status-dot tone-${item.color}`} />
                <span>{item.label}</span>
                <strong>{isLoading ? '—' : item.count}</strong>
              </div>
            ))}
          </div>
        </Panel>

        <Panel
          title="État de l’inventaire"
          description="Les produits à réapprovisionner"
          action={<button type="button" className="seller-text-link" onClick={() => navigate('/seller/inventory')}>Gérer le stock <i className="bi bi-arrow-right" aria-hidden="true" /></button>}
        >
          <div className="seller-inventory-alerts">
            <div className="seller-inventory-alert-icon"><i className="bi bi-box-seam" aria-hidden="true" /></div>
            <div><strong>{isLoading ? 'Chargement…' : `${lowStockProducts.length} produit${lowStockProducts.length > 1 ? 's' : ''} à surveiller`}</strong><span>Le stock atteint votre seuil d’alerte.</span></div>
            <span className="seller-alert-count">{isLoading ? '—' : lowStockProducts.length}</span>
          </div>
          <div className="seller-alert-product-list">
            {lowStockProducts.length ? lowStockProducts.slice(0, 4).map((product) => (
              <div className="seller-alert-product" key={product.id}>
                <span><strong>{product.name}</strong><small>{product.stock} {product.unit} restants</small></span>
                <StatusBadge status={getStockStatus(product)} />
              </div>
            )) : <p className="seller-no-alerts">{isLoading ? 'Chargement de votre inventaire…' : 'Aucun stock faible pour le moment.'}</p>}
          </div>
        </Panel>
      </div>

      <Panel
        title="Commandes récentes"
        description="Les dernières commandes de votre boutique"
        className="seller-recent-orders-panel"
        action={<button type="button" className="seller-text-link" onClick={() => navigate('/seller/orders')}>Toutes les commandes <i className="bi bi-arrow-right" aria-hidden="true" /></button>}
      >
        {isLoading ? <div className="seller-inventory-loading" role="status">Chargement des commandes…</div> : <OrderTable orders={orders.slice(0, 4)} onView={() => navigate('/seller/orders')} compact />}
      </Panel>
    </div>
  )
}
