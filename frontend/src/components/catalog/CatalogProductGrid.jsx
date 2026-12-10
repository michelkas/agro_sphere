import ProductCard from '../cards/Card.jsx'
import { toCatalogProduct } from './catalogArticle.js'

export default function CatalogProductGrid({ articles = [], onOpenArticle }) {
  return (
    <div className="catalog-grid" aria-label="Articles disponibles">
      {articles.map((article) => {
        const product = toCatalogProduct(article)

        return (
          <div className="catalog-grid-item" key={product.id}>
            <ProductCard product={product} onView={() => onOpenArticle?.(article, product)} />
          </div>
        )
      })}
    </div>
  )
}
