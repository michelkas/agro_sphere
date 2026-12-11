import { useRef, useState } from 'react'
import useCommerce from '../../context/useCommerce.js'
import './card.css'

const SEUIL_GLISSEMENT = 50
const SEUIL_CLIC = 8
const PRODUIT_VIDE = {}
const UUID_PATTERN = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i

/**
 * Carte de présentation réutilisable. Elle ne charge aucune donnée : le parent
 * lui passe un produit normalisé et peut fournir les actions `onView` et
 * `onAddToCart`.
 *
 * product = {
 *   id, title, category, price, oldPrice, currency, unit, images,
 *   description, rating, reviewCount, available, details: [{ label, value }]
 * }
 *
 * Exemple de conversion d'un article API dans le composant parent :
 * const product = {
 *   id: article.id,
 *   title: article.name,
 *   category: article.category_name,
 *   price: article.discounted_price,
 *   oldPrice: article.discount_percentage > 0 ? article.unit_price : null,
 *   unit: article.unit_measure,
 *   images: article.images?.length
 *     ? article.images.map((image) => image.image).filter(Boolean)
 *     : [article.image].filter(Boolean),
 *   description: article.description,
 *   available: article.can_be_purchased,
 * };
 * <ProductCard product={product} onView={() => showArticle(article)} />
 */
