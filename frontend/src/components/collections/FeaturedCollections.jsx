import { useId } from 'react'
import HorizontalScroll from '../scroll/HorizontalScroll.jsx'
import './featuredCollections.css'

const defaultCollections = [
  {
    title: 'Fruits du marché',
    description: 'La fraîcheur de saison',
    href: '#produits',
    icon: 'bi-apple',
    tone: 'peach',
  },
  {
    title: 'Légumes frais',
    description: 'Cultivés près de chez vous',
    href: '#produits',
    icon: 'bi-basket2',
    tone: 'green',
  },
  {
    title: 'Céréales & graines',
    description: 'Les essentiels du terroir',
    href: '#produits',
    icon: 'bi-moisture',
    tone: 'gold',
  },
  {
    title: 'Marché local',
    description: 'Découvrez nos producteurs',
    href: '#produits',
    icon: 'bi-shop',
    tone: 'blue',
  },
]

/** Grille réutilisable de collections mises en avant. */
export default function FeaturedCollections({
  title = 'Collections à découvrir',
  collections = defaultCollections,
  actionLabel = 'Explorer',
}) {
  const headingId = useId()
  return (
    <section className="featured-collections" aria-labelledby={headingId}>
      <div className="featured-collections-heading">
        <h2 id={headingId}>{title}</h2>
        <a href="#produits" className="featured-collections-all">Tout voir <span aria-hidden="true">→</span></a>
      </div>
      <HorizontalScroll label="Tout voir →" ariaLabel={title} itemWidth={260}>
        {collections.map((collection) => (
          <article className="featured-collection-card" key={collection.title}>
            <div className="featured-collection-copy">
              <h3>{collection.title}</h3>
              <p>{collection.description}</p>
              <a href={collection.href} className="featured-collection-link">
                {actionLabel}<span aria-hidden="true"> →</span>
              </a>
            </div>
            <div className={`featured-collection-visual tone-${collection.tone || 'green'}`} aria-hidden="true">
              <span className="featured-collection-orbit" />
              <i className={`bi ${collection.icon || 'bi-basket2'}`} />
            </div>
          </article>
        ))}
      </HorizontalScroll>
    </section>
  )
}
