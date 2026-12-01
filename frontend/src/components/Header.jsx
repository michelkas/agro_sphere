import { useEffect, useRef, useState } from 'react'
import { Icon } from './Icons.jsx'

const links = [
  { label: 'Accueil', href: '#accueil' },
  { label: 'Catégories', href: '#categories', dropdown: true },
  { label: 'Marché local', href: '#terroir' },
  { label: 'Équipements', href: '#equipements' },
  { label: 'Conseils', href: '#conseils', fresh: true },
]

/** Main storefront navigation with accessible mobile menu and search shortcut. */
export function Header() {
  const [query, setQuery] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const searchRef = useRef(null)

  useEffect(() => {
    function handleShortcut(event) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        searchRef.current?.focus()
      }
      if (event.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', handleShortcut)
    return () => window.removeEventListener('keydown', handleShortcut)
  }, [])

  function submitSearch(event) {
    event.preventDefault()
    if (query.trim()) window.location.hash = `terroir?q=${encodeURIComponent(query.trim())}`
  }

  return <header className="header">
    <a className="brand" href="#accueil" aria-label="AgroSphère, accueil">
      <span className="brand-mark"><span className="brand-leaf">a</span><span className="brand-spark">✳</span></span>
      <span>agro<span>sphère</span><small>LE MONDE AGRICOLE, ENSEMBLE</small></span>
    </a>

    <nav className={menuOpen ? 'nav nav-open' : 'nav'} aria-label="Navigation principale">
      {links.map((link) => <a href={link.href} key={link.label} onClick={() => setMenuOpen(false)}>
        {link.label}{link.dropdown && <Icon className="nav-chevron" name="chevron" size={13} />}{link.fresh && <span className="nav-new">NOUVEAU</span>}
      </a>)}
    </nav>

    <form className="search" role="search" onSubmit={submitSearch}>
      <Icon name="search" size={17}/>
      <input ref={searchRef} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Rechercher un produit…" aria-label="Rechercher un produit" />
      <kbd aria-hidden="true">⌘ K</kbd>
      <button className="search-submit" type="submit" aria-label="Lancer la recherche"><Icon name="search" size={16}/></button>
    </form>

    <div className="header-actions">
      <a className="header-action account" href="#connexion" aria-label="Mon compte"><Icon name="user" size={19}/><span>Mon compte</span></a>
      <a className="header-action favorites" href="#favoris" aria-label="Mes favoris"><Icon name="heart" size={19}/></a>
      <a className="header-action basket" href="#panier" aria-label="Mon panier, 0 article"><Icon name="bag" size={20}/><i>0</i></a>
    </div>

    <button className="menu-toggle" type="button" onClick={() => setMenuOpen((open) => !open)} aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'} aria-expanded={menuOpen}>
      <Icon name={menuOpen ? 'close' : 'menu'} size={22}/>
    </button>
  </header>
}
