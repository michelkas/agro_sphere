export default function MetricCard({
  label,
  value,
  change,
  comparison = 'vs. période précédente',
  icon,
  tone = 'green',
  trend = 'up',
}) {
  const changeTone = trend === 'down' ? 'is-negative' : trend === 'neutral' ? 'is-neutral' : 'is-positive'
  const trendIcon = trend === 'down' ? 'bi-arrow-down-right' : trend === 'neutral' ? 'bi-dash-lg' : 'bi-arrow-up-right'

  return (
    <article className="seller-metric-card">
      <div className="seller-metric-topline">
        <span className={`seller-metric-icon tone-${tone}`} aria-hidden="true">
          <i className={`bi ${icon}`} />
        </span>
        <span className={`seller-metric-change ${changeTone}`}>
          <i className={`bi ${trendIcon}`} aria-hidden="true" />
          {change}
        </span>
      </div>
      <p className="seller-metric-label">{label}</p>
      <strong className="seller-metric-value">{value}</strong>
      <p className="seller-metric-comparison">{comparison}</p>
    </article>
  )
}
