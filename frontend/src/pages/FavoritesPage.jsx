import { useState } from 'react'
import { Link } from 'react-router-dom'
import useCommerce from '../context/useCommerce.js'
import './commercePages.css'

function formatMoney(value) {
  return `${new Intl.NumberFormat('fr-CD', { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(Number(value) || 0)} CDF`
}

function articleImage(article) {
  return article.image || article.images?.find((image) => !image.is_pending)?.image || ''
}

export default function FavoritesPage() {
  const { favorites, loading, canShop, removeFavorite, addToCart } = useCommerce()
  const [busyId, setBusyId] = useState(null)

  async function run(articleId, action) {
    setBusyId(articleId)
    try {
      await action()
    } catch {
      // CommerceProvider displays the server message.
    } finally {
      setBusyId(null)
    }
  }

  if (loading && !favorites.length) {
    return <main className="commerce-page"><div className="commerce-container"><p className="agro-empty-state" role="status">Chargement de vos favoris…</p></div></main>
  }

  return (
    <main className="commerce-page">
      <div className="commerce-container">
        <nav className="commerce-breadcrumb" aria-label="Fil d’Ariane">
          <Link to="/">Accueil</Link><i className="bi bi-chevron-right" aria-hidden="true" /><span aria-current="page">Mes favoris</span>
        </nav>
        <header className="commerce-heading">
          <div>
            <span className="commerce-overline">À retrouver plus tard</span>
            <h1>Mes favoris</h1>
            <p>Vos produits enregistrés restent accessibles depuis votre compte.</p>
          </div>
          <span className="commerce-count-pill">{favorites.length} article{favorites.length === 1 ? '' : 's'}</span>
        </header>

        {!favorites.length ? (
          <section className="commerce-empty card">
            <span className="commerce-empty-icon"><i className="bi bi-heart" aria-hidden="true" /></span>
            <h2>Aucun favori pour le moment</h2>
            <p>Enregistrez les produits que vous souhaitez retrouver facilement.</p>
            <Link to="/articles" className="commerce-primary-button">Explorer les produits</Link>
          </section>
        ) : (
          <section className="commerce-favorite-grid" aria-label="Liste de vos produits favoris">
            {favorites.map(({ id, article }) => {
              const image = articleImage(article)
              const available = article.can_be_purchased
              const isOwner = article.is_owner
              const isBusy = busyId === article.id
              return (
                <article className="commerce-favorite-card card" key={id}>
                  <Link className="commerce-favorite-image" to={`/produit/${article.id}`} aria-label={`Voir ${article.name}`}>
                    {image ? <img src={image} alt={article.name} loading="lazy" /> : <i className="bi bi-image" aria-hidden="true" />}
                    {!available && <span className="commerce-image-badge">Indisponible</span>}
                  </Link>
                  <div className="commerce-favorite-body">
                    <span className="commerce-favorite-category">{article.category_name || 'Produit agricole'}</span>
                    <Link className="commerce-favorite-title" to={`/produit/${article.id}`}>{article.name}</Link>
                    <div className="commerce-favorite-price">
                      <strong>{formatMoney(article.discounted_price ?? article.unit_price)}</strong>
                      {Number(article.discount_percentage) > 0 && <del>{formatMoney(article.unit_price)}</del>}
                    </div>
                    {isOwner && <span className="commerce-line-status">Votre produit</span>}
                    <div className="commerce-favorite-actions">
                      <button
                        type="button"
                        className="commerce-primary-button"
                        disabled={!canShop || !available || isOwner || isBusy}
                        onClick={() => run(article.id, () => addToCart(article.id))}
                      >
                        <i className="bi bi-basket2" aria-hidden="true" /> Ajouter au panier
                      </button>
                      <button
                        type="button"
                        className="commerce-remove-favorite"
                        aria-label={`Retirer ${article.name} des favoris`}
                        disabled={isBusy}
                        onClick={() => run(article.id, () => removeFavorite(article.id))}
                      >
                        <i className="bi bi-heartbreak" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              )
            })}
          </section>
        )}
      </div>
    </main>
  )
}
