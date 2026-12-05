import { useId } from 'react'
import HorizontalScroll from '../scroll/HorizontalScroll.jsx'
import FeaturedProductCard from '../cards/FeaturedProductCard.jsx'
import './trendingProducts.css'

/** Affiche une liste de produits dans une bande sombre défilante. */
export default function FeaturedProducts({
  title = 'Produits populaires',
  products = [],
  viewAllLabel = 'Voir tous les produits →',
  viewAllHref,
}) {
  const headingId = useId()

  return (
    <section className="trending-products" aria-labelledby={headingId}>
      <h2 className="visually-hidden" id={headingId}>{title}</h2>
      <HorizontalScroll
        label={viewAllLabel}
        viewAllHref={viewAllHref}
        ariaLabel={title}
        itemWidth={205}
      >
        {products.map((product, index) => (
          <FeaturedProductCard
            key={product.id ?? product.titre}
            produit={product}
            rank={index + 1}
          />
        ))}
      </HorizontalScroll>
    </section>
  )
}
