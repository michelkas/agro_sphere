import { NavLink, useNavigate } from 'react-router-dom'

const menuItems = [
  { label: 'Vue d’ensemble', to: '/seller', icon: 'bi-grid-1x2-fill', end: true },
  { label: 'Inventaire', to: '/seller/inventory', icon: 'bi-box-seam' },
  { label: 'Commandes', to: '/seller/orders', icon: 'bi-receipt' },
  { label: 'Rapports', to: '/seller/reports', icon: 'bi-bar-chart-line' },
]

export default function SellerSidebar({ profile, open, onNavigate, onClose }) {
  const navigate = useNavigate()
  const initials = profile.owner.trim().split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase()

  return (
    <>
      <button
        type="button"
        className={`seller-sidebar-backdrop ${open ? 'is-visible' : ''}`}
        aria-label="Fermer le menu"
        onClick={onClose}
        tabIndex={open ? 0 : -1}
      />
      <aside className={`seller-sidebar ${open ? 'is-open' : ''}`} aria-label="Menu vendeur">
        <div className="seller-brand-lockup">
          <span className="seller-brand-symbol" aria-hidden="true">
            <i className="bi bi-leaf-fill" />
          </span>
          <span className="seller-brand-copy">
            <strong>AgroSphere</strong>
            <small>Espace vendeur</small>
          </span>
          <button type="button" className="seller-sidebar-close" onClick={onClose} aria-label="Fermer le menu">
            <i className="bi bi-x-lg" aria-hidden="true" />
          </button>
        </div>

        <div className="seller-sidebar-scroll">
          <div className="seller-sidebar-label">Espace de travail</div>
          <nav className="seller-navigation" aria-label="Navigation vendeur">
            {menuItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => `seller-nav-link ${isActive ? 'is-active' : ''}`}
                onClick={onNavigate}
              >
                <i className={`bi ${item.icon}`} aria-hidden="true" />
                <span>{item.label}</span>
                {item.to.endsWith('/orders') ? <span className="seller-nav-count">8</span> : null}
              </NavLink>
            ))}
          </nav>

          <div className="seller-sidebar-label seller-sidebar-label-tools">Préférences</div>
          <nav className="seller-navigation" aria-label="Préférences vendeur">
            <NavLink
              to="/seller/settings"
              className={({ isActive }) => `seller-nav-link ${isActive ? 'is-active' : ''}`}
              onClick={onNavigate}
            >
              <i className="bi bi-gear" aria-hidden="true" />
              <span>Paramètres</span>
            </NavLink>
            <button type="button" className="seller-nav-link" onClick={() => navigate('/')}>
              <i className="bi bi-box-arrow-up-right" aria-hidden="true" />
              <span>Voir la boutique</span>
            </button>
          </nav>
        </div>

        <div className="seller-sidebar-help">
          <span className="seller-help-icon" aria-hidden="true"><i className="bi bi-lightbulb" /></span>
          <strong>Besoin d’un coup de main ?</strong>
          <p>Retrouvez nos conseils pour développer votre activité.</p>
          <a href="mailto:assistance@agrosphere.cd">Centre d’aide <i className="bi bi-arrow-up-right" aria-hidden="true" /></a>
        </div>

        <div className="seller-sidebar-footer">
          <span className="seller-avatar seller-avatar-sidebar">{initials}</span>
          <span className="seller-sidebar-user">
            <strong>{profile.owner}</strong>
            <small>Vendeur vérifié</small>
          </span>
          <i className="bi bi-three-dots" aria-hidden="true" />
        </div>
      </aside>
    </>
  )
}
