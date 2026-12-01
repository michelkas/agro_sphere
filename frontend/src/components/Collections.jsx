const collections = [
  { name: 'La ferme maraîchère', caption: 'Des récoltes pleines de vie', icon: '🥬', tone: 'collection-a' },
  { name: 'Élevage responsable', caption: 'Le soin au quotidien', icon: '🐓', tone: 'collection-b' },
  { name: 'Les outils du champ', caption: 'Prêts pour chaque saison', icon: '🚜', tone: 'collection-c' },
  { name: 'Le marché du terroir', caption: 'Nos producteurs à l’honneur', icon: '🌽', tone: 'collection-d' },
]

/** Collection strip placed between campaigns and product offers. */
export function Collections() {
  return <section className="collections-section"><div className="section-heading"><div><span className="eyebrow">INSPIRATION & SAVOIR-FAIRE</span><h2>Nos univers agricoles</h2></div><a className="text-link" href="#categories">Tout explorer <span>↗</span></a></div><div className="collections-grid">{collections.map((collection) => <a className={`collection-card ${collection.tone}`} href="#terroir" key={collection.name}><span className="collection-copy"><b>{collection.name}</b><small>{collection.caption}</small><i>Découvrir ↗</i></span><span className="collection-image">{collection.icon}</span></a>)}</div></section>
}
