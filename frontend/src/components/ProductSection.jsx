import { useEffect, useState } from 'react'

/** Responsive product row. Pass a title and an array from the catalog API. */
export function ProductSection({ title, eyebrow, items, countdown = false, feature = false }) {
  const [seconds, setSeconds] = useState(7 * 3600 + 45 * 60 + 32)
  useEffect(() => {
    if (!countdown) return undefined
    const timer = window.setInterval(() => setSeconds((value) => value > 0 ? value - 1 : 0), 1000)
    return () => window.clearInterval(timer)
  }, [countdown])
  const timerText = [Math.floor(seconds / 3600), Math.floor((seconds % 3600) / 60), seconds % 60].map((value) => String(value).padStart(2, '0')).join(' : ')
  return <section className={`product-section ${countdown ? 'deals-section' : ''} ${feature ? 'new-section' : ''}`} id="terroir"><div className="section-heading"><div><span className="eyebrow">{eyebrow}</span><h2>{title} {countdown && <span className="deal-timer">{timerText}</span>}</h2></div><a className="text-link" href="#categories">Tout voir <span>↗</span></a></div><div className={`product-grid ${feature ? 'product-grid-feature' : ''}`}>{feature && <article className="arrival-feature"><div><i>NOUVEAU · SAISON 2026</i><b>Tout pour<br/>bien récolter.</b><a href="#categories">Explorer la sélection ↗</a></div><span>🌿</span></article>}{items.map((item) => <article className="product-card" key={item.name}><a className="product-visual" style={{ '--card-bg': item.color, '--product-image': `url(https://images.unsplash.com/${item.image}?auto=format&fit=crop&w=720&q=82)` }} href="#produit"><span className="product-badges">{item.badge && <i>{item.badge}</i>}</span><button aria-label={`Ajouter ${item.name} aux favoris`}>♡</button><span className="product-view">Voir le produit ↗</span></a><div className="product-info"><small>{item.meta}</small><a href="#produit" className="product-name">{item.name}</a><div className="product-rating"><span>★★★★★</span> {item.rating} <i>·</i> Avis clients</div><div className="product-price">{item.price} {item.oldPrice && <del>{item.oldPrice}</del>}<button aria-label={`Ajouter ${item.name} au panier`}>＋</button></div></div></article>)}</div></section>
}
