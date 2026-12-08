import { useEffect, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { initialSellerSettings } from '../data/demoData.js'
import SellerSidebar from '../components/SellerSidebar.jsx'
import SellerTopbar from '../components/SellerTopbar.jsx'
import usePersistedState from '../utils/usePersistedState.js'
import { SellerContext } from '../context/SellerContext.jsx'
import './seller.css'

const pageTitles = {
  '/seller': 'Vue d’ensemble',
  '/seller/inventory': 'Inventaire',
  '/seller/orders': 'Commandes',
  '/seller/reports': 'Rapports',
  '/seller/settings': 'Paramètres',
}

export default function SellerLayout() {
  const location = useLocation()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const [profile, setProfile] = usePersistedState('agrosphere.seller.profile', initialSellerSettings)
  const title = pageTitles[location.pathname] ?? 'Espace vendeur'

  useEffect(() => {
    document.title = `${title} · Espace vendeur · AgroSphere`
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [title])

  function searchInventory(query) {
    navigate(`/seller/inventory?search=${encodeURIComponent(query)}`)
    setMenuOpen(false)
  }

  return (
    <SellerContext.Provider value={{ profile, setProfile }}>
      <div className="seller-shell">
        <a className="seller-skip-link" href="#seller-main">Aller au contenu</a>
        <SellerSidebar profile={profile} open={menuOpen} onClose={() => setMenuOpen(false)} onNavigate={() => setMenuOpen(false)} />
        <div className="seller-workspace">
          <SellerTopbar
            profile={profile}
            title={title}
            onMenuToggle={() => setMenuOpen((open) => !open)}
            onSearch={searchInventory}
          />
          <main className="seller-main" id="seller-main">
            <Outlet />
          </main>
          <footer className="seller-footer">
            <span>© {new Date().getFullYear()} AgroSphere</span>
            <span>Des récoltes locales, un commerce qui grandit.</span>
            <span className="seller-demo-indicator"><i className="bi bi-circle-fill" aria-hidden="true" /> Données de démonstration</span>
          </footer>
        </div>
      </div>
    </SellerContext.Provider>
  )
}
