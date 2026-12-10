import { useId } from 'react'
import './searchBar.css'

/** Barre de recherche contrôlée, utilisable dans l’en-tête comme dans le catalogue. */
export default function SearchBar({
  value = '',
  onChange,
  onSubmit,
  placeholder = 'Rechercher un article…',
  label = 'Rechercher un article',
  className = '',
}) {
  const id = useId()

  function submitSearch(event) {
    event.preventDefault()
    onSubmit?.(value.trim())
  }

  return (
    <form className={`agro-search ${className}`.trim()} role="search" onSubmit={submitSearch}>
      <label className="visually-hidden" htmlFor={`agro-search-${id}`}>
        {label}
      </label>
      <input
        id={`agro-search-${id}`}
        name="q"
        type="search"
        value={value}
        onChange={(event) => onChange?.(event.target.value)}
        placeholder={placeholder}
        autoComplete="off"
      />
      <button type="submit" aria-label="Lancer la recherche">
        <i className="bi bi-search" aria-hidden="true" />
      </button>
    </form>
  )
}
