export default function Panel({ title, description, action, children, className = '' }) {
  return (
    <section className={`seller-panel ${className}`.trim()}>
      {title || description || action ? (
        <div className="seller-panel-heading">
          <div>
            {title ? <h2>{title}</h2> : null}
            {description ? <p>{description}</p> : null}
          </div>
          {action ? <div className="seller-panel-action">{action}</div> : null}
        </div>
      ) : null}
      {children}
    </section>
  )
}
