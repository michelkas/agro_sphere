export default function CatalogToolbar({ count = 0, ordering = 'recent', onOrderingChange }) {
  const formattedCount = new Intl.NumberFormat('fr-CD').format(count)

  return (
    <div className="catalog-toolbar">
      <p className="catalog-result-count" aria-live="polite">
        <strong>{formattedCount}</strong> {count > 1 ? 'articles' : 'article'} disponible{count > 1 ? 's' : ''}
      </p>
      <label className="catalog-sort">
        <span>Trier par</span>
        <select value={ordering} onChange={(event) => onOrderingChange?.(event.target.value)}>
          <option value="recent">Plus récents</option>
          <option value="price_asc">Prix croissant</option>
          <option value="price_desc">Prix décroissant</option>
        </select>
      </label>
    </div>
  )
}
