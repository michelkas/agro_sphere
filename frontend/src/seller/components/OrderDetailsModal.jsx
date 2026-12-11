import { useEffect, useState } from 'react'
import { formatCurrency } from '../utils/formatters.js'
import StatusBadge from './StatusBadge.jsx'

export default function OrderDetailsModal({ order, onClose, onStatusChange, readOnly = false, updating = false }) {
  const [nextStatus, setNextStatus] = useState('')

  useEffect(() => {
    setNextStatus(order?.nextStatuses?.[0]?.value ?? '')
  }, [order?.id, order?.statusCode])

  if (!order) return null

  return (
    <div className="seller-modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="seller-modal seller-order-modal" role="dialog" aria-modal="true" aria-labelledby="seller-order-modal-title">
        <div className="seller-modal-heading">
          <div>
            <span className="seller-modal-icon"><i className="bi bi-receipt" aria-hidden="true" /></span>
            <div>
              <h2 id="seller-order-modal-title">Commande {order.displayId ?? order.id}</h2>
              <p>Reçue le {order.date}</p>
            </div>
          </div>
          <button type="button" className="seller-modal-close" onClick={onClose} aria-label="Fermer la fenêtre">
            <i className="bi bi-x-lg" aria-hidden="true" />
          </button>
        </div>
        <div className="seller-order-customer">
          <span className="seller-avatar">{order.initials}</span>
          <div><strong>{order.customer}</strong><small>Client AgroSphere</small></div>
          <StatusBadge status={order.status} />
        </div>
        <div className="seller-order-detail-list">
          {order.items.map((item, index) => (
            <div className="seller-order-detail-item" key={item.product_reference || `${item.product_name}-${index}`}>
              <span><strong>{item.product_name}</strong><small>{item.quantity} × {formatCurrency(item.unit_price)}{item.unit_measure ? ` / ${item.unit_measure}` : ''}</small></span>
              <strong>{formatCurrency(item.subtotal)}</strong>
            </div>
          ))}
        </div>
        {order.shippingAddress ? (
          <div className="seller-order-address"><strong>Adresse de livraison</strong><span>{order.shippingAddress}</span></div>
        ) : null}
        <div className="seller-order-payment-row">
          <span>Paiement <StatusBadge status={order.payment} /></span>
          <strong>{formatCurrency(order.total)}</strong>
        </div>
        {!readOnly && onStatusChange && order.nextStatuses?.length ? (
          <div className="seller-order-status-field">
            <label className="seller-field" htmlFor="seller-order-next-status">
              <span>Prochaine étape autorisée</span>
              <select id="seller-order-next-status" value={nextStatus} onChange={(event) => setNextStatus(event.target.value)}>
                {order.nextStatuses.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}
              </select>
            </label>
            <button type="button" className="seller-button seller-button-primary" disabled={updating || !nextStatus} onClick={() => onStatusChange(order.id, nextStatus)}>
              {updating ? 'Enregistrement…' : 'Enregistrer le statut'}
            </button>
          </div>
        ) : null}
        <div className="seller-modal-actions">
          <button type="button" className="seller-button seller-button-secondary" onClick={onClose}>Fermer</button>
        </div>
      </section>
    </div>
  )
}
