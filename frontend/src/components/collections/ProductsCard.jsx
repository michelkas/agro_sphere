import ProductCard from '../cards/Card.jsx'
import HorizontalScroll from '../scroll/HorizontalScroll.jsx'
import { toCatalogProduct } from '../catalog/catalogArticle.js'
import { useGet } from '../../services/httpService.jsx'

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
            const product = toCatalogProduct(article)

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
