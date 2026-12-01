import { products } from '../data/catalog.js'

const ranked = [products.featured[0], products.equipment[0], products.featured[2], products.equipment[3], products.featured[1]]

/** Dark ranked strip echoing the bestseller bar in the reference. */
export function BestSellers() {
  return <section className="bestsellers"><div className="best-heading"><div><span className="eyebrow">ILS ONT FAIT LEUR PREUVE</span><h2>Les incontournables</h2></div><a href="#terroir">Voir tout <span>↗</span></a></div><div className="best-list">{ranked.map((item, index) => <a href="#produit" className="best-item" key={item.name}><b className="best-rank">0{index + 1}</b><span className="best-thumb" style={{ '--product-image': `url(https://images.unsplash.com/${item.image}?auto=format&fit=crop&w=200&q=70)` }} /><span className="best-copy"><i>CHOIX DES PRODUCTEURS</i><b>{item.name}</b><small>{item.price}</small></span><span className="best-add">＋</span></a>)}</div></section>
}
