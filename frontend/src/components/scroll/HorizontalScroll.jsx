import { useId, useRef } from 'react'
import { Link } from 'react-router-dom'
import './HorizontalScroll.css'

export default function HorizontalScroll({
  children,
  title,
  label = 'Voir tout',
  ariaLabel = 'Contenu défilant',
  itemWidth = 230,
  onViewAll,
  viewAllHref,
}) {
  const headingId = useId()
  const scrollRef = useRef(null)
  const dragRef = useRef(null)
  const draggedClickRef = useRef(false)
  const ViewAllLink = viewAllHref?.startsWith('/') ? Link : 'a'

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
    <section
      className={`horizontal-scroll${title ? ' horizontal-scroll--titled' : ''}`}
      aria-labelledby={title ? headingId : undefined}
      aria-label={title ? undefined : ariaLabel}
    >
      <header className="horizontal-scroll-header">
        {title ? <h2 className="horizontal-scroll-heading" id={headingId}>{title}</h2> : null}
        <ViewAllLink
          className="horizontal-scroll-view-all"
          {...(viewAllHref?.startsWith('/') ? { to: viewAllHref } : { href: viewAllHref || '#' })}
          onClick={(event) => {
            if (!viewAllHref) event.preventDefault()
            onViewAll?.(event)
          }}
        >
          {label}
        </ViewAllLink>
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
        role="region"
        aria-label={ariaLabel}
        tabIndex={0}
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
