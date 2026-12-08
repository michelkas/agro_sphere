import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

const notifications = [
  { icon: 'bi-bag-check', title: 'Nouvelle commande reçue', detail: 'CMD-2048 · il y a 18 min', tone: 'green' },
  { icon: 'bi-box-seam', title: 'Stock faible', detail: 'Aubergines locales · 7 unités', tone: 'amber' },
  { icon: 'bi-star', title: 'Nouvel avis client', detail: '5 étoiles · hier', tone: 'blue' },
]

export default function SellerTopbar({ profile, title, onMenuToggle, onSearch }) {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)
  const [showNotifications, setShowNotifications] = useState(false)
  const initials = profile.owner.trim().split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase()

  function submitSearch(event) {
    event.preventDefault()
    const search = query.trim()
    if (search) {
      onSearch(search)
      setMobileSearchOpen(false)
    }
  }

  return (
    <header className="seller-topbar">
      <div className="seller-topbar-leading">
        <button type="button" className="seller-menu-toggle" onClick={onMenuToggle} aria-label="Ouvrir le menu">
          <i className="bi bi-list" aria-hidden="true" />
        </button>
        <div className="seller-breadcrumb">
          <span>Espace vendeur</span>
          <i className="bi bi-chevron-right" aria-hidden="true" />
          <strong>{title}</strong>
        </div>
      </div>

      <form className={`seller-global-search ${mobileSearchOpen ? 'is-open' : ''}`} role="search" onSubmit={submitSearch}>
        <i className="bi bi-search" aria-hidden="true" />
        <button
          type="button"
          className="seller-global-search-toggle"
          aria-label={mobileSearchOpen ? 'Fermer la recherche' : 'Ouvrir la recherche'}
          onClick={() => setMobileSearchOpen((open) => !open)}
        >
          <i className="bi bi-search" aria-hidden="true" />
        </button>
        <input
          type="search"
          aria-label="Rechercher dans mon inventaire"
          placeholder="Rechercher un produit…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <kbd>Entrée</kbd>
      </form>

      <div className="seller-topbar-actions">
        <div className="seller-notification-wrap">
          <button
            type="button"
            className={`seller-icon-button ${showNotifications ? 'is-selected' : ''}`}
            aria-label="Notifications"
            aria-expanded={showNotifications}
            onClick={() => setShowNotifications((visible) => !visible)}
          >
            <i className="bi bi-bell" aria-hidden="true" />
            <span className="seller-notification-dot" />
          </button>
          {showNotifications ? (
            <div className="seller-notification-popover">
              <div className="seller-popover-heading">
                <div><strong>Notifications</strong><span>3 nouvelles</span></div>
                <button type="button" onClick={() => setShowNotifications(false)} aria-label="Fermer">
                  <i className="bi bi-x-lg" aria-hidden="true" />
                </button>
              </div>
              {notifications.map((notification) => (
                <div className="seller-notification-item" key={notification.title}>
                  <span className={`seller-notification-icon tone-${notification.tone}`}>
                    <i className={`bi ${notification.icon}`} aria-hidden="true" />
                  </span>
                  <span><strong>{notification.title}</strong><small>{notification.detail}</small></span>
                </div>
              ))}
            </div>
          ) : null}
        </div>
        <span className="seller-topbar-divider" />
        <button type="button" className="seller-profile-button" onClick={() => navigate('/seller/settings')}>
          <span className="seller-avatar">{initials}</span>
          <span className="seller-profile-copy"><strong>{profile.owner}</strong><small>Administrateur</small></span>
          <i className="bi bi-chevron-down" aria-hidden="true" />
        </button>
      </div>
    </header>
  )
}
