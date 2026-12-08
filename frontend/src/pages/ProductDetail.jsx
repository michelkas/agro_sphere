import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import catalogueProduits from '../data/products.js'
import ProductGallery from '../components/product-detail/ProductGallery.jsx'
import ProductInformation from '../components/product-detail/ProductInformation.jsx'
import ProductPurchasePanel from '../components/product-detail/ProductPurchasePanel.jsx'
import ProductRecommendations from '../components/product-detail/ProductRecommendations.jsx'
import { referenceProduct, relatedProducts } from '../components/product-detail/productDetailData.js'
import slugify from '../utils/slugify.js'
import './productDetail.css'

export default function ProductDetail() {
  const { slug = '' } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState('description')
  const product = useMemo(() => {
    const incomingProduct = location.state?.product
    const catalogueProduct = catalogueProduits.find((item) => slugify(item.titre) === slug)
    const suggestedProduct = relatedProducts.find((item) => slugify(item.titre) === slug)
    const selectedProduct = incomingProduct ?? catalogueProduct ?? suggestedProduct

    if (!selectedProduct) return referenceProduct
    return {
      ...referenceProduct,
      ...selectedProduct,
      galerie: selectedProduct.galerie ?? selectedProduct.images ?? [selectedProduct.image ?? referenceProduct.image],
    }
  }, [location.state?.product, slug])

  useEffect(() => {
    setActiveTab('description')
  }, [location.key])

  function openRelatedProduct(relatedProduct, relatedSlug) {
    navigate(`/produit/${relatedSlug}`, { state: { product: relatedProduct } })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <main className="pd-page">
      <div className="pd-container">
        <div className="pd-topline">
          <button type="button" className="pd-back" onClick={() => navigate(-1)}>
            <i className="bi bi-arrow-left" aria-hidden="true" /> Retour
          </button>
        </div>

        <nav className="pd-breadcrumb" aria-label="Fil d’Ariane">
          <Link to="/">Accueil</Link><i className="bi bi-chevron-right" aria-hidden="true" />
          <Link to="/#produits">Catégories</Link><i className="bi bi-chevron-right" aria-hidden="true" />
          <span aria-current="page">{product.titre}</span>
        </nav>

        <section className="pd-product" aria-labelledby="pd-title">
          <ProductGallery key={`gallery-${location.key}`} product={product} />
          <ProductPurchasePanel
            key={`purchase-${location.key}`}
            product={product}
            onShowReviews={() => setActiveTab('avis')}
          />
        </section>

        <ProductInformation product={product} activeTab={activeTab} onTabChange={setActiveTab} />
        <ProductRecommendations products={relatedProducts} onOpen={openRelatedProduct} />
      </div>
    </main>
  )
}
