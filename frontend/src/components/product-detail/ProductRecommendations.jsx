import { Link } from 'react-router-dom'
import { formatPrix } from './productDetailData.js'
import slugify from '../../utils/slugify.js'

function RelatedProductCard({ product, onOpen }) {
  return (
    <article className="pd-related-card">
      <button
        className="pd-related-image"
        type="button"
        onClick={() => onOpen(product)}
        aria-label={`Voir ${product.titre}`}
      >
        <img src={product.image} alt={product.titre} loading="lazy" />
        <span>
          <i className="bi bi-flower1" aria-hidden="true" /> Frais du jour
        </span>
      </button>
      <div className="pd-related-body">
        <div className="pd-related-meta">
          <span>Récolte locale</span>
          <span>★ {product.note.toFixed(1)}</span>
        </div>
        <h3>{product.titre}</h3>
        <p>
          <strong>{formatPrix(product.prix)} CDF</strong>
          <span> / pièce</span>
        </p>
      </div>
    </article>
  )
}

export default function ProductRecommendations({ products, onOpen }) {
  return (
    <section className="pd-related" aria-labelledby="pd-related-title">
      <div className="pd-related-heading">
        <h2 id="pd-related-title">Vous aimerez aussi</h2>
        <Link to="/#produits">
          Voir tous les produits <i className="bi bi-arrow-right" aria-hidden="true" />
        </Link>
      </div>
      <div className="pd-related-grid">
        {products.map((product) => (
          <RelatedProductCard
            key={product.titre}
            product={product}
            onOpen={(item) => onOpen(item, slugify(item.titre))}
          />
        ))}
      </div>
    </section>
  )
}
