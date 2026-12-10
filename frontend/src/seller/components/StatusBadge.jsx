const statusClasses = {
  Disponible: 'success',
  'Stock faible': 'warning',
  Rupture: 'danger',
  'À confirmer': 'warning',
  'En attente': 'warning',
  'En préparation': 'info',
  Confirmée: 'info',
  Expédiée: 'violet',
  Livrée: 'success',
  Annulée: 'neutral',
  Échoué: 'danger',
  Brouillon: 'neutral',
  'En examen': 'warning',
  Publié: 'success',
  Refusé: 'danger',
  Suspendu: 'warning',
  Payé: 'success',
  Remboursé: 'neutral',
}

export default function StatusBadge({ status }) {
  return <span className={`seller-status seller-status-${statusClasses[status] ?? 'neutral'}`}>{status}</span>
}
