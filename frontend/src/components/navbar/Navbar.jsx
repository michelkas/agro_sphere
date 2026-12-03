import './navbar.css'

const navItems = [
  { label: 'Boutique', href: '#produits', icon: 'bi-chevron-down' },
  { label: 'Catégories', href: '#produits', icon: 'bi-chevron-down' },
  { label: 'Promotions', href: '#produits' },
  { label: 'Nouveautés', href: '#produits' },
  { label: 'Nos producteurs', href: '#produits' },
]

function IconButton({ label, icon, badge }) {
  return (
    <button className="btn btn-link agro-icon-button position-relative p-2" type="button" aria-label={label}>
      <i className={`bi ${icon}`} aria-hidden="true" />
      {badge ? <span className="badge rounded-pill agro-icon-badge">{badge}<span className="visually-hidden">article dans le panier</span></span> : null}
    </button>
  )
}

export default function Navbar({ onSearch }) {
  function handleSearch(event) {
    event.preventDefault()
    const query = new FormData(event.currentTarget).get('q')?.toString().trim()
    onSearch?.(query ?? '')
  }

  return (
    <header className="agro-header">
      <div className="bg-body-tertiary border-bottom">
        <div className="container-fluid agro-container d-flex justify-content-between align-items-center gap-3 py-2 small">
          <div className="d-flex align-items-center gap-3 gap-lg-4">
            <button className="btn btn-link agro-utility-select p-0 text-nowrap" type="button" aria-label="Langue : français">
              <i className="bi bi-globe2" aria-hidden="true" /> Français <i className="bi bi-chevron-down agro-chevron" aria-hidden="true" />
            </button>
            <button className="btn btn-link agro-utility-select p-0 text-nowrap" type="button" aria-label="Devise : franc congolais">
              <i className="bi bi-currency-exchange" aria-hidden="true" /> CDF <i className="bi bi-chevron-down agro-chevron" aria-hidden="true" />
            </button>
            <span className="agro-shipping text-nowrap"><i className="bi bi-box-seam" aria-hidden="true" /> Des produits frais, livrés chez vous</span>
          </div>
          <div className="d-none d-lg-flex align-items-center gap-4 agro-utility-links">
            <a href="#suivi"><i className="bi bi-truck" aria-hidden="true" /> Suivre ma commande</a>
            <a href="#aide"><i className="bi bi-headset" aria-hidden="true" /> Aide</a>
            <a href="#localisation"><i className="bi bi-geo-alt" aria-hidden="true" /> Nos points de vente</a>
          </div>
        </div>
      </div>

      <div className="container-fluid agro-container">
       <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 py-3">
        <a className="agro-brand" href="#accueil" aria-label="AgroSphere, accueil">
          <span className="agro-brand-mark" aria-hidden="true"><i /><i /></span>
          <span>Agro<span>Sphere</span></span>
        </a>

        <nav className="navbar navbar-expand p-0 agro-nav" aria-label="Navigation principale">
          <div className="navbar-nav flex-row flex-nowrap gap-3 gap-xl-4">
          {navItems.map(({ label, href, icon }) => (
            <a className="nav-link p-0 text-nowrap" key={label} href={href}>{label}{icon ? <i className={`bi ${icon}`} aria-hidden="true" /> : null}</a>
          ))}
          </div>
        </nav>

        <form className="input-group agro-search" role="search" onSubmit={handleSearch}>
          <label className="visually-hidden" htmlFor="agro-search-input">Rechercher un produit</label>
          <input className="form-control" id="agro-search-input" name="q" type="search" placeholder="Rechercher un produit…" />
          <button className="btn btn-success" type="submit" aria-label="Rechercher"><i className="bi bi-search" aria-hidden="true" /></button>
        </form>

        <div className="agro-actions" aria-label="Mon compte et mon panier">
          <IconButton label="Mon compte" icon="bi-person" />
          <IconButton label="Mes favoris" icon="bi-heart" />
          <IconButton label="Mon panier" icon="bi-basket2" badge="0" />
        </div>
       </div>
      </div>
    </header>
  )
}
