import { useEffect, useState } from 'react'

const EMPTY_FILTERS = { category: '', minPrice: '', maxPrice: '', onSale: false, newOnly: false }

/** Filtres de catalogue contrôlés par le parent et réutilisables avec tout jeu de catégories. */
export default function CatalogFilters({
  categories = [],
  values = EMPTY_FILTERS,
  onApply,
  onReset,
}) {
  const [draft, setDraft] = useState({ ...EMPTY_FILTERS, ...values })
  const [mobileOpen, setMobileOpen] = useState(false)
  const [validationError, setValidationError] = useState('')

  useEffect(() => {
    setDraft({ ...EMPTY_FILTERS, ...values })
  }, [values.category, values.minPrice, values.maxPrice, values.onSale, values.newOnly])

  function change(field, value) {
    setDraft((previous) => ({ ...previous, [field]: value }))
    setValidationError('')
  }

  function submit(event) {
    event.preventDefault()
    if (draft.minPrice && draft.maxPrice && Number(draft.minPrice) > Number(draft.maxPrice)) {
      setValidationError('Le prix minimum doit être inférieur au prix maximum.')
      return
    }
    onApply?.(draft)
    setMobileOpen(false)
  }

  function reset() {
    setDraft(EMPTY_FILTERS)
    setValidationError('')
    onReset?.()
    setMobileOpen(false)
  }

  return (
    <aside className="catalog-filters" aria-label="Filtres des articles">
      <div className="catalog-filter-heading">
        <div>
          <span className="catalog-overline">Affiner la sélection</span>
          <h2>Filtres</h2>
        </div>
        <button
          className="catalog-filter-toggle"
          type="button"
          aria-expanded={mobileOpen}
          aria-controls="catalog-filter-fields"
          onClick={() => setMobileOpen((open) => !open)}
        >
          <span>{mobileOpen ? 'Masquer' : 'Afficher'}</span>
          <i className={`bi ${mobileOpen ? 'bi-chevron-up' : 'bi-chevron-down'}`} aria-hidden="true" />
        </button>
      </div>

      <form
        id="catalog-filter-fields"
        className={`catalog-filter-fields${mobileOpen ? ' catalog-filter-fields--open' : ''}`}
        onSubmit={submit}
      >
        <fieldset className="catalog-filter-group">
          <legend>Catégories</legend>
          <label className="catalog-filter-option">
            <input
              type="radio"
              name="catalog-category"
              value=""
              checked={!draft.category}
              onChange={() => change('category', '')}
            />
            <span>Toutes les catégories</span>
          </label>
          {categories.map((category) => (
            <label className="catalog-filter-option" key={category.id}>
              <input
                type="radio"
                name="catalog-category"
                value={category.id}
                checked={String(draft.category) === String(category.id)}
                onChange={() => change('category', String(category.id))}
              />
              <span>{category.name}</span>
            </label>
          ))}
          {!categories.length && (
            <p className="catalog-filter-note">Les catégories apparaîtront ici dès qu’elles seront disponibles.</p>
          )}
        </fieldset>

        <fieldset className="catalog-filter-group">
          <legend>Prix affiché (CDF)</legend>
          <div className="catalog-price-fields">
            <label>
              <span>Minimum</span>
              <input
                type="number"
                min="0"
                step="100"
                inputMode="numeric"
                value={draft.minPrice}
                onChange={(event) => change('minPrice', event.target.value)}
                placeholder="0"
              />
            </label>
            <span className="catalog-price-separator" aria-hidden="true">—</span>
            <label>
              <span>Maximum</span>
              <input
                type="number"
                min="0"
                step="100"
                inputMode="numeric"
                value={draft.maxPrice}
                onChange={(event) => change('maxPrice', event.target.value)}
                placeholder="Sans limite"
              />
            </label>
          </div>
        </fieldset>

        <fieldset className="catalog-filter-group catalog-filter-group--last">
          <legend>Offres</legend>
          <label className="catalog-filter-option">
            <input
              type="checkbox"
              checked={Boolean(draft.onSale)}
              onChange={(event) => change('onSale', event.target.checked)}
            />
            <span>Articles en promotion</span>
          </label>
          <label className="catalog-filter-option">
            <input
              type="checkbox"
              checked={Boolean(draft.newOnly)}
              onChange={(event) => change('newOnly', event.target.checked)}
            />
            <span>Nouveautés (7 derniers jours)</span>
          </label>
        </fieldset>

        <div className="catalog-filter-actions">
          <button className="catalog-filter-apply" type="submit">Appliquer les filtres</button>
          <button className="catalog-filter-reset" type="button" onClick={reset}>Effacer</button>
        </div>
        {validationError && <p className="catalog-filter-error" role="alert">{validationError}</p>}
      </form>
    </aside>
  )
}
