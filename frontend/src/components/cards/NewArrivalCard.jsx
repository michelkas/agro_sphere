import { useState } from 'react'
import { Link } from 'react-router-dom'
import useCommerce from '../../context/useCommerce.js'
import './newArrivalCard.css'

/** Petite carte produit réutilisable pour les rangées de nouveautés. */
export default function NewArrivalCard({ produit }) {
  const [adding, setAdding] = useState(false)
  const commerce = useCommerce()
  const { titre, prix, ancienPrix, image, categorie, note, avis } = produit
  const montant = new Intl.NumberFormat('fr-CD').format(prix)
  const detailHref = `/produit/${produit.id}`
  const isFavorite = commerce.isFavorite(produit.id)
  const canUseActions = commerce.canShop && !produit.isOwner

  async function addToCart() {
    if (!canUseActions || !produit.available || adding) return
    setAdding(true)
    try {
      await commerce.addToCart(produit.id)
    } catch {
      // CommerceProvider displays the API error.
    } finally {
      setAdding(false)
    }
  }

  async function toggleFavorite(event) {
    event.stopPropagation()
    try {
      await commerce.toggleFavorite(produit.id)
    } catch {
      // CommerceProvider displays the API error.
    }
  }

  return (
    <article className="new-arrival-card">
      <Link
        to={detailHref}
        className="new-arrival-card-overlay-link"
        aria-label={`Voir le détail de ${titre}`}
      />
      <div className="new-arrival-card-media">
        {image ? (
          <img src={image} alt={titre} loading="lazy" />
        ) : (
          <div className="new-arrival-card-placeholder" aria-hidden="true">
            <i className="bi bi-image" />
          </div>
        )}
        <span className="new-arrival-card-badge">Nouveau</span>
      </div>
      <div className="new-arrival-card-body">
        <p className="new-arrival-card-category">{categorie}</p>
        <h3 title={titre}>{titre}</h3>
        <p className="new-arrival-card-price">
          <strong>{montant} CDF</strong>
          {ancienPrix ? <del>{new Intl.NumberFormat('fr-CD').format(ancienPrix)} CDF</del> : null}
        </p>
        <div className="new-arrival-card-footer">
          {typeof note === 'number' ? (
            <span  className="new-arrival-card-rating"  role="img" aria-label={`Note ${note} sur 5${avis != null ? `, ${avis} avis` : ''}`}>
              <span aria-hidden="true">
                {Array.from({ length: 5 }, (_, index) => (
                  <i className={`bi ${index < Math.round(note) ? 'bi-star-fill' : 'bi-star'}`} key={index} />
                ))}
              </span>
              {avis != null ? <small>({avis})</small> : null}
            </span>
          ) : <span />}
          {produit.isOwner ? (
            <span className="new-arrival-owner">Votre produit</span>
          ) : canUseActions ? (
            <div className="new-arrival-card-actions">
              <button
                type="button"
                className={`new-arrival-card-favorite${isFavorite ? ' is-active' : ''}`}
                aria-label={isFavorite ? `Retirer ${titre} des favoris` : `Ajouter ${titre} aux favoris`}
                aria-pressed={isFavorite}
                disabled={!produit.available && !isFavorite}
                onClick={toggleFavorite}
              >
                <i className={`bi ${isFavorite ? 'bi-heart-fill' : 'bi-heart'}`} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="new-arrival-card-add"
                aria-label={`Ajouter ${titre} au panier`}
                disabled={!produit.available || adding}
                onClick={addToCart}
              >
                <i className={`bi ${adding ? 'bi-arrow-repeat' : 'bi-bag-plus'}`} aria-hidden="true" />
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </article>
  )
}
