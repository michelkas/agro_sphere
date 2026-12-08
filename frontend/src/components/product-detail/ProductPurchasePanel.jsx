import { useState } from 'react'
import { formatPrix, productFormats } from './productDetailData.js'

export default function ProductPurchasePanel({ product, onShowReviews }) {
  const [activeFormat, setActiveFormat] = useState(0)
  const [quantity, setQuantity] = useState(1)
  const [favorite, setFavorite] = useState(false)
  const [added, setAdded] = useState(false)
  const unitPrice = product.prix ?? 2500
  const selectedPrice = Math.round(unitPrice * productFormats[activeFormat].multiplicateur)

  return (
    <div className="pd-summary">
      <span className="pd-badge">
        <i className="bi bi-patch-check-fill" aria-hidden="true" /> Récolte locale
      </span>
      <p className="pd-category">{product.categorie ?? 'Légumes frais'}</p>
      <h1 id="pd-title">{product.titre}</h1>
      <div className="pd-rating">
        <span aria-hidden="true">★★★★★</span>
        <strong>{product.note ?? 4.8}</strong>
        <button type="button" className="pd-rating-reviews" onClick={onShowReviews}>
          ({product.avis ?? 126} avis)
        </button>
      </div>
      <p className="pd-price">
        <strong>{formatPrix(selectedPrice)} CDF</strong>
        <span> / {productFormats[activeFormat].label}</span>
      </p>

      <fieldset className="pd-formats">
        <legend>Format</legend>
        <div>
          {productFormats.map((format, index) => (
            <button
              type="button"
              key={format.label}
              className={activeFormat === index ? 'is-active' : ''}
              onClick={() => setActiveFormat(index)}
              aria-pressed={activeFormat === index}
            >
              {format.label}<span>{formatPrix(Math.round(unitPrice * format.multiplicateur))} CDF</span>
            </button>
          ))}
        </div>
      </fieldset>

      <div className="pd-quantity">
        <span>Quantité</span>
        <div>
          <button
            type="button"
            onClick={() => setQuantity((value) => Math.max(1, value - 1))}
            aria-label="Réduire la quantité"
          >
            −
          </button>
          <output aria-live="polite">{quantity}</output>
          <button
            type="button"
            onClick={() => setQuantity((value) => Math.min(99, value + 1))}
            aria-label="Augmenter la quantité"
          >
            +
          </button>
        </div>
      </div>

      <p className="pd-subtotal"><span>Sous-total</span><strong>{formatPrix(selectedPrice * quantity)} CDF</strong></p>
      <p className="pd-delivery">
        <i className="bi bi-truck" aria-hidden="true" /> Livré sous 24 h{' '}
        <span>Plus que 6 en stock</span>
      </p>
      <div className="pd-actions">
        <button type="button" className="pd-add-cart" onClick={() => setAdded(true)}>
          <i
            className={`bi ${added ? 'bi-check2' : 'bi-bag-plus'}`}
            aria-hidden="true"
          />
          {added ? 'Ajouté au panier' : 'Ajouter au panier'}
        </button>
        <button
          type="button"
          className={`pd-favorite ${favorite ? 'is-active' : ''}`}
          onClick={() => setFavorite((value) => !value)}
          aria-label={favorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}
          aria-pressed={favorite}
        >
          <i className={`bi ${favorite ? 'bi-heart-fill' : 'bi-heart'}`} aria-hidden="true" />
        </button>
      </div>
      <ul className="pd-benefits">
        <li>
          <i className="bi bi-person-check" aria-hidden="true" /> Direct du producteur
        </li>
        <li>
          <i className="bi bi-box-seam" aria-hidden="true" /> Livraison 24 h
        </li>
        <li>
          <i className="bi bi-leaf" aria-hidden="true" /> Frais du jour
        </li>
      </ul>
    </div>
  )
}
