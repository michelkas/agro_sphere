export default function PageHeader({ eyebrow, title, description, action }) {
  return (
    <div className="seller-page-heading">
      <div>
        {eyebrow ? <p className="seller-eyebrow">{eyebrow}</p> : null}
        <h1>{title}</h1>
        {description ? <p className="seller-page-description">{description}</p> : null}
      </div>
      {action ? <div className="seller-page-action">{action}</div> : null}
    </div>
  )
}
