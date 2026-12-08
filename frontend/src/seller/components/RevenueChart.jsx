const chartWidth = 680
const chartHeight = 220
const chartPadding = { top: 18, right: 12, bottom: 20, left: 12 }

function makeChartPoints(series) {
  const values = series.map((item) => item.value)
  const minimum = Math.min(...values) * 0.78
  const maximum = Math.max(...values) * 1.12
  const drawableWidth = chartWidth - chartPadding.left - chartPadding.right
  const drawableHeight = chartHeight - chartPadding.top - chartPadding.bottom

  return series.map((item, index) => {
    const x = chartPadding.left + (drawableWidth * index) / Math.max(series.length - 1, 1)
    const y = chartPadding.top + drawableHeight * (1 - (item.value - minimum) / (maximum - minimum))
    return { ...item, x, y }
  })
}

export default function RevenueChart({ series }) {
  const points = makeChartPoints(series)
  const line = points.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`).join(' ')
  const area = `${line} L ${points.at(-1).x} ${chartHeight} L ${points[0].x} ${chartHeight} Z`

  return (
    <div className="seller-revenue-chart">
      <svg
        className="seller-revenue-svg"
        viewBox={`0 0 ${chartWidth} ${chartHeight}`}
        role="img"
        aria-label="Évolution du chiffre d’affaires pour la période sélectionnée"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="seller-revenue-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#37875b" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#37875b" stopOpacity="0.01" />
          </linearGradient>
        </defs>
        {[0, 1, 2, 3].map((lineIndex) => {
          const y = chartPadding.top + ((chartHeight - chartPadding.top - chartPadding.bottom) * lineIndex) / 3
          return <line key={lineIndex} x1="0" x2={chartWidth} y1={y} y2={y} className="seller-chart-gridline" />
        })}
        <path d={area} fill="url(#seller-revenue-fill)" />
        <path d={line} className="seller-chart-line" />
        {points.map((point) => (
          <circle key={point.label} cx={point.x} cy={point.y} r="4" className="seller-chart-point" />
        ))}
      </svg>
      <div className="seller-chart-labels" aria-hidden="true">
        {points.map((point) => <span key={point.label}>{point.label}</span>)}
      </div>
    </div>
  )
}
