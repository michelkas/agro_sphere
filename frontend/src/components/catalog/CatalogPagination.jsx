function getVisiblePages(currentPage, pageCount) {
  const first = Math.max(1, Math.min(currentPage - 2, pageCount - 4))
  const last = Math.min(pageCount, first + 4)
  return Array.from({ length: last - first + 1 }, (_, index) => first + index)
}

export default function CatalogPagination({ currentPage = 1, pageCount = 1, onPageChange }) {
  if (pageCount <= 1) return null

  const pages = getVisiblePages(currentPage, pageCount)

  return (
    <nav className="catalog-pagination" aria-label="Pagination des articles">
      <button
        className="catalog-page-step"
        type="button"
        disabled={currentPage <= 1}
        onClick={() => onPageChange?.(currentPage - 1)}
      >
        <i className="bi bi-chevron-left" aria-hidden="true" />
        <span>Précédent</span>
      </button>
      <div className="catalog-page-numbers">
        {pages[0] > 1 && <span className="catalog-page-ellipsis" aria-hidden="true">…</span>}
        {pages.map((page) => (
          <button
            className={`catalog-page-number${page === currentPage ? ' is-active' : ''}`}
            key={page}
            type="button"
            aria-label={`Page ${page}`}
            aria-current={page === currentPage ? 'page' : undefined}
            onClick={() => onPageChange?.(page)}
          >
            {page}
          </button>
        ))}
        {pages[pages.length - 1] < pageCount && (
          <span className="catalog-page-ellipsis" aria-hidden="true">…</span>
        )}
      </div>
      <button
        className="catalog-page-step"
        type="button"
        disabled={currentPage >= pageCount}
        onClick={() => onPageChange?.(currentPage + 1)}
      >
        <span>Suivant</span>
        <i className="bi bi-chevron-right" aria-hidden="true" />
      </button>
    </nav>
  )
}
