import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import apiAuth from '../../services/apiAuth.jsx'
import { getApiErrorMessage } from '../../services/auth.js'
import { formatCurrency, formatNumber } from '../utils/formatters.js'
import downloadCsv from '../utils/downloadCsv.js'
import MetricCard from '../components/MetricCard.jsx'
import OrderDetailsModal from '../components/OrderDetailsModal.jsx'
import OrderTable from '../components/OrderTable.jsx'
import PageHeader from '../components/PageHeader.jsx'
import Panel from '../components/Panel.jsx'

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
const nextSellerStatuses = {
  CONFIRMED: [{ value: 'PROCESSING', label: 'En préparation' }],
  PROCESSING: [{ value: 'SHIPPED', label: 'Expédiée' }],
  SHIPPED: [{ value: 'DELIVERED', label: 'Livrée' }],
}
const dateFormatter = new Intl.DateTimeFormat('fr-CD', { dateStyle: 'medium', timeStyle: 'short' })

function initialsFor(name) {
  return name.split(/\s+/).slice(0, 2).map((part) => part[0] ?? '').join('').toUpperCase()
}

function normalizeOrder(order) {
  return {
    id: order.order_uuid,
    displayId: order.id,
    customer: order.customer,
    initials: initialsFor(order.customer),
    date: order.date ? dateFormatter.format(new Date(order.date)) : '—',
    itemCount: Number(order.item_count || 0),
    total: Number(order.total || 0),
    status: orderStatus[order.status] ?? order.status,
    statusCode: order.status,
    payment: paymentStatus[order.payment] ?? order.payment,
    items: order.items,
    shippingAddress: order.shipping_address,
    nextStatuses: nextSellerStatuses[order.status] ?? [],
  }
}

export default function OrdersPage() {
  const [orders, setOrders] = useState([])
  const [searchParams, setSearchParams] = useSearchParams()
  const search = searchParams.get('search') ?? ''
  const [statusFilter, setStatusFilter] = useState('Tous les statuts')
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [pageError, setPageError] = useState('')
  const [updatingOrderId, setUpdatingOrderId] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let active = true
    apiAuth.get('/seller/orders/')
      .then(({ data }) => {
        const items = Array.isArray(data) ? data : data.results ?? []
        if (active) setOrders(items.map(normalizeOrder))
      })
      .catch((error) => { if (active) setPageError(getApiErrorMessage(error)) })
      .finally(() => { if (active) setIsLoading(false) })
    return () => { active = false }
  }, [])

  const filteredOrders = useMemo(() => orders.filter((order) => {
    const matchesSearch = `${order.displayId} ${order.customer}`.toLocaleLowerCase('fr').includes(search.toLocaleLowerCase('fr'))
    return matchesSearch && (statusFilter === 'Tous les statuts' || order.status === statusFilter)
  }), [orders, search, statusFilter])

  const pendingCount = orders.filter((order) => ['À confirmer', 'Confirmée'].includes(order.status)).length
  const processingCount = orders.filter((order) => order.status === 'En préparation').length
  const totalRevenue = orders.filter((order) => order.payment === 'Payé' && order.status !== 'Remboursée').reduce((sum, order) => sum + order.total, 0)

  function updateSearch(value) {
    if (value) setSearchParams({ search: value }, { replace: true })
    else setSearchParams({}, { replace: true })
  }

  function exportOrders() {
    downloadCsv('agrosphere-commandes.csv', [
      ['Commande', 'Client', 'Date', 'Articles', 'Montant CDF', 'Statut', 'Paiement'],
      ...filteredOrders.map((order) => [order.displayId, order.customer, order.date, order.itemCount, order.total, order.status, order.payment]),
    ])
  }

  async function updateOrderStatus(orderUuid, status) {
    setUpdatingOrderId(orderUuid)
    setPageError('')
    setNotice('')
    try {
      const { data } = await apiAuth.patch(`/seller/orders/${orderUuid}/status/`, { status })
      const updatedOrder = normalizeOrder(data)
      setOrders((current) => current.map((order) => order.id === orderUuid ? updatedOrder : order))
      setSelectedOrder(updatedOrder)
      setNotice(`La commande ${updatedOrder.displayId} est maintenant « ${updatedOrder.status.toLowerCase()} ».`)
    } catch (error) {
      setPageError(getApiErrorMessage(error))
    } finally {
      setUpdatingOrderId('')
    }
  }

  return (
    <div className="seller-page seller-orders-page">
      <PageHeader
        eyebrow="Gestion des ventes"
        title="Commandes"
        description="Consultez les commandes contenant vos produits et suivez leur état."
        action={(
          <button type="button" className="seller-button seller-button-secondary" onClick={exportOrders} disabled={isLoading || orders.length === 0}>
            <i className="bi bi-download" aria-hidden="true" /> Exporter
          </button>
        )}
      />

      {pageError ? <p className="seller-page-error" role="alert">{pageError}</p> : null}
      {notice ? <p className="seller-page-success" role="status">{notice}</p> : null}

      <section className="seller-metrics-grid seller-metrics-grid-compact" aria-label="Résumé des commandes">
        <MetricCard label="Commandes reçues" value={isLoading ? '—' : formatNumber(orders.length)} change="Enregistrées" comparison="contenant vos produits" icon="bi-receipt" tone="blue" trend="neutral" />
        <MetricCard label="À confirmer" value={isLoading ? '—' : formatNumber(pendingCount)} change="À traiter" comparison="commandes en attente" icon="bi-hourglass-split" tone="amber" trend="neutral" />
        <MetricCard label="En préparation" value={isLoading ? '—' : formatNumber(processingCount)} change="En cours" comparison="commandes à préparer" icon="bi-box-seam" tone="violet" trend="neutral" />
        <MetricCard label="Ventes nettes" value={isLoading ? '—' : formatCurrency(totalRevenue)} change="Total des articles" icon="bi-wallet2" tone="green" trend="neutral" />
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
              {['Tous les statuts', 'À confirmer', 'Confirmée', 'En préparation', 'Expédiée', 'Livrée', 'Annulée', 'Remboursée'].map((status) => <option key={status}>{status}</option>)}
            </select>
          </label>
        </div>
        <div className="seller-table-caption"><span>{isLoading ? 'Chargement…' : `${filteredOrders.length} commande${filteredOrders.length > 1 ? 's' : ''}`}</span><span>Commandes rattachées à vos produits</span></div>
        {isLoading ? <div className="seller-inventory-loading" role="status">Chargement des commandes…</div> : (
          <OrderTable orders={filteredOrders} onView={setSelectedOrder} />
        )}
      </Panel>

      <OrderDetailsModal
        order={selectedOrder}
        onClose={() => setSelectedOrder(null)}
        onStatusChange={updateOrderStatus}
        updating={Boolean(updatingOrderId)}
      />
    </div>
  )
}
