import { useNavigate, useSearchParams } from 'react-router-dom'
import FeaturedProducts from '../components/collections/FeaturedProducts.jsx'
import NewArrivals from '../components/collections/NewArrivals.jsx'
import CategoryPromotions from '../components/collections/CategoryPromotions.jsx'
import CategoryProductGroups from '../components/collections/CategoryProductGroups.jsx'
import WeatherHero from '../components/WeatherHero.jsx'
import ProductsCard from '../components/collections/ProductsCard.jsx'
import produits from '../data/products.js'
import slugify from '../utils/slugify.js'

export default function Home() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const recherche = searchParams.get('q') ?? ''
  const rechercheNormalisee = slugify(recherche)
  const ouvrirArticle = (article) => {
    navigate(`/produit/${article.id}`, { state: { product: article } })
  }
  const produitsFiltres = produits.filter((produit) =>
    slugify(produit.titre).includes(rechercheNormalisee),
  )

  return (
    <main id="accueil" className="container agro-home flex-grow-1">
      <WeatherHero />
      <CategoryPromotions />

      <NewArrivals />
      <ProductsCard search={recherche} onOpenArticle={ouvrirArticle} />
      <CategoryProductGroups search={recherche} />

      {produitsFiltres.length ? (
        <>
          <section id="collections" aria-label="Nos collections">
            <FeaturedProducts products={produitsFiltres} />
          </section>
        </>
      ) : null}
    </main>
  )
}
