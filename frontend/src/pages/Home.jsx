import { useState } from 'react'
import ProductCard from '../components/cards/Card.jsx'
import HorizontalScroll from '../components/scroll/HorizontalScroll.jsx'
import Navbar from '../components/navbar/Navbar.jsx'
import FeaturedCollections from '../components/collections/FeaturedCollections.jsx'
import FeaturedProducts from '../components/collections/FeaturedProducts.jsx'
import WeatherHero from '../components/WeatherHero.jsx'

const noms = [
  'Maïs jaune local', 'Tomates fraîches', 'Avocats mûrs à point', 'Pommes de terre',
  'Haricots rouges', 'Oignons frais', 'Aubergines locales', 'Poivrons verts',
  'Riz local', 'Manioc frais', 'Patates douces', 'Arachides grillées',
  'Bananes plantain', 'Ananas sucré', 'Mangues fraîches', 'Épinards du marché',
  'Carottes fraîches', 'Choux verts', 'Courges locales', 'Piments rouges',
]

const images = [
  'https://images.unsplash.com/photo-1551754655-cd27e38d2076?auto=format&fit=crop&w=700&q=80',
  'https://images.unsplash.com/photo-1546094096-0df4bcaaa337?auto=format&fit=crop&w=700&q=80',
  'https://images.unsplash.com/photo-1523049673857-eb18f1d7b578?auto=format&fit=crop&w=700&q=80',
]

const produits = noms.map((titre, index) => ({
  titre,
  prix: 1200 + (index * 375) % 4300,
  ancienPrix: index % 3 === 0 ? 1800 + (index * 375) % 4300 : null,
  image: images[index % images.length],
  categorie: ['Récolte locale', 'Fruits & légumes', 'Sélection du marché'][index % 3],
  note: Number((4.2 + (index % 8) / 10).toFixed(1)),
  avis: 8 + index * 3,
  images: [images[index % images.length]],
}))

export default function Home() {
  const [recherche, setRecherche] = useState('')
  const produitsFiltres = produits.filter((produit) =>
    produit.titre.toLocaleLowerCase('fr').includes(recherche.toLocaleLowerCase('fr')),
  )

  return (
    <>
      <Navbar onSearch={setRecherche} />
      <main id="accueil" className=" container flex-grow-1 " >
        <WeatherHero />
        <section id="produits" aria-label="Nos produits">
          <HorizontalScroll label="Voir tous les produits" ariaLabel="Liste des produits" itemWidth={230}>
            {produitsFiltres.map((produit) => (
              <ProductCard key={produit.titre} {...produit} devise="CDF" />
            ))}
          </HorizontalScroll>
          {recherche && produitsFiltres.length === 0 ? (
            <p className="px-4 pb-4 text-secondary" role="status">Aucun produit ne correspond à « {recherche} ».</p>
          ) : null}
        </section>

      <section id="collections" aria-label="Nos collections">
       <FeaturedProducts products={produitsFiltres} />
      </section>
      </main>
    </>
  )
}
