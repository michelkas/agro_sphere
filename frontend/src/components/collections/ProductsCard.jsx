import ProductCard from '../cards/Card.jsx'
import HorizontalScroll from '../scroll/HorizontalScroll.jsx'
import { useGet } from '../../services/httpService.jsx'

function getArticleImages(article) {
  const images = article.image ? [article.image] : []
  if (Array.isArray(article.images)) {
    images.push(...article.images.map((image) => image?.image).filter(Boolean))
  }

  return [...new Set(images)]
}

function toCardProduct(article) {
  const discount = Number(article.discount_percentage ?? 0)
  const regularPrice = article.unit_price
  const price = article.discounted_price ?? regularPrice

  return {
    id: article.id ?? article.reference ?? article.name,
    title: article.name ?? 'Article sans nom',
    category: article.category_name,
    price,
    oldPrice: discount > 0 ? regularPrice : null,
    currency: 'CDF',
    unit: article.unit_measure,
    images: getArticleImages(article),
    description: article.description,
    available: article.can_be_purchased ?? article.is_available ?? true,
    details: [
      article.reference && { label: 'Référence', value: article.reference },
      article.unit_measure && { label: 'Unité', value: article.unit_measure },
    ].filter(Boolean),
  }
}

export default function ProductsCard({ search = '', onOpenArticle }) {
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

  return (
    <section id="produits" aria-label="Nos articles">
      {loading ? (
        <p className="agro-empty-state" role="status">Chargement des articles…</p>
      ) : error ? (
        <p className="agro-empty-state" role="alert">
          Impossible de charger les articles pour le moment.
        </p>
      ) : articles.length ? (
        <HorizontalScroll
          title="Articles du marché"
          label="Voir tous les articles"
          viewAllHref="/articles"
          ariaLabel="Liste des articles"
          itemWidth={230}
        >
          {articles.map((article) => {
            const product = toCardProduct(article)

            return (
              <ProductCard
                key={product.id}
                product={product}
                onView={() => onOpenArticle?.(article)}
              />
            )
          })}
        </HorizontalScroll>
      ) : (
        <p className="agro-empty-state" role="status">
          {query
            ? `Aucun article ne correspond à « ${query} ».`
            : 'Aucun article n’est disponible pour le moment.'}
        </p>
      )}
    </section>
  )
}
