import HorizontalScroll from '../scroll/HorizontalScroll.jsx'
import NewArrivalCard from '../cards/NewArrivalCard.jsx'
import { Link } from 'react-router-dom'
import { useGet } from '../../services/httpService.jsx'
import './newArrivals.css'

function getArticleImage(article) {
  const images = Array.isArray(article.images) ? article.images : []
  return images.find((image) => image?.is_primary)?.image
    ?? images[0]?.image
    ?? article.image
    ?? ''
}

function toNewArrival(article) {
  const discount = Number(article.discount_percentage ?? 0)

  return {
    id: article.id ?? article.reference ?? article.name,
    titre: article.name ?? 'Article sans nom',
    prix: article.discounted_price ?? article.unit_price ?? 0,
    ancienPrix: discount > 0 ? article.unit_price : null,
    image: getArticleImage(article),
    categorie: article.category_name ?? 'Autres articles',
    available: article.can_be_purchased ?? false,
    isOwner: article.is_owner === true,
  }
}

function FeaturedArrival({ produit }) {
  const prix = new Intl.NumberFormat('fr-CD').format(produit.prix)

  return (
    <Link
      to={`/produit/${produit.id}`}
      className="new-arrivals-feature"
      style={{ '--new-arrivals-feature-image': `url("${produit.image}")` }}
      aria-label={`À découvrir : ${produit.titre}`}
    >
      <div className="new-arrivals-feature-copy">
        <span className="new-arrivals-feature-label">À découvrir</span>
        <p>{produit.categorie}</p>
        <h3>{produit.titre}</h3>
        <strong>{prix} CDF</strong>
        <span className="new-arrivals-feature-cta">Explorer <i className="bi bi-arrow-right" aria-hidden="true" /></span>
      </div>
    </Link>
  )
}

/** Présente une nouveauté phare et une liste de petites cartes réutilisables. */
export default function NewArrivals() {
  const { data, loading, error } = useGet('/marketplace/articles/new/')
  const articles = Array.isArray(data)
    ? data
    : Array.isArray(data?.results)
      ? data.results
      : []

  if (loading) {
    return <p className="agro-empty-state" role="status">Chargement des nouveautés…</p>
  }

  if (error) {
    return (
      <p className="agro-empty-state" role="alert">
        Impossible de charger les nouveautés pour le moment.
      </p>
    )
  }

  const products = articles.map(toNewArrival)
  if (!products.length) {
    return <p className="agro-empty-state" role="status">Aucune nouveauté disponible pour le moment.</p>
  }

  const [featured, ...items] = products

  return (
    <div className="new-arrivals-scroll">
      <HorizontalScroll
        title="Nouveautés du marché"
        label="Voir tout"
        viewAllHref="/articles?new=true"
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
