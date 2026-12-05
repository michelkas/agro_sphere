import { useState } from 'react'
import './featuredProductCard.css'

export default function FeaturedProductCard({ produit, rank }) {
  const [ajoute, setAjoute] = useState(false)
  const { titre, prix, ancienPrix, image, categorie } = produit
  const formatPrix = (montant) => new Intl.NumberFormat('fr-CD').format(montant)

  return (
    <article className="featured-product-card">
      <div className="featured-product-image-wrap">
        <span className="featured-product-rank">{String(rank).padStart(2, '0')}</span>
        <img className="featured-product-image" src={image} alt={titre} loading="lazy" />
      </div>
      <div className="featured-product-info">
        <p className="featured-product-category">{categorie}</p>
        <h3>{titre}</h3>
        <div className="featured-product-prices">
          <strong>{formatPrix(prix)} CDF</strong>
          {ancienPrix ? <del>{formatPrix(ancienPrix)} CDF</del> : null}
        </div>
      </div>
      <button
        type="button"
        className="featured-product-add"
        aria-label={ajoute ? `${titre} ajouté au panier` : `Ajouter ${titre} au panier`}
        aria-pressed={ajoute}
        onClick={() => setAjoute((valeur) => !valeur)}
      >
        <i className={`bi ${ajoute ? 'bi-check2' : 'bi-bag-plus'}`} aria-hidden="true" />
      </button>
    </article>
  )
}
