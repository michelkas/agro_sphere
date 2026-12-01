import { categories } from '../data/catalog.js'

/** Clickable shortcut tiles for the main agricultural departments. */
export function Categories() {
  return <section className="categories-section" id="categories"><div className="category-list">{categories.map((item, index) => <a className="category" href="#terroir" key={item.name}><span className={`category-icon category-${index}`}>{item.icon}</span><b>{item.name}</b><small>{item.count}</small></a>)}<a className="category category-all" href="#categories"><span className="category-icon">✳</span><b>Tout voir</b><small>Nos filières</small></a></div></section>
}
