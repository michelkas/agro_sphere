import { useMemo, useState } from 'react'
import { reportCategories, revenueSeries, topProducts } from '../data/demoData.js'
import { formatCurrency, formatNumber } from '../utils/formatters.js'
import downloadCsv from '../utils/downloadCsv.js'
import MetricCard from '../components/MetricCard.jsx'
import PageHeader from '../components/PageHeader.jsx'
import Panel from '../components/Panel.jsx'
import RevenueChart from '../components/RevenueChart.jsx'

const periodLabels = { week: '7 derniers jours', month: 'Ce mois-ci', year: '6 derniers mois' }

export default function ReportsPage() {
  const [period, setPeriod] = useState('week')
  const series = revenueSeries[period]
  const periodRevenue = useMemo(() => series.reduce((total, item) => total + item.value, 0), [series])
  const periodOrders = period === 'week' ? 32 : period === 'month' ? 128 : 486
  const categories = reportCategories.map((category) => ({
    ...category,
    amount: Math.round(periodRevenue * category.share / 100),
  }))

  function exportReport() {
    downloadCsv('agrosphere-rapport-ventes.csv', [
      ['Rapport AgroSphere', periodLabels[period]],
      [],
      ['Période', 'Chiffre d’affaires CDF'],
      ...series.map((item) => [item.label, item.value]),
      [],
      ['Catégorie', 'Part des ventes (%)', 'Chiffre d’affaires CDF'],
      ...categories.map((item) => [item.label, item.share, item.amount]),
    ])
  }

  return (
    <div className="seller-page seller-reports-page">
      <PageHeader
        eyebrow="Analyse de performance"
        title="Rapports"
        description="Comprenez les performances de votre boutique et identifiez les tendances."
        action={(
          <button type="button" className="seller-button seller-button-primary" onClick={exportReport}>
            <i className="bi bi-download" aria-hidden="true" /> Exporter les données
          </button>
        )}
      />

      <div className="seller-report-periods" role="group" aria-label="Choisir la période du rapport">
        {Object.entries(periodLabels).map(([key, label]) => (
          <button
            type="button"
            key={key}
            className={period === key ? 'is-active' : ''}
            aria-pressed={period === key}
            onClick={() => setPeriod(key)}
          >
            {label}
          </button>
        ))}
        <span className="seller-report-updated"><i className="bi bi-arrow-repeat" aria-hidden="true" /> Mis à jour à l’instant</span>
      </div>

      <section className="seller-metrics-grid" aria-label={`Indicateurs pour ${periodLabels[period]}`}>
        <MetricCard label="Chiffre d’affaires" value={formatCurrency(periodRevenue)} change="12,8 %" icon="bi-wallet2" tone="green" comparison="vs. période précédente" />
        <MetricCard label="Commandes traitées" value={formatNumber(periodOrders)} change="8,2 %" icon="bi-bag-check" tone="blue" comparison="vs. période précédente" />
        <MetricCard label="Panier moyen" value={formatCurrency(26875)} change="3,4 %" icon="bi-cart3" tone="violet" comparison="vs. période précédente" />
        <MetricCard label="Taux de livraison" value="94 %" change="2,1 %" icon="bi-truck" tone="amber" comparison="vs. période précédente" />
      </section>

      <Panel
        title="Chiffre d’affaires"
        description={`Tendance des ventes · ${periodLabels[period]}`}
        className="seller-report-chart-panel"
        action={<span className="seller-report-total"><small>Total de la période</small><strong>{formatCurrency(periodRevenue)}</strong></span>}
      >
        <RevenueChart series={series} />
      </Panel>

      <div className="seller-report-detail-grid">
        <Panel title="Ventes par catégorie" description="Répartition du chiffre d’affaires">
          <div className="seller-category-report-list">
            {categories.map((category) => (
              <div className="seller-category-report" key={category.label}>
                <div className="seller-category-report-heading">
                  <span><i className={`seller-category-dot tone-${category.color}`} />{category.label}</span>
                  <strong>{category.share} %</strong>
                </div>
                <div className="seller-progress-track seller-category-progress">
                  <span className={`tone-${category.color}`} style={{ width: `${category.share}%` }} />
                </div>
                <small>{formatCurrency(category.amount)}</small>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="Meilleures ventes" description={`Produits les plus vendus · ${periodLabels[period]}`}>
          <div className="seller-report-products">
            {topProducts.slice(0, 3).map((product, index) => (
              <div className="seller-report-product" key={product.id}>
                <span className="seller-product-rank">0{index + 1}</span>
                <img src={product.image} alt="" loading="lazy" />
                <span><strong>{product.name}</strong><small>{formatNumber(product.sold)} unités vendues</small></span>
                <strong className="seller-report-product-value">{formatCurrency(product.revenue)}</strong>
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  )
}
