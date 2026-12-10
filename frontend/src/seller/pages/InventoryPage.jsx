import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import apiAuth from '../../services/apiAuth.jsx'
import { getApiErrorMessage } from '../../services/auth.js'
import { formatNumber, getStockStatus } from '../utils/formatters.js'
import InventoryTable from '../components/InventoryTable.jsx'
import PageHeader from '../components/PageHeader.jsx'
import Panel from '../components/Panel.jsx'
import ProductFormModal from '../components/ProductFormModal.jsx'
import Toast from '../components/Toast.jsx'

const apiOrigin = (import.meta.env.VITE_API_URL ?? '').trim().replace(/\/+$/, '').replace(/\/api$/, '')
const articleStates = { DRAFT: 'Brouillon', PENDING: 'En examen', PUBLISHED: 'Publié', REJECTED: 'Refusé', SUSPENDED: 'Suspendu' }

function normalizeProduct(article) {
  const image = article.image
  return {
    id: article.id,
    reference: article.reference,
    name: article.name,
    category: article.category ? String(article.category) : '',
    categoryName: article.category_name,
    price: Number(article.unit_price),
    stock: Number(article.stock?.quantity ?? 0),
    minStock: Number(article.stock?.min_quantity ?? 0),
    unit: article.unit_measure || 'unité',
    description: article.description || '',
    image: image && image.startsWith('/') && apiOrigin ? `${apiOrigin}${image}` : image,
    articleStatus: article.status,
    articleStatusLabel: articleStates[article.status] ?? article.status,
    updatedAt: article.updated_at ? new Intl.DateTimeFormat('fr-CD', { dateStyle: 'medium' }).format(new Date(article.updated_at)) : '—',
  }
}

