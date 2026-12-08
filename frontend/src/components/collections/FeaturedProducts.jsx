import HorizontalScroll from '../scroll/HorizontalScroll.jsx'
import FeaturedProductCard from '../cards/FeaturedProductCard.jsx'
import './trendingProducts.css'

/** Affiche les produits populaires dans une rangée défilante. */
export default function FeaturedProducts({
  title = 'Produits populaires',
  products = [],
  viewAllLabel = 'Voir tous les produits →',
  viewAllHref,
}) {
  return (
    <section className="trending-products" aria-label={title}>
      <HorizontalScroll
        title={title}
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
