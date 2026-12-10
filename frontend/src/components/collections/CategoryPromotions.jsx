import './categoryPromotions.css'
import { Link } from 'react-router-dom'
import { useGet } from "../../services/httpService"

export default function CategoryPromotions() {
  const { data, error, loading } = useGet('/marketplace/categories/')
  const categories = Array.isArray(data)
    ? data
    : Array.isArray(data?.results)
      ? data.results
      : []

  return (
    <section className="market-showcase" aria-label="Rayons et offres du marché">
      <nav className="market-category-bar" aria-label="Parcourir les catégories">
        <Link className="market-category market-category-all" to="/articles">
          <span className="market-category-all-icon" aria-hidden="true">
            <i className="bi bi-grid-fill" />
          </span>
          <span>Toutes</span>
        </Link>

        {loading ? (
          <p className="market-category-status" role="status">Chargement des catégories...</p>
        ) : error ? (
          <p className="market-category-status" role="alert">
            Impossible de charger les catégories : {error.message}
          </p>

        ) : categories.length === 0 ? (
          <p className="market-category-status" role="status">Aucune catégorie disponible.</p>
        ) : categories.map((category) => (
          <Link className="market-category" to={`/articles?category=${encodeURIComponent(category.id)}`} key={category.id}>
            {category.image ? (
              <img src={category.image} alt="" loading="lazy" />
            ) : (
              <span className="market-category-placeholder" aria-hidden="true">
                <i className="bi bi-tag-fill" />
              </span>
            )}
            <span>{category.name}</span>
          </Link>
        ))}
      </nav>

      <div className="market-promo-grid">
        <article className="market-promo market-promo-fresh">
          <div className="market-promo-copy">
            <span className="market-promo-eyebrow">Du champ à votre table</span>
            <h2>Fruits & légumes frais</h2>
            <p>Récoltés avec soin, sélectionnés chez nos producteurs.</p>
            <a href="#produits">Découvrir les produits <i className="bi bi-arrow-right" aria-hidden="true" /></a>
          </div>
        </article>

        <article className="market-promo market-promo-deals">
          <div className="market-promo-copy">
            <span className="market-promo-eyebrow">Les bons plans du jour</span>
            <h2>De bonnes choses,<br />à prix doux</h2>
            <p>Les essentiels du marché vous attendent.</p>
            <a href="#collections">Voir les offres <i className="bi bi-arrow-right" aria-hidden="true" /></a>
          </div>
          <span className="market-deal-stamp" aria-label="Offres du marché">Bons<br />plans</span>
        </article>
      </div>
    </section>
  )
}
