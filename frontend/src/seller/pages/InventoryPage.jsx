import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { initialProducts } from '../data/demoData.js'
import { formatNumber, getStockStatus } from '../utils/formatters.js'
import usePersistedState from '../utils/usePersistedState.js'
import InventoryTable from '../components/InventoryTable.jsx'
import PageHeader from '../components/PageHeader.jsx'
import Panel from '../components/Panel.jsx'
import ProductFormModal from '../components/ProductFormModal.jsx'
import Toast from '../components/Toast.jsx'

export default function InventoryPage() {
  const [products, setProducts] = usePersistedState('agrosphere.seller.inventory', initialProducts)
  const [searchParams, setSearchParams] = useSearchParams()
  const search = searchParams.get('search') ?? ''
  const [statusFilter, setStatusFilter] = useState('Tous les produits')
  const [categoryFilter, setCategoryFilter] = useState('Toutes les catégories')
  const [formOpen, setFormOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState(null)
  const [toastMessage, setToastMessage] = useState('')

  const filteredProducts = useMemo(() => products.filter((product) => {
    const matchesSearch = `${product.name} ${product.reference}`.toLocaleLowerCase('fr').includes(search.toLocaleLowerCase('fr'))
    const matchesStatus = statusFilter === 'Tous les produits' || getStockStatus(product) === statusFilter
    const matchesCategory = categoryFilter === 'Toutes les catégories' || product.category === categoryFilter
    return matchesSearch && matchesStatus && matchesCategory
  }), [products, search, statusFilter, categoryFilter])

  const lowStockCount = products.filter((product) => getStockStatus(product) === 'Stock faible').length
  const outOfStockCount = products.filter((product) => getStockStatus(product) === 'Rupture').length
  const categories = [...new Set(products.map((product) => product.category))]

  useEffect(() => {
    if (!toastMessage) return undefined
    const timeout = window.setTimeout(() => setToastMessage(''), 3200)
    return () => window.clearTimeout(timeout)
  }, [toastMessage])

  function updateSearch(value) {
    if (value) setSearchParams({ search: value }, { replace: true })
    else setSearchParams({}, { replace: true })
  }

  function saveProduct(form) {
    if (editingProduct) {
      setProducts((current) => current.map((product) => (
        product.id === editingProduct.id
          ? { ...product, ...form, updatedAt: 'À l’instant' }
          : product
      )))
      setToastMessage('Le produit a été mis à jour.')
    } else {
      const nextProduct = {
        ...form,
        id: `product-${Date.now()}`,
        reference: `AGR-${String(Date.now()).slice(-4)}`,
        image: initialProducts[0].image,
        updatedAt: 'À l’instant',
      }
      setProducts((current) => [nextProduct, ...current])
      setToastMessage('Le produit a été ajouté à votre inventaire.')
    }
    setFormOpen(false)
    setEditingProduct(null)
  }

  function deleteProduct(product) {
    if (!window.confirm(`Retirer « ${product.name} » de votre inventaire ?`)) return
    setProducts((current) => current.filter((item) => item.id !== product.id))
    setToastMessage('Le produit a été retiré de votre inventaire.')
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
            onClick={() => { setEditingProduct(null); setFormOpen(true) }}
          >
            <i className="bi bi-plus-lg" aria-hidden="true" /> Ajouter un produit
          </button>
        )}
      />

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
                {categories.map((category) => <option key={category}>{category}</option>)}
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
        <div className="seller-table-caption"><span>{filteredProducts.length} produit{filteredProducts.length > 1 ? 's' : ''}</span><span>Mis à jour à l’instant</span></div>
        <InventoryTable
          products={filteredProducts}
          onEdit={(product) => { setEditingProduct(product); setFormOpen(true) }}
          onDelete={deleteProduct}
        />
      </Panel>

      {formOpen ? (
        <ProductFormModal
          key={editingProduct?.id ?? 'new-product'}
          product={editingProduct}
          onClose={() => { setFormOpen(false); setEditingProduct(null) }}
          onSave={saveProduct}
        />
      ) : null}
      <Toast message={toastMessage} onClose={() => setToastMessage('')} />
    </div>
  )
}
