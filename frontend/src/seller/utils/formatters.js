const numberFormatter = new Intl.NumberFormat('fr-CD', {
  maximumFractionDigits: 0,
})

export function formatCurrency(amount) {
  return `${numberFormatter.format(Number(amount) || 0)} CDF`
}

export function formatNumber(value) {
  return numberFormatter.format(Number(value) || 0)
}

export function getStockStatus(product) {
  if (product.stock <= 0) return 'Rupture'
  if (product.stock <= product.minStock) return 'Stock faible'
  return 'Disponible'
}
