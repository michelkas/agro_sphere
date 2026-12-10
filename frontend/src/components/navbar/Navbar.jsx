import './navbar.css'
import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import SearchBar from '../catalog/SearchBar.jsx'

const navItems = [
  { label: 'Promotions', href: '/#collections' },
  { label: 'Meilleures ventes', href: '/#produits' },
  { label: 'Nouveautés', href: '/#produits' },
  { label: 'Producteurs locaux', href: '/#collections' },
]

function ActionButton({ eyebrow, label, icon, badge }) {
  return (
    <button className="agro-action-button" type="button" aria-label={`${eyebrow} ${label}`}>
      <span className="agro-action-icon position-relative">
        <i className={`bi ${icon}`} aria-hidden="true" />
        {badge ? <span className="agro-icon-badge">{badge}</span> : null}
      </span>
      <span className="agro-action-copy">
        <small>{eyebrow}</small>
        <strong>{label}</strong>
      </span>
    </button>
  )
}

export default function Navbar({ onSearch }) {
  const location = useLocation()
  const queryFromUrl = new URLSearchParams(location.search).get('q') ?? ''
  const [searchValue, setSearchValue] = useState(queryFromUrl)

  useEffect(() => setSearchValue(queryFromUrl), [queryFromUrl])

  useEffect(() => {
    const query = searchValue.trim()
    if (query === queryFromUrl) return undefined

    const timer = window.setTimeout(() => onSearch?.(query, { replace: true }), 320)
    return () => window.clearTimeout(timer)
  }, [onSearch, queryFromUrl, searchValue])

  function submitSearch(query) {
    onSearch?.(query, { replace: false })
  }

  return (
    <header className="agro-header">
      <div className="agro-header-main">
        <div className="container-fluid agro-container agro-header-main-inner">
          <a className="agro-brand" href="/" aria-label="AgroSphere, accueil">
            <span className="agro-brand-mark" aria-hidden="true"><i /><i /></span>
            <span>Agro<span>Sphere</span></span>
          </a>

          <SearchBar
            value={searchValue}
            onChange={setSearchValue}
            onSubmit={submitSearch}
            placeholder="Rechercher un article…"
            label="Rechercher dans AgroSphere"
          />

          <div className="agro-actions" aria-label="Compte et panier">
            <ActionButton eyebrow="Bienvenue" label="Mon compte" icon="bi-person" />
            <ActionButton eyebrow="Mes produits" label="Favoris" icon="bi-heart" />
            <ActionButton eyebrow="Votre sélection" label="Panier" icon="bi-basket2" badge="0" />
          </div>
        </div>
      </div>

      <div className="agro-header-secondary">
        <div className="container-fluid agro-container agro-secondary-inner">
          <a className="agro-all-categories" href="/articles">
            <i className="bi bi-grid-3x3-gap-fill" aria-hidden="true" />
            Toutes les catégories
          </a>
          <nav className="agro-nav" aria-label="Navigation principale">
            {navItems.map(({ label, href }) => <a href={href} key={label}>{label}</a>)}
          </nav>
          <div className="agro-delivery">
            <i className="bi bi-geo-alt" aria-hidden="true" />
            <span><small>Livraison à</small><strong>Lubumbashi</strong></span>
          </div>
          <a className="agro-seller-link" href="/seller">
            <i className="bi bi-shop-window" aria-hidden="true" />
            <span>Espace vendeur</span>
          </a>
        </div>
      </div>
    </header>
  )
}
