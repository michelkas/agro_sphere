import { useNavigate } from 'react-router-dom'
import { initialOrders, initialProducts, orderStatusSummary, revenueSeries, topProducts } from '../data/demoData.js'
import { formatCurrency, formatNumber, getStockStatus } from '../utils/formatters.js'
import usePersistedState from '../utils/usePersistedState.js'
import { useSellerProfile } from '../context/SellerContext.jsx'
import MetricCard from '../components/MetricCard.jsx'
import OrderTable from '../components/OrderTable.jsx'
import PageHeader from '../components/PageHeader.jsx'
import Panel from '../components/Panel.jsx'
import RevenueChart from '../components/RevenueChart.jsx'
import StatusBadge from '../components/StatusBadge.jsx'

export default function SellerDashboard() {
  const navigate = useNavigate()
  const { profile } = useSellerProfile()
  const [orders] = usePersistedState('agrosphere.seller.orders', initialOrders)
  const [products] = usePersistedState('agrosphere.seller.inventory', initialProducts)
  const lowStockProducts = products.filter((product) => getStockStatus(product) !== 'Disponible')
  const firstName = profile.owner.trim().split(/\s+/)[0]
  const today = new Intl.DateTimeFormat('fr-CD', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date())

  return (
    <div className="seller-page seller-dashboard-page">
      <PageHeader
        eyebrow={today}
        title={`Bonjour, ${firstName} 👋`}
        description="Voici ce qui se passe dans votre boutique cette semaine."
        action={(
          <button type="button" className="seller-button seller-button-secondary" onClick={() => navigate('/seller/reports')}>
            <i className="bi bi-bar-chart-line" aria-hidden="true" /> Consulter les rapports
          </button>
        )}
      />

      <section className="seller-metrics-grid" aria-label="Indicateurs de la boutique">
        <MetricCard label="Chiffre d’affaires" value={formatCurrency(3600000)} change="12,8 %" icon="bi-wallet2" tone="green" />
        <MetricCard label="Commandes reçues" value={formatNumber(128)} change="8,2 %" icon="bi-bag-check" tone="blue" />
        <MetricCard label="Produits au catalogue" value={formatNumber(products.length)} change="Inventaire" comparison="articles suivis" icon="bi-box-seam" tone="violet" trend="neutral" />
        <MetricCard label="Stock à surveiller" value={formatNumber(lowStockProducts.length)} change="À vérifier" comparison="produits sous le seuil d’alerte" icon="bi-exclamation-triangle" tone="amber" trend="neutral" />
      </section>

      <div className="seller-dashboard-primary-grid">
        <Panel
          title="Évolution des ventes"
          description="Chiffre d’affaires des 7 derniers jours"
          className="seller-chart-panel"
          action={<span className="seller-panel-period"><i className="bi bi-calendar3" aria-hidden="true" /> 7 derniers jours</span>}
        >
          <div className="seller-chart-summary">
            <strong>{formatCurrency(3600000)}</strong>
            <span className="seller-inline-positive"><i className="bi bi-arrow-up-right" aria-hidden="true" /> 12,8 %</span>
            <small>comparé à la semaine dernière</small>
          </div>
          <RevenueChart series={revenueSeries.week} />
        </Panel>

        <Panel
          title="Suivi des commandes"
          description="État de vos ventes en cours"
          className="seller-order-summary-panel"
          action={<button type="button" className="seller-text-link" onClick={() => navigate('/seller/orders')}>Voir tout <i className="bi bi-arrow-right" aria-hidden="true" /></button>}
        >
          <div className="seller-order-total"><strong>128</strong><span>commandes ce mois</span><span className="seller-order-total-icon"><i className="bi bi-bag-check" aria-hidden="true" /></span></div>
          <div className="seller-order-status-list">
            {orderStatusSummary.map((item) => (
              <div className="seller-order-status-row" key={item.label}>
                <span className={`seller-status-dot tone-${item.color}`} />
                <span>{item.label}</span>
                <strong>{item.count}</strong>
              </div>
            ))}
          </div>
          <div className="seller-order-completion">
            <div><span>Taux de traitement</span><strong>94 %</strong></div>
            <div className="seller-progress-track"><span style={{ width: '94%' }} /></div>
          </div>
        </Panel>
      </div>

      <div className="seller-dashboard-secondary-grid">
        <Panel
          title="Produits les plus vendus"
          description="Vos meilleures performances ce mois"
          action={<button type="button" className="seller-text-link" onClick={() => navigate('/seller/reports')}>Voir le rapport <i className="bi bi-arrow-right" aria-hidden="true" /></button>}
        >
          <div className="seller-top-products-list">
            {topProducts.map((product, index) => (
              <div className="seller-top-product" key={product.id}>
                <span className="seller-product-rank">0{index + 1}</span>
                <img src={product.image} alt="" loading="lazy" />
                <span className="seller-top-product-copy"><strong>{product.name}</strong><small>{product.sold} unités vendues</small></span>
                <strong className="seller-top-product-revenue">{formatCurrency(product.revenue)}</strong>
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
            <div><strong>{lowStockProducts.length} produit{lowStockProducts.length > 1 ? 's' : ''} à surveiller</strong><span>Leur stock est sous votre seuil d’alerte.</span></div>
            <span className="seller-alert-count">{lowStockProducts.length}</span>
          </div>
          <div className="seller-alert-product-list">
            {lowStockProducts.length ? lowStockProducts.slice(0, 3).map((product) => (
              <div className="seller-alert-product" key={product.name}>
                <span><strong>{product.name}</strong><small>{product.stock} {product.unit} restants</small></span>
                <StatusBadge status={getStockStatus(product)} />
              </div>
            )) : <p className="seller-no-alerts">Tous vos produits ont un stock suffisant.</p>}
          </div>
        </Panel>
      </div>

      <Panel
        title="Commandes récentes"
        description="Les dernières commandes de votre boutique"
        className="seller-recent-orders-panel"
        action={<button type="button" className="seller-text-link" onClick={() => navigate('/seller/orders')}>Toutes les commandes <i className="bi bi-arrow-right" aria-hidden="true" /></button>}
      >
        <OrderTable orders={orders.slice(0, 4)} onView={() => navigate('/seller/orders')} compact />
      </Panel>
    </div>
  )
}
