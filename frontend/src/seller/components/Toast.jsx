export default function Toast({ message, onClose }) {
  if (!message) return null

  return (
    <div className="seller-toast" role="status">
      <span className="seller-toast-icon"><i className="bi bi-check2-circle" aria-hidden="true" /></span>
      <span>{message}</span>
      <button type="button" onClick={onClose} aria-label="Fermer le message">
        <i className="bi bi-x-lg" aria-hidden="true" />
      </button>
    </div>
  )
}
