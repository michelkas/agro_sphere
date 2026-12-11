import { formatCurrency } from '../utils/formatters.js'
import StatusBadge from './StatusBadge.jsx'

export default function OrderTable({ orders, onView, onStatusChange, compact = false }) {
  return (
    <div className="seller-table-scroll">
      <table className={`seller-table seller-orders-table ${compact ? 'is-compact' : ''}`}>
        <thead>
          <tr>
            <th scope="col">Commande</th>
            <th scope="col">Client</th>
            <th scope="col">Date</th>
            <th scope="col">Articles</th>
            <th scope="col">Montant</th>
            <th scope="col">Statut</th>
            <th scope="col"><span className="visually-hidden">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          {orders.length ? orders.map((order) => (
            <tr key={order.id}>
              <td><button type="button" className="seller-order-link" onClick={() => onView(order)}>{order.displayId ?? order.id}</button></td>
              <td>
                <span className="seller-customer-cell">
                  <span className="seller-avatar seller-avatar-small">{order.initials}</span>
                  <strong>{order.customer}</strong>
                </span>
              </td>
              <td className="seller-table-muted">{order.date}</td>
              <td>{order.itemCount} article{order.itemCount > 1 ? 's' : ''}</td>
              <td className="seller-table-amount">{formatCurrency(order.total)}</td>
              <td>
                {onStatusChange ? (
                  <label className="seller-status-select-label">
                  <span className="visually-hidden">Statut de {order.displayId ?? order.id}</span>
                    <select value={order.status} onChange={(event) => onStatusChange(order.id, event.target.value)}>
                      {['À confirmer', 'En préparation', 'Expédiée', 'Livrée', 'Annulée'].map((status) => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </label>
                ) : <StatusBadge status={order.status} />}
              </td>
              <td>
                <button type="button" className="seller-row-action" onClick={() => onView(order)} aria-label={`Voir la commande ${order.displayId ?? order.id}`}>
                  <i className="bi bi-arrow-up-right" aria-hidden="true" />
                </button>
              </td>
            </tr>
          )) : (
            <tr><td className="seller-table-empty" colSpan="7">Aucune commande ne correspond à votre recherche.</td></tr>
          )}
        </tbody>
      </table>
    </div>
  )
}
