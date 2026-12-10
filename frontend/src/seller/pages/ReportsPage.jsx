import { useEffect, useMemo, useState } from 'react'
import apiAuth from '../../services/apiAuth.jsx'
import { getApiErrorMessage } from '../../services/auth.js'
import { formatCurrency, formatNumber } from '../utils/formatters.js'
import downloadCsv from '../utils/downloadCsv.js'
import MetricCard from '../components/MetricCard.jsx'
import PageHeader from '../components/PageHeader.jsx'
import Panel from '../components/Panel.jsx'
import RevenueChart from '../components/RevenueChart.jsx'

const periodLabels = { week: '7 derniers jours', month: '6 dernières semaines', year: '6 derniers mois' }
const orderStatus = { CANCELLED: 'Annulée' }
const dateFormatter = new Intl.DateTimeFormat('fr-CD', { day: 'numeric', month: 'short' })
const monthFormatter = new Intl.DateTimeFormat('fr-CD', { month: 'short' })

function orderTotal(order) {
  return order.items.reduce((sum, item) => sum + Number(item.subtotal || 0), 0)
}

function inSelectedPeriod(date, period, now) {
  const elapsed = now.getTime() - date.getTime()
  if (elapsed < 0) return false
  if (period === 'week') return elapsed <= 7 * 24 * 60 * 60 * 1000
  if (period === 'month') return elapsed <= 42 * 24 * 60 * 60 * 1000
  const start = new Date(now.getFullYear(), now.getMonth() - 5, 1)
  return date >= start
}

function makeSeries(orders, period, now) {
  const buckets = period === 'week' ? 7 : 6
  const entries = Array.from({ length: buckets }, (_, index) => {
    if (period === 'week') {
      const date = new Date(now)
      date.setDate(now.getDate() - (buckets - index - 1))
      date.setHours(0, 0, 0, 0)
      return { date, label: new Intl.DateTimeFormat('fr-CD', { weekday: 'short' }).format(date), value: 0 }
    }
    if (period === 'month') {
      const date = new Date(now)
      date.setDate(now.getDate() - (buckets - index - 1) * 7)
      date.setHours(0, 0, 0, 0)
      return { date, label: dateFormatter.format(date), value: 0 }
    }
    const date = new Date(now.getFullYear(), now.getMonth() - (buckets - index - 1), 1)
    return { date, label: monthFormatter.format(date), value: 0 }
  })

  orders.forEach((order) => {
    const date = new Date(order.date)
    let index
    if (period === 'week') {
      const orderDay = new Date(date)
      orderDay.setHours(0, 0, 0, 0)
      index = Math.round((orderDay.getTime() - entries[0].date.getTime()) / (24 * 60 * 60 * 1000))
    } else if (period === 'month') {
      index = Math.floor((date.getTime() - entries[0].date.getTime()) / (7 * 24 * 60 * 60 * 1000))
    } else {
      index = (date.getFullYear() - entries[0].date.getFullYear()) * 12 + date.getMonth() - entries[0].date.getMonth()
    }
    if (entries[index]) entries[index].value += orderTotal(order)
  })
  return entries.map(({ label, value }) => ({ label, value }))
}

