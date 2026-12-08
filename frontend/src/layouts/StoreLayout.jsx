import { Outlet, useNavigate } from 'react-router-dom'
import Navbar from '../components/navbar/Navbar.jsx'
import Footer from '../components/footer/Footer.jsx'

/** Cadre partagé par toutes les pages de la boutique. */
export default function StoreLayout() {
  const navigate = useNavigate()

  function rechercherProduits(query) {
    const search = query ? `?q=${encodeURIComponent(query)}` : ''
    navigate({ pathname: '/', search })
  }

  return (
    <div className="agro-site-shell">
      <Navbar onSearch={rechercherProduits} />
      <Outlet />
      <Footer />
    </div>
  )
}