export default function InventoryPage() {
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [searchParams, setSearchParams] = useSearchParams()
  const search = searchParams.get('search') ?? ''
  const [statusFilter, setStatusFilter] = useState('Tous les produits')
  const [categoryFilter, setCategoryFilter] = useState('Toutes les catégories')
  const [formOpen, setFormOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState(null)
  const [toastMessage, setToastMessage] = useState('')
  const [pageError, setPageError] = useState('')
  const [formError, setFormError] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  const loadInventory = useCallback(async () => {
    const [productsResponse, categoriesResponse] = await Promise.all([
      apiAuth.get('/marketplace/articles/mine/'),
      apiAuth.get('/marketplace/categories/'),
    ])
    const productItems = Array.isArray(productsResponse.data) ? productsResponse.data : productsResponse.data.results ?? []
    const categoryItems = Array.isArray(categoriesResponse.data) ? categoriesResponse.data : categoriesResponse.data.results ?? []
    setProducts(productItems.map(normalizeProduct))
    setCategories(categoryItems)
  }, [])

  useEffect(() => {
    let active = true
    async function load() {
      setIsLoading(true)
      setPageError('')
      try {
        await loadInventory()
      } catch (error) {
        if (active) setPageError(getApiErrorMessage(error))
      } finally {
        if (active) setIsLoading(false)
      }
    }
    load()
    return () => { active = false }
  }, [loadInventory])

  const filteredProducts = useMemo(() => products.filter((product) => {
    const matchesSearch = `${product.name} ${product.reference}`.toLocaleLowerCase('fr').includes(search.toLocaleLowerCase('fr'))
    const matchesStatus = statusFilter === 'Tous les produits' || getStockStatus(product) === statusFilter
    const matchesCategory = categoryFilter === 'Toutes les catégories' || product.categoryName === categoryFilter
    return matchesSearch && matchesStatus && matchesCategory
  }), [products, search, statusFilter, categoryFilter])

  const lowStockCount = products.filter((product) => getStockStatus(product) === 'Stock faible').length
  const outOfStockCount = products.filter((product) => getStockStatus(product) === 'Rupture').length
  const categoryNames = [...new Set(products.map((product) => product.categoryName).filter(Boolean))]

  useEffect(() => {
    if (!toastMessage) return undefined
    const timeout = window.setTimeout(() => setToastMessage(''), 3200)
    return () => window.clearTimeout(timeout)
  }, [toastMessage])

  function updateSearch(value) {
    if (value) setSearchParams({ search: value }, { replace: true })
    else setSearchParams({}, { replace: true })
  }

  async function saveProduct(form) {
    setIsSaving(true)
    setFormError('')
    const payload = {
      name: form.name.trim(),
      category: form.category || null,
      unit_price: form.price,
      unit_measure: form.unit,
      description: form.description.trim(),
      stock: { quantity: form.stock, min_quantity: form.minStock },
    }
    try {
      if (editingProduct) {
        await apiAuth.patch(`/marketplace/articles/${editingProduct.id}/`, payload)
      } else {
        await apiAuth.post('/marketplace/articles/mine/', payload)
      }
      await loadInventory()
      setFormOpen(false)
      setEditingProduct(null)
      setToastMessage(editingProduct ? 'Le produit a été mis à jour.' : 'Le produit a été ajouté à votre inventaire.')
    } catch (error) {
      setFormError(getApiErrorMessage(error))
    } finally {
      setIsSaving(false)
    }
  }

  async function deleteProduct(product) {
    if (!window.confirm(`Retirer « ${product.name} » de votre inventaire ?`)) return
    setPageError('')
    try {
      await apiAuth.delete(`/marketplace/articles/${product.id}/`)
      await loadInventory()
      setToastMessage('Le produit a été retiré de votre inventaire.')
    } catch (error) {
      setPageError(getApiErrorMessage(error))
    }
  }

  async function submitProduct(product) {
    setPageError('')
    try {
      await apiAuth.post(`/marketplace/articles/${product.id}/submit/`)
      await loadInventory()
      setToastMessage('Le produit a été envoyé à l’équipe pour examen.')
    } catch (error) {
      setPageError(getApiErrorMessage(error))
    }
  }

  return (
    <div className="seller-page seller-inventory-page">
      <PageHeader
        eyebrow="Catalogue vendeur"
        title="Inventaire"
        description="Suivez vos produits, ajustez les quantités et gardez votre catalogue à jour."
        action={(
          <button
            type="button"
            className="seller-button seller-button-primary"
            onClick={() => { setEditingProduct(null); setFormError(''); setFormOpen(true) }}
          >
            <i className="bi bi-plus-lg" aria-hidden="true" /> Ajouter un produit
          </button>
        )}
      />

      {pageError ? <p className="seller-page-error" role="alert">{pageError}</p> : null}

      <div className="seller-inventory-summary" aria-label="Résumé de l’inventaire">
        <div><span className="seller-summary-icon tone-green"><i className="bi bi-box-seam" aria-hidden="true" /></span><span><strong>{formatNumber(products.length)}</strong><small>Produits au catalogue</small></span></div>
        <div><span className="seller-summary-icon tone-amber"><i className="bi bi-exclamation-triangle" aria-hidden="true" /></span><span><strong>{formatNumber(lowStockCount)}</strong><small>Stocks faibles</small></span></div>
        <div><span className="seller-summary-icon tone-red"><i className="bi bi-x-circle" aria-hidden="true" /></span><span><strong>{formatNumber(outOfStockCount)}</strong><small>En rupture</small></span></div>
      </div>

      <Panel className="seller-inventory-panel">
        <div className="seller-inventory-toolbar">
          <div className="seller-inventory-search">
            <i className="bi bi-search" aria-hidden="true" />
            <input
              type="search"
              aria-label="Rechercher dans l’inventaire"
              placeholder="Rechercher par produit ou référence…"
              value={search}
              onChange={(event) => updateSearch(event.target.value)}
            />
          </div>
          <div className="seller-filter-group">
            <label>
              <span className="visually-hidden">Filtrer par catégorie</span>
              <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
                <option>Toutes les catégories</option>
                {categoryNames.map((category) => <option key={category}>{category}</option>)}
              </select>
            </label>
            <label>
              <span className="visually-hidden">Filtrer par statut</span>
              <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                {['Tous les produits', 'Disponible', 'Stock faible', 'Rupture'].map((status) => <option key={status}>{status}</option>)}
              </select>
            </label>
          </div>
        </div>
        <div className="seller-table-caption"><span>{isLoading ? 'Chargement…' : `${filteredProducts.length} produit${filteredProducts.length > 1 ? 's' : ''}`}</span><span>Catalogue de votre compte</span></div>
        {isLoading ? <div className="seller-inventory-loading" role="status">Chargement de votre inventaire…</div> : (
          <InventoryTable
            products={filteredProducts}
            onEdit={(product) => { setEditingProduct(product); setFormError(''); setFormOpen(true) }}
            onDelete={deleteProduct}
            onSubmit={submitProduct}
          />
        )}
      </Panel>

      {formOpen ? (
        <ProductFormModal
          key={editingProduct?.id ?? 'new-product'}
          product={editingProduct}
          categories={categories}
          error={formError}
          isSaving={isSaving}
          onClose={() => { setFormOpen(false); setEditingProduct(null); setFormError('') }}
          onSave={saveProduct}
        />
      ) : null}
      <Toast message={toastMessage} onClose={() => setToastMessage('')} />
    </div>
  )
}
