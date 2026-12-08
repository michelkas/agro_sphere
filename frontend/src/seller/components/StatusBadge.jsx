const statusClasses = {
  Disponible: 'success',
  'Stock faible': 'warning',
  Rupture: 'danger',
  'À confirmer': 'warning',
  'En préparation': 'info',
  Expédiée: 'violet',
  Livrée: 'success',
  Annulée: 'neutral',
  Payé: 'success',
  Remboursé: 'neutral',
}

export default function StatusBadge({ status }) {
  return <span className={`seller-status seller-status-${statusClasses[status] ?? 'neutral'}`}>{status}</span>
}
