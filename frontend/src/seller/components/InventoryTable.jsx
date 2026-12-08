import { formatCurrency, getStockStatus } from '../utils/formatters.js'
import StatusBadge from './StatusBadge.jsx'

export default function InventoryTable({ products, onEdit, onDelete }) {
  return (
    <div className="seller-table-scroll">
      <table className="seller-table seller-inventory-table">
        <thead>
          <tr>
            <th scope="col">Produit</th>
            <th scope="col">Catégorie</th>
            <th scope="col">Prix unitaire</th>
            <th scope="col">Stock disponible</th>
            <th scope="col">Statut</th>
            <th scope="col">Mis à jour</th>
            <th scope="col"><span className="visually-hidden">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          {products.length ? products.map((product) => {
            const status = getStockStatus(product)
            return (
              <tr key={product.id}>
                <td>
                  <span className="seller-product-cell">
                    <img src={product.image} alt="" loading="lazy" />
                    <span>
                      <strong>{product.name}</strong>
                      <small>Réf. {product.reference}</small>
                    </span>
                  </span>
                </td>
                <td className="seller-table-muted">{product.category}</td>
                <td className="seller-table-amount">{formatCurrency(product.price)} <small>/ {product.unit}</small></td>
                <td>
                  <span className={`seller-stock-quantity ${status === 'Rupture' ? 'is-empty' : ''}`}>
                    <strong>{product.stock}</strong><small>{product.unit}</small>
                  </span>
                </td>
                <td><StatusBadge status={status} /></td>
                <td className="seller-table-muted">{product.updatedAt}</td>
                <td>
                  <div className="seller-row-actions">
                    <button type="button" className="seller-row-action" onClick={() => onEdit(product)} aria-label={`Modifier ${product.name}`}>
                      <i className="bi bi-pencil" aria-hidden="true" />
                    </button>
                    <button type="button" className="seller-row-action is-danger" onClick={() => onDelete(product)} aria-label={`Supprimer ${product.name}`}>
                      <i className="bi bi-trash3" aria-hidden="true" />
                    </button>
                  </div>
                </td>
              </tr>
            )
          }) : (
            <tr><td className="seller-table-empty" colSpan="7">Aucun produit ne correspond à vos filtres.</td></tr>
          )}
        </tbody>
      </table>
    </div>
  )
}
