import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import catalogueProduits from '../data/products.js'
import ProductGallery from '../components/product-detail/ProductGallery.jsx'
import ProductInformation from '../components/product-detail/ProductInformation.jsx'
import ProductPurchasePanel from '../components/product-detail/ProductPurchasePanel.jsx'
import ProductRecommendations from '../components/product-detail/ProductRecommendations.jsx'
import { referenceProduct, relatedProducts } from '../components/product-detail/productDetailData.js'
import { useGet } from '../services/httpService.jsx'
import slugify from '../utils/slugify.js'
import './productDetail.css'

const UUID_PATTERN = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i

function getArticleImages(article) {
  const images = article.image ? [article.image] : []
  if (Array.isArray(article.images)) {
    images.push(...article.images.map((image) => image?.image).filter(Boolean))
  }

  return [...new Set(images)]
}

function toMarketplaceProduct(article) {
  const images = getArticleImages(article)
  const hasDiscount = Number(article.discount_percentage) > 0

  return {
    id: article.id,
    titre: article.name ?? 'Article sans nom',
    categorie: article.category_name,
    prix: article.discounted_price ?? article.unit_price,
    ancienPrix: hasDiscount ? article.unit_price : null,
    image: images[0] ?? null,
    images,
    galerie: images,
    description: article.description,
    unite: article.unit_measure,
    reference: article.reference,
    seller: article.seller,
    stock: article.stock,
    available: article.can_be_purchased ?? article.is_available ?? false,
    isOwner: article.is_owner === true,
    isMarketplaceArticle: true,
  }
}

function ArticleLoadError({ onBack, message, onRetry }) {
  return (
    <main className="pd-page">
      <div className="pd-container">
        <p className="agro-empty-state" role="alert">
          {message}
        </p>
        {onRetry && (
          <button type="button" className="pd-back" onClick={onRetry}>
            Réessayer
          </button>
        )}{' '}
        <button type="button" className="pd-back" onClick={onBack}>
          <i className="bi bi-arrow-left" aria-hidden="true" /> Retour aux articles
        </button>
      </div>
    </main>
  )
}

export default function ProductDetail() {
  const { slug = '' } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const [tabState, setTabState] = useState({ locationKey: location.key, value: 'description' })
  const activeTab = tabState.locationKey === location.key ? tabState.value : 'description'
  const setActiveTab = (value) => setTabState({ locationKey: location.key, value })
  const incomingProduct = location.state?.product
  const stateId = UUID_PATTERN.test(String(incomingProduct?.id ?? ''))
    ? String(incomingProduct.id).toLowerCase()
    : null
  const articleId = stateId ?? (UUID_PATTERN.test(slug) ? slug.toLowerCase() : null)
  const { data: article, loading, error } = useGet(
    articleId ? `/marketplace/articles/${articleId}/` : '/marketplace/articles/',
    undefined,
    { enabled: Boolean(articleId) },
  )

  const product = useMemo(() => {
    if (articleId) {
      return String(article?.id ?? '').toLowerCase() === articleId
        ? toMarketplaceProduct(article)
        : null
    }

    const catalogueProduct = catalogueProduits.find((item) => slugify(item.titre) === slug)
    const suggestedProduct = relatedProducts.find((item) => slugify(item.titre) === slug)
    const selectedProduct = incomingProduct ?? catalogueProduct ?? suggestedProduct

    if (!selectedProduct) return referenceProduct
    return {
      ...referenceProduct,
      ...selectedProduct,
      galerie: selectedProduct.galerie ?? selectedProduct.images ?? [selectedProduct.image ?? referenceProduct.image],
    }
  }, [article, articleId, incomingProduct, slug])

  function openRelatedProduct(relatedProduct, relatedSlug) {
    navigate(`/produit/${relatedSlug}`, { state: { product: relatedProduct } })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const articleIsLoading = loading || (!article && !error) ||
    (article && String(article.id).toLowerCase() !== articleId)
  if (articleId && articleIsLoading) {
    return (
      <main className="pd-page">
        <div className="pd-container">
          <p className="agro-empty-state" role="status">Chargement de l’article…</p>
        </div>
      </main>
    )
  }

  if (articleId && (error || !product)) {
    const notFound = error?.response?.status === 404
    return (
      <ArticleLoadError
        onBack={() => navigate('/#produits')}
        message={notFound
          ? 'Cet article est introuvable ou n’est plus disponible.'
          : 'Impossible de charger l’article. Réessayez dans un instant.'}
        onRetry={!notFound && error ? () => window.location.reload() : null}
      />
    )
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
          <Link to="/#produits">Articles</Link><i className="bi bi-chevron-right" aria-hidden="true" />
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
        {!product.isMarketplaceArticle && (
          <ProductRecommendations products={relatedProducts} onOpen={openRelatedProduct} />
        )}
      </div>
    </main>
  )
}
