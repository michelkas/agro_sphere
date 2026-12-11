import './navbar.css'
import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import SearchBar from '../catalog/SearchBar.jsx'
import useAuth from '../../context/useAuth.js'
import useCommerce from '../../context/useCommerce.js'

const navItems = [
  { label: 'Promotions', href: '/#collections' },
  { label: 'Meilleures ventes', href: '/#produits' },
  { label: 'Nouveautés', href: '/#produits' },
  { label: 'Producteurs locaux', href: '/#collections' },
]

function ActionButton({ eyebrow, label, icon, badge, to }) {
  const Tag = to ? Link : 'button'

  return (
    <Tag className="agro-action-button" {...(to ? { to } : { type: 'button' })} aria-label={`${eyebrow} ${label}`}>
      <span className="agro-action-icon position-relative">
        <i className={`bi ${icon}`} aria-hidden="true" />
        {badge != null ? <span className="agro-icon-badge">{badge}</span> : null}
      </span>
      <span className="agro-action-copy">
        <small>{eyebrow}</small>
        <strong>{label}</strong>
      </span>
    </Tag>
  )
}

export default function Navbar({ onSearch }) {
  const location = useLocation()
  const { user } = useAuth()
  const { canShop, cartCount, favoriteCount } = useCommerce()
  const queryFromUrl = new URLSearchParams(location.search).get('q') ?? ''
  const [searchState, setSearchState] = useState({ query: queryFromUrl, value: queryFromUrl })
  const searchValue = searchState.query === queryFromUrl ? searchState.value : queryFromUrl

  useEffect(() => {
    const query = searchValue.trim()
    if (query === queryFromUrl) return undefined

    const timer = window.setTimeout(() => onSearch?.(query, { replace: true }), 320)
    return () => window.clearTimeout(timer)
  }, [onSearch, queryFromUrl, searchValue])

  function submitSearch(query) {
    onSearch?.(query, { replace: false })
  }

  const accountName = user?.first_name || user?.username
  const activeRole = user?.profile?.role?.name === 'seller' ? 'Vendeur' : 'Acheteur'
  const hasSellerRole = user?.roles?.some((role) => role.name === 'seller')
  const sellerTarget = !user ? '/connexion' : hasSellerRole && user.profile?.role?.name === 'seller' ? '/seller' : '/compte?section=roles'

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
            onChange={(value) => setSearchState({ query: queryFromUrl, value })}
            onSubmit={submitSearch}
            placeholder="Rechercher un article…"
            label="Rechercher dans AgroSphere"
          />

          <div className="agro-actions" aria-label="Compte et panier">
            <ActionButton
              eyebrow={user ? activeRole : ''}
              label={user ? accountName : 'Connexion'}
              icon={user ? 'bi-person-circle' : 'bi-person'}
              to={user ? '/compte' : '/connexion'}
            />
            {canShop ? (
              <>
                <ActionButton eyebrow="Vos sélections" label="Favoris" icon="bi-heart" to="/favoris" badge={favoriteCount} />
                <ActionButton eyebrow="Votre sélection" label="Panier" icon="bi-basket2" to="/panier" badge={cartCount} />
              </>
            ) : null}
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
          <Link className="agro-seller-link" to={sellerTarget}>
            <i className="bi bi-shop-window" aria-hidden="true" />
            <span>{hasSellerRole && user?.profile?.role?.name !== 'seller' ? 'Activer mon compte vendeur' : 'Espace vendeur'}</span>
          </Link>
        </div>
      </div>
    </header>
  )
}
