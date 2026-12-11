import { useState } from 'react'
import { Link } from 'react-router-dom'
import useCommerce from '../../context/useCommerce.js'
import { formatPrix, productFormats } from './productDetailData.js'

export default function ProductPurchasePanel({ product, onShowReviews }) {
  const [activeFormat, setActiveFormat] = useState(0)
  const [quantity, setQuantity] = useState(1)
  const [favorite, setFavorite] = useState(false)
  const [added, setAdded] = useState(false)
  const commerce = useCommerce()
  const isMarketplaceArticle = product.isMarketplaceArticle === true
  const isOwner = isMarketplaceArticle && product.isOwner === true
  const isFavorite = isMarketplaceArticle ? commerce.isFavorite(product.id) : favorite
  const unitPrice = Number(product.prix ?? 2500)
  const activeFormatOption = productFormats[activeFormat]
  const selectedPrice = isMarketplaceArticle
    ? unitPrice
    : Math.round(unitPrice * activeFormatOption.multiplicateur)
  const oldPrice = Number(product.ancienPrix)
  const hasDiscount = isMarketplaceArticle && Number.isFinite(oldPrice) && oldPrice > unitPrice
  const stockQuantity = Number(product.stock?.quantity)
  const hasTrackedStock = product.stock?.quantity != null && Number.isFinite(stockQuantity)
  const maxQuantity = hasTrackedStock ? Math.max(stockQuantity, 1) : 99
  const available = !isMarketplaceArticle || product.available === true

  async function addProductToCart() {
    if (isMarketplaceArticle) {
      try {
        await commerce.addToCart(product.id, quantity)
      } catch {
        // CommerceProvider displays the API error.
      }
      return
    }
    setAdded(true)
  }

  async function toggleProductFavorite() {
    if (isMarketplaceArticle) {
      try {
        await commerce.toggleFavorite(product.id)
      } catch {
        // CommerceProvider displays the API error.
      }
      return
    }
    setFavorite((value) => !value)
  }

  const formatAmount = (value) => new Intl.NumberFormat('fr-CD', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(value)

  return (
    <div className="pd-summary">
      <span className="pd-badge">
        <i className="bi bi-patch-check-fill" aria-hidden="true" />
        {isMarketplaceArticle ? 'Article du marché' : 'Récolte locale'}
      </span>
      {product.categorie && <p className="pd-category">{product.categorie}</p>}
      <h1 id="pd-title">{product.titre}</h1>
      {isMarketplaceArticle ? product.note != null && (
        <div className="pd-rating">
          <span aria-hidden="true">★★★★★</span>
          <strong>{product.note}</strong>
          {product.avis != null && (
            <button type="button" className="pd-rating-reviews" onClick={onShowReviews}>
              ({product.avis} avis)
            </button>
          )}
        </div>
      ) : (
        <div className="pd-rating">
          <span aria-hidden="true">★★★★★</span>
          <strong>{product.note ?? 4.8}</strong>
          <button type="button" className="pd-rating-reviews" onClick={onShowReviews}>
            ({product.avis ?? 126} avis)
          </button>
        </div>
      )}
      <p className="pd-price">
        {hasDiscount && <del>{formatAmount(oldPrice)} CDF</del>}
        <strong>{isMarketplaceArticle ? formatAmount(selectedPrice) : formatPrix(selectedPrice)} CDF</strong>
        {isMarketplaceArticle
          ? product.unite && <span> / {product.unite}</span>
          : <span> / {activeFormatOption.label}</span>}
      </p>

      {!isMarketplaceArticle && (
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
      )}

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
            onClick={() => setQuantity((value) => Math.min(maxQuantity, value + 1))}
            aria-label="Augmenter la quantité"
          >
            +
          </button>
        </div>
      </div>

      <p className="pd-subtotal">
        <span>Sous-total</span>
        <strong>{isMarketplaceArticle ? formatAmount(selectedPrice * quantity) : formatPrix(selectedPrice * quantity)} CDF</strong>
      </p>
      {isMarketplaceArticle ? (
        <p className="pd-delivery">
          <i className="bi bi-box-seam" aria-hidden="true" /> Disponibilité
          <span>
            {!available
              ? 'Indisponible'
              : hasTrackedStock
                ? `${stockQuantity} en stock`
                : 'Disponible'}
          </span>
        </p>
      ) : (
        <p className="pd-delivery">
          <i className="bi bi-truck" aria-hidden="true" /> Livré sous 24 h{' '}
          <span>Plus que 6 en stock</span>
        </p>
      )}
      {isMarketplaceArticle && isOwner ? (
        <p className="pd-owner-notice"><i className="bi bi-shop" aria-hidden="true" /> Votre produit</p>
      ) : isMarketplaceArticle && !commerce.canShop ? (
        <p className="pd-owner-notice">
          <i className="bi bi-person-lock" aria-hidden="true" />
          <Link to="/connexion">Connectez-vous avec un compte acheteur pour acheter ou enregistrer cet article.</Link>
        </p>
      ) : (
        <div className="pd-actions">
          <button
            type="button"
            className="pd-add-cart"
            disabled={!available}
            onClick={addProductToCart}
          >
            <i className={`bi ${added && !isMarketplaceArticle ? 'bi-check2' : 'bi-bag-plus'}`} aria-hidden="true" />
            {!available ? 'Indisponible' : added && !isMarketplaceArticle ? 'Ajouté au panier' : 'Ajouter au panier'}
          </button>
          <button
            type="button"
            className={`pd-favorite ${isFavorite ? 'is-active' : ''}`}
            disabled={isMarketplaceArticle && !available && !isFavorite}
            onClick={toggleProductFavorite}
            aria-label={isFavorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}
            aria-pressed={isFavorite}
          >
            <i className={`bi ${isFavorite ? 'bi-heart-fill' : 'bi-heart'}`} aria-hidden="true" />
          </button>
        </div>
      )}
      <ul className="pd-benefits">
        {isMarketplaceArticle ? (
          <>
            {product.seller && <li><i className="bi bi-person-check" aria-hidden="true" /> Vendeur : {product.seller}</li>}
            {product.reference && <li><i className="bi bi-upc" aria-hidden="true" /> Référence : {product.reference}</li>}
            {product.unite && <li><i className="bi bi-box-seam" aria-hidden="true" /> Vendu par {product.unite}</li>}
          </>
        ) : (
          <>
            <li>
              <i className="bi bi-person-check" aria-hidden="true" /> Direct du producteur
            </li>
            <li>
              <i className="bi bi-box-seam" aria-hidden="true" /> Livraison 24 h
            </li>
            <li>
              <i className="bi bi-leaf" aria-hidden="true" /> Frais du jour
            </li>
          </>
        )}
      </ul>
    </div>
  )
}
