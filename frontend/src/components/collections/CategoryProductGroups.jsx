import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useGet } from '../../services/httpService.jsx'
import './categoryProductGroups.css'

const classes = ['garden', 'essentials', 'deals', 'seasonal']

function getArticleImage(article) {
  const images = Array.isArray(article.images) ? article.images : []
  return images.find((image) => image?.is_primary)?.image
    ?? images[0]?.image
    ?? article.image
    ?? ''
}

function toCategoryProduct(article) {
  const discount = Number(article.discount_percentage ?? 0)

  return {
    id: article.id ?? article.reference ?? article.name,
    titre: article.name ?? 'Article sans nom',
    prix: article.discounted_price ?? article.unit_price ?? 0,
    ancienPrix: discount > 0 ? article.unit_price : null,
    image: getArticleImage(article),
  }
}

function groupArticles(articles) {
  const groups = new Map()

  articles.forEach((article) => {
    const key = article.category ?? article.category_name ?? 'uncategorized'
    if (!groups.has(key)) {
      groups.set(key, {
        id: key,
        categoryId: article.category ?? null,
        titre: article.category_name ?? 'Autres articles',
        classe: classes[groups.size % classes.length],
        items: [],
      })
    }

    const group = groups.get(key)
    if (group.items.length < 4) group.items.push(toCategoryProduct(article))
  })

  return [...groups.values()]
}

function chooseRandomGroups(groups, count = 4) {
  const selection = [...groups]
  const limit = Math.min(count, selection.length)

  for (let index = 0; index < limit; index += 1) {
    const randomIndex = index + Math.floor(Math.random() * (selection.length - index))
    const currentGroup = selection[index]
    selection[index] = selection[randomIndex]
    selection[randomIndex] = currentGroup
  }

  return selection.slice(0, limit)
}

const formatPrix = (montant) => new Intl.NumberFormat('fr-CD').format(montant)

function ProduitCategorie({ produit }) {
  return (
    <Link
      to={`/produit/${produit.id}`}
      className="cpg-product"
      aria-label={`Voir le détail de ${produit.titre}, ${formatPrix(produit.prix)} CDF`}
    >
      <span className="cpg-product-image">
        {produit.image ? (
          <img src={produit.image} alt="" loading="lazy" />
        ) : (
          <span className="cpg-product-placeholder" aria-hidden="true">
            <i className="bi bi-image" />
          </span>
        )}
        <span className="cpg-product-tag">Du marché</span>
      </span>
      <span className="cpg-product-copy">
        <span className="cpg-product-name" title={produit.titre}>{produit.titre}</span>
        <span className="cpg-product-price">
          <strong>{formatPrix(produit.prix)} CDF</strong>
          {produit.ancienPrix ? <del>{formatPrix(produit.ancienPrix)} CDF</del> : null}
        </span>
      </span>
    </Link>
  )
}

export default function CategoryProductGroups({ search = '' }) {
  const query = search.trim()
  const { data, loading, error } = useGet(
    '/marketplace/articles/',
    query ? { params: { search: query } } : undefined,
  )
  const articles = Array.isArray(data)
    ? data
    : Array.isArray(data?.results)
      ? data.results
      : []
  const groups = useMemo(
    () => chooseRandomGroups(groupArticles(articles)),
    [articles],
  )

  if (loading) {
    return <p className="agro-empty-state" role="status">Chargement des articles par catégorie…</p>
  }

  if (error) {
    return (
      <p className="agro-empty-state" role="alert">
        Impossible de charger les articles par catégorie.
      </p>
    )
  }

  if (!groups.length) return null

  return (
    <section className="category-product-groups" aria-label="Articles par catégorie">
      <div className="cpg-grid">
        {groups.map((group) => (
          <article className={`cpg-card cpg-card--${group.classe}`} key={group.id}>
            <header className="cpg-card-heading">
              <h2>{group.titre}</h2>
              <Link
                to={group.categoryId
                  ? `/articles?category=${encodeURIComponent(group.categoryId)}`
                  : '/articles'}
                aria-label={`Voir tous les articles : ${group.titre}`}
              >
                <i className="bi bi-chevron-right" aria-hidden="true" />
              </Link>
            </header>
            <div className="cpg-products">
              {group.items.map((produit) => (
                <ProduitCategorie key={produit.id} produit={produit} />
              ))}
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
