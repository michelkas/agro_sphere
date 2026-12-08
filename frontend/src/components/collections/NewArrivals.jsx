import HorizontalScroll from '../scroll/HorizontalScroll.jsx'
import NewArrivalCard from '../cards/NewArrivalCard.jsx'
import './newArrivals.css'

function FeaturedArrival({ produit }) {
  const prix = new Intl.NumberFormat('fr-CD').format(produit.prix)

  return (
    <article
      className="new-arrivals-feature"
      style={{ '--new-arrivals-feature-image': `url("${produit.image}")` }}
      aria-label={`À découvrir : ${produit.titre}`}
    >
      <div className="new-arrivals-feature-copy">
        <span className="new-arrivals-feature-label">À découvrir</span>
        <p>{produit.categorie}</p>
        <h3>{produit.titre}</h3>
        <strong>{prix} CDF</strong>
        <a href="#collections">Explorer <i className="bi bi-arrow-right" aria-hidden="true" /></a>
      </div>
    </article>
  )
}

/** Présente une nouveauté phare et une liste de petites cartes réutilisables. */
export default function NewArrivals({ products = [] }) {
  if (!products.length) return null

  const [featured, ...items] = products

  return (
    <div className="new-arrivals-scroll">
      <HorizontalScroll
        title="Nouveautés du marché"
        label="Voir tout"
        viewAllHref="#collections"
        ariaLabel="Nouveautés du marché"
        itemWidth={180}
      >
        <FeaturedArrival key={`featured-${featured.titre}`} produit={featured} />
        {items.slice(0, 8).map((produit) => (
          <NewArrivalCard key={produit.id ?? produit.titre} produit={produit} />
        ))}
      </HorizontalScroll>
    </div>
  )
}
