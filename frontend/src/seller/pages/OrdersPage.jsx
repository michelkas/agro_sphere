import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { initialOrders } from '../data/demoData.js'
import { formatCurrency, formatNumber } from '../utils/formatters.js'
import usePersistedState from '../utils/usePersistedState.js'
import downloadCsv from '../utils/downloadCsv.js'
import MetricCard from '../components/MetricCard.jsx'
import OrderDetailsModal from '../components/OrderDetailsModal.jsx'
import OrderTable from '../components/OrderTable.jsx'
import PageHeader from '../components/PageHeader.jsx'
import Panel from '../components/Panel.jsx'
import Toast from '../components/Toast.jsx'

export default function OrdersPage() {
  const [orders, setOrders] = usePersistedState('agrosphere.seller.orders', initialOrders)
  const [searchParams, setSearchParams] = useSearchParams()
  const search = searchParams.get('search') ?? ''
  const [statusFilter, setStatusFilter] = useState('Tous les statuts')
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [toastMessage, setToastMessage] = useState('')

  const filteredOrders = useMemo(() => orders.filter((order) => {
    const matchesSearch = `${order.id} ${order.customer}`.toLocaleLowerCase('fr').includes(search.toLocaleLowerCase('fr'))
    return matchesSearch && (statusFilter === 'Tous les statuts' || order.status === statusFilter)
  }), [orders, search, statusFilter])

  const pendingCount = orders.filter((order) => order.status === 'À confirmer').length
  const processingCount = orders.filter((order) => order.status === 'En préparation').length
  const totalRevenue = orders.filter((order) => order.status !== 'Annulée').reduce((sum, order) => sum + order.total, 0)

  useEffect(() => {
    if (!toastMessage) return undefined
    const timeout = window.setTimeout(() => setToastMessage(''), 3200)
    return () => window.clearTimeout(timeout)
  }, [toastMessage])

  function updateSearch(value) {
    if (value) setSearchParams({ search: value }, { replace: true })
    else setSearchParams({}, { replace: true })
  }

  function changeStatus(orderId, status) {
    setOrders((current) => current.map((order) => order.id === orderId ? { ...order, status } : order))
    setSelectedOrder((current) => current?.id === orderId ? { ...current, status } : current)
    setToastMessage(`Le statut de ${orderId} a été mis à jour.`)
  }

  function exportOrders() {
    downloadCsv('agrosphere-commandes.csv', [
      ['Commande', 'Client', 'Date', 'Articles', 'Montant CDF', 'Statut', 'Paiement'],
      ...filteredOrders.map((order) => [order.id, order.customer, order.date, order.itemCount, order.total, order.status, order.payment]),
    ])
  }

  return (
    <div className="seller-page seller-orders-page">
      <PageHeader
        eyebrow="Gestion des ventes"
        title="Commandes"
        description="Consultez les commandes et suivez leur préparation jusqu’à la livraison."
        action={(
          <button type="button" className="seller-button seller-button-secondary" onClick={exportOrders}>
            <i className="bi bi-download" aria-hidden="true" /> Exporter
          </button>
        )}
      />

      <section className="seller-metrics-grid seller-metrics-grid-compact" aria-label="Résumé des commandes">
        <MetricCard label="Commandes reçues" value={formatNumber(orders.length)} change="Enregistrées" comparison="dans votre espace vendeur" icon="bi-receipt" tone="blue" trend="neutral" />
        <MetricCard label="À confirmer" value={formatNumber(pendingCount)} change="À traiter" comparison="commandes en attente" icon="bi-hourglass-split" tone="amber" trend="neutral" />
        <MetricCard label="En préparation" value={formatNumber(processingCount)} change="En cours" comparison="commandes à préparer" icon="bi-box-seam" tone="violet" trend="neutral" />
        <MetricCard label="Ventes nettes" value={formatCurrency(totalRevenue)} change="12,8 %" icon="bi-wallet2" tone="green" />
      </section>

      <Panel className="seller-orders-panel">
        <div className="seller-inventory-toolbar">
          <div className="seller-inventory-search">
            <i className="bi bi-search" aria-hidden="true" />
            <input
              type="search"
              aria-label="Rechercher une commande"
              placeholder="Rechercher par numéro ou client…"
              value={search}
              onChange={(event) => updateSearch(event.target.value)}
            />
          </div>
          <label className="seller-filter-select">
            <span className="visually-hidden">Filtrer les commandes par statut</span>
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              {['Tous les statuts', 'À confirmer', 'En préparation', 'Expédiée', 'Livrée', 'Annulée'].map((status) => <option key={status}>{status}</option>)}
            </select>
          </label>
        </div>
        <div className="seller-table-caption"><span>{filteredOrders.length} commande{filteredOrders.length > 1 ? 's' : ''}</span><span>Les commandes récentes apparaissent en premier</span></div>
        <OrderTable orders={filteredOrders} onView={setSelectedOrder} onStatusChange={changeStatus} />
      </Panel>

      <OrderDetailsModal
        order={selectedOrder}
        onClose={() => setSelectedOrder(null)}
        onStatusChange={changeStatus}
      />
      <Toast message={toastMessage} onClose={() => setToastMessage('')} />
    </div>
  )
}
