import { useCallback } from 'react'
import { Outlet, useNavigate } from 'react-router-dom'
import Navbar from '../components/navbar/Navbar.jsx'
import Footer from '../components/footer/Footer.jsx'
import { CommerceProvider } from '../context/CommerceContext.jsx'
import '../context/commerce.css'

/** Cadre partagé par toutes les pages de la boutique. */
export default function StoreLayout() {
  const navigate = useNavigate()

  const rechercherProduits = useCallback((query, { replace = false } = {}) => {
    const search = query ? `?q=${encodeURIComponent(query)}` : ''
    navigate({ pathname: '/articles', search }, { replace })
  }, [navigate])

  return (
    <CommerceProvider>
      <div className="agro-site-shell">
        <Navbar onSearch={rechercherProduits} />
        <Outlet />
        <Footer />
      </div>
    </CommerceProvider>
  )
}
