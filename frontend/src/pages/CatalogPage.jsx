import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import CatalogFilters from '../components/catalog/CatalogFilters.jsx'
import CatalogPagination from '../components/catalog/CatalogPagination.jsx'
import CatalogProductGrid from '../components/catalog/CatalogProductGrid.jsx'
import CatalogToolbar from '../components/catalog/CatalogToolbar.jsx'
import SearchBar from '../components/catalog/SearchBar.jsx'
import { useGet } from '../services/httpService.jsx'
import './catalogPage.css'

const PAGE_SIZE = 20

function asList(response) {
  if (Array.isArray(response)) return response
  return Array.isArray(response?.results) ? response.results : []
}

function toApiParams(searchParams) {
  const params = {
    search: searchParams.get('q')?.trim() || undefined,
    category: searchParams.get('category') || undefined,
    min_price: searchParams.get('min_price') || undefined,
    max_price: searchParams.get('max_price') || undefined,
    on_sale: searchParams.get('on_sale') || undefined,
    new: searchParams.get('new') || undefined,
    ordering: searchParams.get('ordering') || 'recent',
    page: searchParams.get('page') || '1',
  }

  return params
}

function updateParams(searchParams, setSearchParams, changes, { replace = true, resetPage = true } = {}) {
  const next = new URLSearchParams(searchParams)
  Object.entries(changes).forEach(([key, value]) => {
    if (value == null || value === '' || value === false) next.delete(key)
    else next.set(key, String(value))
  })
  if (resetPage && !Object.hasOwn(changes, 'page')) next.delete('page')
  setSearchParams(next, { replace })
}

function CatalogLoading() {
  return (
    <div className="catalog-grid catalog-grid--loading" aria-label="Chargement des articles">
      {Array.from({ length: 8 }, (_, index) => (
        <div className="catalog-skeleton" key={index} aria-hidden="true">
          <span />
          <i />
          <i />
          <i />
        </div>
      ))}
    </div>
  )
}

export default function CatalogPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const searchQuery = searchParams.get('q') ?? ''
  const [searchInput, setSearchInput] = useState(searchQuery)

  useEffect(() => {
    setSearchInput(searchQuery)
  }, [searchQuery])

  useEffect(() => {
    const normalizedInput = searchInput.trim()
    if (normalizedInput === searchQuery) return undefined

    const timer = window.setTimeout(() => {
      updateParams(searchParams, setSearchParams, { q: normalizedInput })
    }, 320)

    return () => window.clearTimeout(timer)
  }, [searchInput, searchQuery, searchParams, setSearchParams])

  const requestConfig = useMemo(() => ({ params: toApiParams(searchParams) }), [searchParams])
  const { data: articleResponse, loading, error } = useGet('/marketplace/articles/', requestConfig)
  const { data: categoryResponse } = useGet('/marketplace/categories/')
  const articles = asList(articleResponse)
  const categories = asList(categoryResponse)
  const resultCount = Number(articleResponse?.count ?? articles.length)
  const currentPage = Math.max(1, Number(searchParams.get('page')) || 1)
  const pageCount = Math.max(1, Math.ceil(resultCount / PAGE_SIZE))
  const category = searchParams.get('category') ?? ''
  const minPrice = searchParams.get('min_price') ?? ''
  const maxPrice = searchParams.get('max_price') ?? ''
  const onSale = searchParams.get('on_sale') === 'true'
  const newOnly = searchParams.get('new') === 'true'
  const ordering = searchParams.get('ordering') || 'recent'

  function applyFilters(values) {
    updateParams(searchParams, setSearchParams, {
      category: values.category,
      min_price: values.minPrice,
      max_price: values.maxPrice,
      on_sale: values.onSale ? 'true' : '',
      new: values.newOnly ? 'true' : '',
    })
  }

  function clearFilters() {
    updateParams(searchParams, setSearchParams, {
      category: '',
      min_price: '',
      max_price: '',
      on_sale: '',
      new: '',
    })
  }

  function clearSearchAndFilters() {
    setSearchInput('')
    updateParams(searchParams, setSearchParams, {
      q: '',
      category: '',
      min_price: '',
      max_price: '',
      on_sale: '',
      new: '',
    })
  }

  function openArticle(article, product) {
    navigate(`/produit/${article.id}`, { state: { product } })
  }

  return (
    <main className="catalog-page">
      <section className="catalog-intro">
        <div className="catalog-container">
          <nav className="catalog-breadcrumb" aria-label="Fil d’Ariane">
            <Link to="/">Accueil</Link>
            <i className="bi bi-chevron-right" aria-hidden="true" />
            <span aria-current="page">{newOnly ? 'Nouveautés' : 'Tous les articles'}</span>
          </nav>
          <div className="catalog-intro-content">
            <div>
              <span className="catalog-overline">Le marché local, simplement</span>
              <h1>{newOnly ? 'Nouveautés du marché' : 'Tous les articles'}</h1>
              <p>{newOnly
                ? 'Retrouvez les articles publiés au cours des 7 derniers jours.'
                : 'Parcourez les produits frais proposés par les producteurs près de chez vous.'}</p>
            </div>
            <div className="catalog-intro-mark" aria-hidden="true">
              <i className="bi bi-basket2-heart" />
            </div>
          </div>
          <SearchBar
            className="catalog-search"
            value={searchInput}
            onChange={setSearchInput}
            onSubmit={(value) => {
              setSearchInput(value)
              updateParams(searchParams, setSearchParams, { q: value }, { replace: false })
            }}
            placeholder="Que recherchez-vous aujourd’hui ?"
            label="Rechercher dans tous les articles"
          />
        </div>
      </section>

      <div className="catalog-container catalog-layout">
        <CatalogFilters
          categories={categories}
          values={{ category, minPrice, maxPrice, onSale, newOnly }}
          onApply={applyFilters}
          onReset={clearFilters}
        />

        <section className="catalog-results" aria-label="Résultats du catalogue">
          <CatalogToolbar
            count={resultCount}
            ordering={ordering}
            onOrderingChange={(value) => updateParams(searchParams, setSearchParams, { ordering: value })}
          />

          {loading ? (
            <CatalogLoading />
          ) : error ? (
            <div className="catalog-message catalog-message--error" role="alert">
              <span className="catalog-message-icon"><i className="bi bi-cloud-slash" aria-hidden="true" /></span>
              <h2>Le catalogue est momentanément indisponible</h2>
              <p>Vérifiez votre connexion puis rechargez la page pour retrouver les articles.</p>
              <button type="button" onClick={() => window.location.reload()}>Recharger la page</button>
            </div>
          ) : articles.length ? (
            <>
              <CatalogProductGrid articles={articles} onOpenArticle={openArticle} />
              <CatalogPagination
                currentPage={currentPage}
                pageCount={pageCount}
                onPageChange={(page) => updateParams(searchParams, setSearchParams, { page }, { resetPage: false })}
              />
            </>
          ) : (
            <div className="catalog-message" role="status">
              <span className="catalog-message-icon"><i className="bi bi-search" aria-hidden="true" /></span>
              <h2>Aucun article ne correspond à votre recherche</h2>
              <p>Essayez un autre terme ou retirez la recherche et les filtres pour parcourir tout le marché.</p>
              <button type="button" onClick={clearSearchAndFilters}>Effacer la recherche et les filtres</button>
            </div>
          )}
        </section>
      </div>
    </main>
  )
}
