import { Header } from './components/Header.jsx'
import { Hero } from './components/Hero.jsx'
import { Categories } from './components/Categories.jsx'
import { PromoGrid } from './components/PromoGrid.jsx'
import { ProductSection } from './components/ProductSection.jsx'
import { Collections } from './components/Collections.jsx'
import { BestSellers } from './components/BestSellers.jsx'
import { BenefitsApp } from './components/BenefitsApp.jsx'
import { Community } from './components/Community.jsx'
import { Icon } from './components/Icons.jsx'
import { Footer } from './components/Footer.jsx'
import { products } from './data/catalog.js'
import './App.css'

/** Assemble the storefront from reusable sections. */
export default function App() {
  return (
    <div className="site-shell">
      <div className="topline"><span>La plateforme des producteurs et des éleveurs</span><span><Icon name="pin" size={13}/> Lubumbashi, RDC <b>⌄</b></span><span><Icon name="truck" size={15}/> Livraison partout en RDC <b>→</b></span></div>
      <Header />
      <main>
        <Hero />
        <Categories />
        <PromoGrid />
        <Collections />
        <ProductSection title="Bonnes affaires" eyebrow="OFFRES DE LA SEMAINE" items={products.deals} countdown />
        <ProductSection title="Nouveautés" eyebrow="FRAÎCHEMENT ARRIVÉS" items={products.newArrivals} feature />
        <BestSellers />
        <BenefitsApp />
        <Community />
      </main>
      <Footer />
    </div>
  )
}