export default function ProductCard({
  product = PRODUIT_VIDE,
  currency = 'CDF',
  onView,
  onAddToCart,
}) {
  const item = product ?? PRODUIT_VIDE
  const title = item.title ?? 'Article sans nom'
  const category = item.category
  const unit = item.unit
  const description = item.description
  const images = Array.isArray(item.images)
    ? item.images.filter((image) => typeof image === 'string' && image.length > 0)
    : item.image
      ? [item.image]
      : []
  const details = Array.isArray(item.details) ? item.details : []
  const available = item.available !== false
  const rating = Number(item.rating)
  const hasRating = item.rating != null && Number.isFinite(rating)

  const [imageIndex, setImageIndex] = useState(0)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [dragOffset, setDragOffset] = useState(0)
  const [cartState, setCartState] = useState('idle')
  const pointerStart = useRef(null)
  const commerce = useCommerce()
  const isMarketplaceProduct = UUID_PATTERN.test(String(item.id ?? ''))
  const isOwner = isMarketplaceProduct && item.isOwner === true
  const canUseMarketplaceActions = isMarketplaceProduct && commerce.canShop && !isOwner
  const isFavorite = isMarketplaceProduct && commerce.isFavorite(item.id)

  const lastImageIndex = Math.max(images.length - 1, 0)
  const activeImageIndex = Math.min(imageIndex, lastImageIndex)
  const goToImage = (index) => setImageIndex(Math.max(0, Math.min(index, lastImageIndex)))

  const formatPrice = (value) => {
    if (value == null || value === '') return 'Prix non communiqué'
    const numericValue = Number(value)
    if (!Number.isFinite(numericValue)) return value

    return new Intl.NumberFormat('fr-CD', {
      style: 'currency',
      currency: item.currency ?? currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(numericValue)
  }

  const oldPrice = Number(item.oldPrice)
  const price = Number(item.price)
  const isOnSale = item.oldPrice != null && item.price != null &&
    Number.isFinite(oldPrice) && Number.isFinite(price) && oldPrice > price
  const discount = isOnSale ? Math.round((1 - price / oldPrice) * 100) : 0

  const addToCart = async () => {
    if ((!onAddToCart && !canUseMarketplaceActions) || !available || isOwner || cartState === 'sending') return

    setCartState('sending')
    try {
      if (onAddToCart) await onAddToCart(item)
      else await commerce.addToCart(item.id)
      setCartState('added')
    } catch {
      setCartState('error')
    }

    window.setTimeout(() => setCartState('idle'), 1500)
  }

  const toggleFavorite = async (event) => {
    event.stopPropagation()
    try {
      await commerce.toggleFavorite(item.id)
    } catch {
      // CommerceProvider displays the API error.
    }
  }

  const startPointer = (event) => {
    if (event.button !== 0) return
    pointerStart.current = {
      x: event.clientX,
      y: event.clientY,
      moved: false,
    }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const movePointer = (event) => {
    const start = pointerStart.current
    if (!start) return

    const dx = event.clientX - start.x
    if (Math.hypot(dx, event.clientY - start.y) > SEUIL_CLIC) start.moved = true

    const atEdge = (activeImageIndex === 0 && dx > 0) ||
      (activeImageIndex === lastImageIndex && dx < 0)
    setDragOffset(atEdge ? dx / 3 : dx)
  }

  const endPointer = (event) => {
    const start = pointerStart.current
    if (!start) return

    pointerStart.current = null
    setDragOffset(0)
    const dx = event.clientX - start.x

    if (!start.moved) setDetailsOpen(true)
    else if (Math.abs(dx) > SEUIL_GLISSEMENT) {
      goToImage(activeImageIndex + (dx < 0 ? 1 : -1))
    }
  }

  const cancelPointer = () => {
    pointerStart.current = null
    setDragOffset(0)
  }

  const handleGalleryKeyDown = (event) => {
    if (event.key === 'ArrowRight') goToImage(activeImageIndex + 1)
    else if (event.key === 'ArrowLeft') goToImage(activeImageIndex - 1)
    else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      setDetailsOpen(true)
    }
  }

  const handleView = (event) => {
    event.stopPropagation()
    if (onView) onView(item)
    else setDetailsOpen(false)
  }

  return (
    <article
      className="pc card w-100 h-100 shadow-sm overflow-hidden"
      onKeyDown={(event) => event.key === 'Escape' && setDetailsOpen(false)}
    >
      <div className="pc-media position-relative">
        <div
          className="pc-viewport h-100"
          role="button"
          tabIndex={detailsOpen ? -1 : 0}
          aria-label={images.length
            ? `${title} : photo ${activeImageIndex + 1} sur ${images.length}. Afficher les détails`
            : `Afficher les détails de ${title}`}
          onPointerDown={startPointer}
          onPointerMove={movePointer}
          onPointerUp={endPointer}
          onPointerCancel={cancelPointer}
          onKeyDown={handleGalleryKeyDown}
          onClick={(event) => event.detail === 0 && setDetailsOpen(true)}
        >
          {images.length ? (
            <div
              className={`pc-piste d-flex h-100${dragOffset ? ' pc-piste--glisse' : ''}`}
              style={{ transform: `translateX(calc(${-activeImageIndex * 100}% + ${dragOffset}px))` }}
            >
              {images.map((image, index) => (
                <img
                  key={`${image}-${index}`}
                  className="w-100 h-100 flex-shrink-0 object-fit-cover"
                  src={image}
                  alt={`${title} ${index + 1}`}
                  draggable={false}
                />
              ))}
            </div>
          ) : (
            <div className="pc-image-absente h-100 d-flex flex-column align-items-center justify-content-center gap-2 text-secondary">
              <i className="bi bi-image" aria-hidden="true" />
              <span>Image non disponible</span>
            </div>
          )}
        </div>

        {discount > 0 && (
          <span className="badge text-bg-danger position-absolute top-0 start-0 m-2 pe-none">
            -{discount}%
          </span>
        )}

        {!available && (
          <span className="badge text-bg-secondary position-absolute top-0 end-0 m-2 pe-none">
            Indisponible
          </span>
        )}

        {isOwner && (
          <span className="badge text-bg-light position-absolute top-0 end-0 m-2 pe-none">
            Votre produit
          </span>
        )}

        {images.length > 1 && (
          <div className="pc-points position-absolute start-50 translate-middle-x d-flex">
            {images.map((_, index) => (
              <button
                key={index}
                type="button"
                className={`border-0 bg-transparent p-0${index === activeImageIndex ? ' actif' : ''}`}
                aria-label={`Photo ${index + 1}`}
                aria-current={index === activeImageIndex}
                onClick={() => goToImage(index)}
              />
            ))}
          </div>
        )}
      </div>

      <div className="card-body d-flex flex-column p-3 pt-2">
        <p className="pc-categorie small text-secondary mb-1">
          {category || <span className="visually-hidden">Catégorie non renseignée</span>}
        </p>
        <h3 className="pc-titre card-title fs-6 fw-semibold mb-2">{title}</h3>
        <div className="pc-prix mb-2">
          <div className="pc-prix-valeurs">
            {isOnSale && <del className="small text-secondary">{formatPrice(item.oldPrice)}</del>}
            <strong>{formatPrice(item.price)}</strong>
          </div>
          <small className="pc-unite text-secondary">
            {unit ? `/ ${unit}` : <span className="visually-hidden">Unité non renseignée</span>}
          </small>
        </div>

        <div className="d-flex align-items-center justify-content-between gap-2 mt-auto">
          {hasRating ? (
            <span className="d-flex align-items-center gap-1" role="img" aria-label={`Note : ${rating} sur 5`}>
              <span className="pc-etoiles position-relative text-nowrap">
                <span
                  className="position-absolute top-0 start-0 overflow-hidden text-warning"
                  style={{ width: `${(Math.min(Math.max(rating, 0), 5) / 5) * 100}%` }}
                >
                  ★★★★★
                </span>
                ★★★★★
              </span>
              {item.reviewCount != null && (
                <small className="text-secondary">({item.reviewCount})</small>
              )}
            </span>
          ) : <span />}

          {(canUseMarketplaceActions || onAddToCart) && !isOwner ? (
            <div className="pc-actions">
              {isMarketplaceProduct && (
                <button
                  type="button"
                  className={`pc-favorite btn d-flex align-items-center justify-content-center p-0${isFavorite ? ' actif' : ''}`}
                  aria-label={isFavorite ? `Retirer ${title} des favoris` : `Ajouter ${title} aux favoris`}
                  aria-pressed={isFavorite}
                  disabled={!canUseMarketplaceActions || (!available && !isFavorite)}
                  onClick={toggleFavorite}
                >
                  <i className={`bi ${isFavorite ? 'bi-heart-fill' : 'bi-heart'}`} aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                className="pc-panier btn d-flex align-items-center justify-content-center p-0"
                aria-label={`Ajouter ${title} au panier`}
                disabled={(!onAddToCart && !canUseMarketplaceActions) || !available || cartState === 'sending'}
                onClick={addToCart}
              >
                {cartState === 'sending' ? (
                  <span className="spinner-border spinner-border-sm" aria-hidden="true" />
                ) : cartState === 'added' ? (
                  '✓'
                ) : cartState === 'error' ? (
                  '!'
                ) : (
                  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                    <circle cx="9" cy="20" r="1.5" />
                    <circle cx="18" cy="20" r="1.5" />
                    <path d="M2 3h3l2.7 12h11l2.3-8H6" />
                  </svg>
                )}
              </button>
            </div>
          ) : null}

          <span className="visually-hidden" aria-live="polite">
            {{ idle: '', sending: 'Ajout…', added: 'Ajouté au panier', error: "Échec de l'ajout" }[cartState]}
          </span>
        </div>
      </div>

      <div
        className={
          `pc-details${detailsOpen ? ' ouvert' : ''} position-absolute top-0 start-0 w-100 h-100 ` +
          'd-flex flex-column justify-content-end gap-2 p-3 text-bg-dark'
        }
        onClick={() => setDetailsOpen(false)}
      >
        <button
          type="button"
          className="btn-close btn-close-white position-absolute top-0 end-0 m-3"
          aria-label="Fermer les détails"
          onClick={() => setDetailsOpen(false)}
        />
        <h4 className="fs-6 mb-0">{title}</h4>
        {description && <p className="small mb-0">{description}</p>}
        {details.length > 0 && (
          <dl className="small mb-0 overflow-auto">
            {details.map((detail, index) => (
              <div key={detail.label ?? index} className="d-flex justify-content-between gap-3 py-1 border-bottom border-secondary">
                <dt className="fw-normal text-white-50">{detail.label}</dt>
                <dd className="mb-0 text-end fw-semibold">{detail.value}</dd>
              </div>
            ))}
          </dl>
        )}
        <button
          type="button"
          className="btn btn-light fw-semibold flex-shrink-0"
          onClick={handleView}
        >
          {onView ? 'Voir l’article' : 'Fermer'}
        </button>
      </div>
    </article>
  )
}
