import { useRef } from 'react'
import './HorizontalScroll.css'

export default function HorizontalScroll({
  children,
  label = 'Voir tout',
  ariaLabel = 'Contenu défilant',
  itemWidth = 230,
  onViewAll,
  viewAllHref,
}) {
  const scrollRef = useRef(null)
  const dragRef = useRef(null)
  const draggedClickRef = useRef(false)

  const startDrag = (event) => {
    if (event.button !== 0) return
    dragRef.current = {
      x: event.clientX,
      scroll: scrollRef.current.scrollLeft,
      active: false,
    }
  }

  const moveDrag = (event) => {
    const drag = dragRef.current
    if (!drag) return
    const distance = event.clientX - drag.x
    if (Math.abs(distance) > 5) drag.active = true
    if (drag.active) scrollRef.current.scrollLeft = drag.scroll - distance
  }

  const endDrag = () => {
    draggedClickRef.current = Boolean(dragRef.current?.active)
    dragRef.current = null
  }

  const scrollByPage = (direction) => {
    const scroll = scrollRef.current
    scroll?.scrollBy({ left: scroll.clientWidth * 0.8 * direction, behavior: 'smooth' })
  }

  return (
    <section className="horizontal-scroll">
      <header className="horizontal-scroll-header">
        <a
          className="horizontal-scroll-view-all"
          href={viewAllHref || '#'}
          onClick={(event) => {
            if (!viewAllHref) event.preventDefault()
            onViewAll?.(event)
          }}
        >
          {label}
        </a>
        <div className="horizontal-scroll-controls">
          <button
            className="horizontal-scroll-arrow"
            type="button"
            aria-label="Faire défiler vers la gauche"
            onClick={() => scrollByPage(-1)}
          >
            <span aria-hidden="true">‹</span>
          </button>
          <button
            className="horizontal-scroll-arrow"
            type="button"
            aria-label="Faire défiler vers la droite"
            onClick={() => scrollByPage(1)}
          >
            <span aria-hidden="true">›</span>
          </button>
        </div>
      </header>
      <div
        className="horizontal-scroll-viewport"
        aria-label={ariaLabel}
        ref={scrollRef}
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onClickCapture={(event) => {
          if (draggedClickRef.current) {
            event.preventDefault()
            event.stopPropagation()
            draggedClickRef.current = false
          }
        }}
      >
        <div className="horizontal-scroll-track" style={{ '--scroll-item-width': `${itemWidth}px` }}>
          {children}
        </div>
      </div>
    </section>
  )
}
