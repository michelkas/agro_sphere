import './categoryPromotions.css'

const categories = [
  {
    label: 'Tous les rayons',
    image: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=160&q=75',
  },
  {
    label: 'Fruits & légumes',
    image: 'https://images.unsplash.com/photo-1619566636858-adf3ef46400b?auto=format&fit=crop&w=160&q=75',
  },
  {
    label: 'Lait & œufs',
    image: 'https://images.unsplash.com/photo-1518569656558-1f25e69d93d7?auto=format&fit=crop&w=160&q=75',
  },
  {
    label: 'Viandes & poissons',
    image: 'https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?auto=format&fit=crop&w=160&q=75',
  },
  {
    label: 'Boulangerie',
    image: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=160&q=75',
  },
  {
    label: 'Boissons',
    image: 'https://images.unsplash.com/photo-1544145945-f90425340c7e?auto=format&fit=crop&w=160&q=75',
  },
  {
    label: 'Surgelés',
    image: 'https://images.unsplash.com/photo-1498498033378-3c6c08e93d79?auto=format&fit=crop&w=160&q=75',
  },
  {
    label: 'Épicerie',
    image: 'https://images.unsplash.com/photo-1606787366850-de6330128bfc?auto=format&fit=crop&w=160&q=75',
  },
  {
    label: 'Maison & entretien',
    image: 'https://images.unsplash.com/photo-1585421514738-01798e348b17?auto=format&fit=crop&w=160&q=75',
  },
]

export default function CategoryPromotions() {
  return (
    <section className="market-showcase" aria-label="Rayons et offres du marché">
      <nav className="market-category-bar" aria-label="Parcourir les catégories">
        {categories.map((category, index) => (
          <a
            className={`market-category${index === 0 ? ' market-category-all' : ''}`}
            href="#produits"
            key={category.label}
          >
            {index === 0 ? (
              <span className="market-category-all-icon" aria-hidden="true"><i className="bi bi-grid-fill" /></span>
            ) : (
              <img src={category.image} alt="" loading="lazy" />
            )}
            <span>{category.label}</span>
          </a>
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
