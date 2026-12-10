import { useEffect, useMemo, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { initialSellerSettings } from '../data/demoData.js'
import SellerSidebar from '../components/SellerSidebar.jsx'
import SellerTopbar from '../components/SellerTopbar.jsx'
import usePersistedState from '../utils/usePersistedState.js'
import { SellerContext } from '../context/SellerContext.jsx'
import useAuth from '../../context/useAuth.js'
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
  const { user } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const [savedProfile, setSavedProfile] = usePersistedState('agrosphere.seller.profile', initialSellerSettings)
  const owner = [user.first_name, user.last_name].filter(Boolean).join(' ') || user.username
  const firstName = user.first_name || owner.split(/\s+/)[0]
  const profile = useMemo(() => ({
    ...savedProfile,
    owner,
    store: savedProfile.store || `Boutique ${firstName}`,
    email: user.email,
    phone: user.profile?.phone || savedProfile.phone,
    location: user.profile?.location || savedProfile.location,
  }), [savedProfile, owner, firstName, user.email, user.profile])
  function setProfile(nextProfile) {
    setSavedProfile((current) => ({ ...current, ...nextProfile, owner, email: user.email }))
  }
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
            <span className="seller-demo-indicator"><i className="bi bi-shield-check" aria-hidden="true" /> Espace connecté</span>
          </footer>
        </div>
      </div>
    </SellerContext.Provider>
  )
}
