import { useNavigate, useSearchParams } from 'react-router-dom'
import FeaturedProducts from '../components/collections/FeaturedProducts.jsx'
import NewArrivals from '../components/collections/NewArrivals.jsx'
import CategoryPromotions from '../components/collections/CategoryPromotions.jsx'
import CategoryProductGroups from '../components/collections/CategoryProductGroups.jsx'
import WeatherHero from '../components/WeatherHero.jsx'
import ProductCard from '../components/cards/Card.jsx'
import HorizontalScroll from '../components/scroll/HorizontalScroll.jsx'
import produits from '../data/products.js'
import slugify from '../utils/slugify.js'

export default function Home() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const recherche = searchParams.get('q') ?? ''
  const rechercheNormalisee = slugify(recherche)
  const ouvrirProduit = (produit) => {
    navigate(`/produit/${slugify(produit.titre)}`, { state: { product: produit } })
  }
  const produitsFiltres = produits.filter((produit) =>
    slugify(produit.titre).includes(rechercheNormalisee),
  )

  return (
    <main id="accueil" className="container agro-home flex-grow-1">
      <WeatherHero />
      <CategoryPromotions />

      <section id="produits" aria-label="Nos produits">
        {produitsFiltres.length ? (
          <>
            <NewArrivals products={produitsFiltres} />
            <HorizontalScroll
              title="Produits du marché"
              label="Voir tous les produits"
              ariaLabel="Liste des produits"
              itemWidth={230}
            >
              {produitsFiltres.map((produit) => (
                <ProductCard key={produit.titre} {...produit} devise="CDF" onVoir={() => ouvrirProduit(produit)} />
              ))}
            </HorizontalScroll>
          </>
        ) : (
          <p className="agro-empty-state" role="status">
            Aucun produit ne correspond à « {recherche} ». Essayez un autre nom de produit.
          </p>
        )}
      </section>

      {produitsFiltres.length ? (
        <>
          <CategoryProductGroups products={produitsFiltres} onOpenProduct={ouvrirProduit} />
          <section id="collections" aria-label="Nos collections">
            <FeaturedProducts products={produitsFiltres} />
          </section>
        </>
      ) : null}
    </main>
  )
}