export default function ReportsPage() {
  const [period, setPeriod] = useState('week')
  const [orders, setOrders] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    apiAuth.get('/seller/orders/')
      .then(({ data }) => {
        const items = Array.isArray(data) ? data : data.results ?? []
        if (active) setOrders(items.filter((order) => orderStatus[order.status] !== 'Annulée'))
      })
      .catch((requestError) => { if (active) setError(getApiErrorMessage(requestError)) })
      .finally(() => { if (active) setIsLoading(false) })
    return () => { active = false }
  }, [])

  const [now] = useState(() => new Date())
  const periodOrders = orders.filter((order) => inSelectedPeriod(new Date(order.date), period, now))
  const series = useMemo(() => makeSeries(periodOrders, period, now), [periodOrders, period, now])
  const periodRevenue = series.reduce((total, item) => total + item.value, 0)
  const averageOrder = periodOrders.length ? periodRevenue / periodOrders.length : 0
  const deliveredCount = periodOrders.filter((order) => order.status === 'DELIVERED').length
  const deliveryRate = periodOrders.length ? Math.round(deliveredCount * 100 / periodOrders.length) : 0

  const categoryTotals = new Map()
  const productTotals = new Map()
  periodOrders.forEach((order) => order.items.forEach((item) => {
    const amount = Number(item.subtotal || 0)
    const category = item.category_name || 'Autres'
    categoryTotals.set(category, (categoryTotals.get(category) ?? 0) + amount)
    const current = productTotals.get(item.product_name) ?? { sold: 0, revenue: 0 }
    current.sold += Number(item.quantity || 0)
    current.revenue += amount
    productTotals.set(item.product_name, current)
  }))
  const categories = [...categoryTotals.entries()].map(([label, amount]) => ({
    label,
    amount,
    share: periodRevenue ? Math.round(amount * 100 / periodRevenue) : 0,
  })).sort((a, b) => b.amount - a.amount)
  const topProducts = [...productTotals.entries()].map(([name, stats]) => ({ name, ...stats })).sort((a, b) => b.revenue - a.revenue).slice(0, 5)

  function exportReport() {
    downloadCsv('agrosphere-rapport-ventes.csv', [
      ['Rapport AgroSphere', periodLabels[period]],
      [],
      ['Période', 'Ventes CDF'],
      ...series.map((item) => [item.label, item.value]),
      [],
      ['Catégorie', 'Part des ventes (%)', 'Ventes CDF'],
      ...categories.map((item) => [item.label, item.share, item.amount]),
    ])
  }

  return (
    <div className="seller-page seller-reports-page">
      <PageHeader
        eyebrow="Analyse de performance"
        title="Rapports"
        description="Analysez les commandes et les ventes liées aux produits de votre boutique."
        action={(
          <button type="button" className="seller-button seller-button-primary" onClick={exportReport} disabled={isLoading || orders.length === 0}>
            <i className="bi bi-download" aria-hidden="true" /> Exporter les données
          </button>
        )}
      />

      {error ? <p className="seller-page-error" role="alert">{error}</p> : null}

      <div className="seller-report-periods" role="group" aria-label="Choisir la période du rapport">
        {Object.entries(periodLabels).map(([key, label]) => (
          <button type="button" key={key} className={period === key ? 'is-active' : ''} aria-pressed={period === key} onClick={() => setPeriod(key)}>{label}</button>
        ))}
        <span className="seller-report-updated"><i className="bi bi-arrow-repeat" aria-hidden="true" /> Mis à jour depuis les commandes</span>
      </div>

      <section className="seller-metrics-grid" aria-label={`Indicateurs pour ${periodLabels[period]}`}>
        <MetricCard label="Ventes" value={isLoading ? '—' : formatCurrency(periodRevenue)} change="Articles vendus" comparison="hors commandes annulées" icon="bi-wallet2" tone="green" trend="neutral" />
        <MetricCard label="Commandes" value={isLoading ? '—' : formatNumber(periodOrders.length)} change="Sur la période" comparison={periodLabels[period]} icon="bi-bag-check" tone="blue" trend="neutral" />
        <MetricCard label="Vente moyenne" value={isLoading ? '—' : formatCurrency(averageOrder)} change="Par commande" comparison="sur la période choisie" icon="bi-cart3" tone="violet" trend="neutral" />
        <MetricCard label="Livrées" value={isLoading ? '—' : `${deliveryRate} %`} change={`${deliveredCount} commande${deliveredCount > 1 ? 's' : ''}`} comparison="sur la période choisie" icon="bi-truck" tone="amber" trend="neutral" />
      </section>

      <Panel
        title="Chiffre d’affaires"
        description={`Ventes enregistrées · ${periodLabels[period]}`}
        className="seller-report-chart-panel"
        action={<span className="seller-report-total"><small>Total de la période</small><strong>{isLoading ? '—' : formatCurrency(periodRevenue)}</strong></span>}
      >
        {isLoading ? <div className="seller-inventory-loading" role="status">Chargement des ventes…</div> : periodRevenue ? <RevenueChart series={series} /> : <p className="seller-no-alerts">Aucune vente enregistrée sur cette période.</p>}
      </Panel>

      <div className="seller-report-detail-grid">
        <Panel title="Ventes par catégorie" description="Répartition des articles vendus">
          {categories.length ? <div className="seller-category-report-list">
            {categories.map((category, index) => (
              <div className="seller-category-report" key={category.label}>
                <div className="seller-category-report-heading"><span><i className={`seller-category-dot tone-${['green', 'lime', 'amber', 'blue'][index % 4]}`} />{category.label}</span><strong>{category.share} %</strong></div>
                <div className="seller-progress-track seller-category-progress"><span className={`tone-${['green', 'lime', 'amber', 'blue'][index % 4]}`} style={{ width: `${category.share}%` }} /></div>
                <small>{formatCurrency(category.amount)}</small>
              </div>
            ))}
          </div> : <p className="seller-no-alerts">Aucune catégorie vendue sur cette période.</p>}
        </Panel>

        <Panel title="Meilleures ventes" description={`Produits les plus vendus · ${periodLabels[period]}`}>
          {topProducts.length ? <div className="seller-report-products">
            {topProducts.map((product, index) => (
              <div className="seller-report-product" key={product.name}>
                <span className="seller-product-rank">{String(index + 1).padStart(2, '0')}</span>
                <span className="seller-report-product-copy"><strong>{product.name}</strong><small>{formatNumber(product.sold)} unité{product.sold > 1 ? 's' : ''} vendue{product.sold > 1 ? 's' : ''}</small></span>
                <strong className="seller-report-product-value">{formatCurrency(product.revenue)}</strong>
              </div>
            ))}
          </div> : <p className="seller-no-alerts">Aucun produit vendu sur cette période.</p>}
        </Panel>
      </div>
    </div>
  )
}
