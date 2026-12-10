import { formatCurrency } from '../utils/formatters.js'
import StatusBadge from './StatusBadge.jsx'

export default function OrderDetailsModal({ order, onClose, onStatusChange, readOnly = false }) {
  if (!order) return null

  return (
    <div className="seller-modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="seller-modal seller-order-modal" role="dialog" aria-modal="true" aria-labelledby="seller-order-modal-title">
        <div className="seller-modal-heading">
          <div>
            <span className="seller-modal-icon"><i className="bi bi-receipt" aria-hidden="true" /></span>
            <div>
              <h2 id="seller-order-modal-title">Commande {order.id}</h2>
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
          {order.items.map((item) => <div key={item}><span>{item}</span><i className="bi bi-check2" aria-hidden="true" /></div>)}
        </div>
        <div className="seller-order-payment-row">
          <span>Paiement <StatusBadge status={order.payment} /></span>
          <strong>{formatCurrency(order.total)}</strong>
        </div>
        {!readOnly && onStatusChange ? (
          <label className="seller-field seller-order-status-field">
            <span>Mettre à jour le statut</span>
            <select value={order.status} onChange={(event) => onStatusChange(order.id, event.target.value)}>
              {['À confirmer', 'En préparation', 'Expédiée', 'Livrée', 'Annulée'].map((status) => (
                <option key={status}>{status}</option>
              ))}
            </select>
          </label>
        ) : null}
        <div className="seller-modal-actions">
          <button type="button" className="seller-button seller-button-secondary" onClick={onClose}>Fermer</button>
          {!readOnly ? <button type="button" className="seller-button seller-button-primary" onClick={onClose}>Terminé</button> : null}
        </div>
      </section>
    </div>
  )
}
