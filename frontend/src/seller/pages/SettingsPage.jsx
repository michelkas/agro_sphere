import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import usePersistedState from '../utils/usePersistedState.js'
import { useSellerProfile } from '../context/SellerContext.jsx'
import PageHeader from '../components/PageHeader.jsx'
import Panel from '../components/Panel.jsx'
import Toast from '../components/Toast.jsx'

const initialNotifications = {
  newOrders: true,
  stockAlerts: true,
  customerReviews: false,
  weeklyReport: true,
}

function Toggle({ checked, label, onChange }) {
  return (
    <button
      type="button"
      className={`seller-toggle ${checked ? 'is-on' : ''}`}
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
    >
      <span />
    </button>
  )
}

export default function SettingsPage() {
  const { profile, setProfile } = useSellerProfile()
  const [notifications, setNotifications] = usePersistedState('agrosphere.seller.notifications', initialNotifications)
  const [form, setForm] = useState(profile)
  const [toastMessage, setToastMessage] = useState('')

  useEffect(() => {
    if (!toastMessage) return undefined
    const timeout = window.setTimeout(() => setToastMessage(''), 3200)
    return () => window.clearTimeout(timeout)
  }, [toastMessage])

  function updateField(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  function saveProfile(event) {
    event.preventDefault()
    setProfile(form)
    setToastMessage('Les informations de la boutique ont été enregistrées.')
  }

  function toggleNotification(key, value) {
    setNotifications((current) => ({ ...current, [key]: value }))
    setToastMessage('Vos préférences de notification ont été mises à jour.')
  }

  return (
    <div className="seller-page seller-settings-page">
      <PageHeader
        eyebrow="Votre espace"
        title="Paramètres"
        description="Gérez les informations de votre boutique et vos préférences."
      />

      <div className="seller-settings-layout">
        <div className="seller-settings-main">
          <Panel title="Informations de la boutique" description="Ces informations sont affichées aux clients sur votre boutique.">
            <form className="seller-form seller-settings-form" onSubmit={saveProfile}>
              <label className="seller-field">
                <span>Nom de la boutique</span>
                <input name="store" value={form.store} onChange={updateField} required />
              </label>
              <label className="seller-field">
                <span>Nom du responsable</span>
                <input name="owner" value={form.owner} onChange={updateField} required />
              </label>
              <label className="seller-field">
                <span>Adresse e-mail</span>
                <input name="email" type="email" value={form.email} onChange={updateField} required />
              </label>
              <label className="seller-field">
                <span>Téléphone</span>
                <input name="phone" type="tel" value={form.phone} onChange={updateField} required />
              </label>
              <label className="seller-field">
                <span>Ville et province</span>
                <input name="location" value={form.location} onChange={updateField} required />
              </label>
              <label className="seller-field">
                <span>Adresse de collecte</span>
                <input name="address" value={form.address} onChange={updateField} required />
              </label>
              <div className="seller-settings-form-footer">
                <span><i className="bi bi-shield-check" aria-hidden="true" /> Compte vendeur vérifié</span>
                <button type="submit" className="seller-button seller-button-primary">
                  <i className="bi bi-check2" aria-hidden="true" /> Enregistrer les modifications
                </button>
              </div>
            </form>
          </Panel>

          <Panel title="Notifications" description="Choisissez les informations que vous souhaitez recevoir.">
            <div className="seller-notification-settings">
              {[
                { key: 'newOrders', title: 'Nouvelles commandes', description: 'Recevoir une alerte à chaque commande.' },
                { key: 'stockAlerts', title: 'Alertes de stock', description: 'Être averti lorsqu’un produit atteint son seuil.' },
                { key: 'customerReviews', title: 'Avis des clients', description: 'Recevoir un message lorsqu’un client laisse un avis.' },
                { key: 'weeklyReport', title: 'Rapport hebdomadaire', description: 'Recevoir le résumé de vos ventes chaque semaine.' },
              ].map((notification) => (
                <div className="seller-notification-setting" key={notification.key}>
                  <span><strong>{notification.title}</strong><small>{notification.description}</small></span>
                  <Toggle
                    label={notification.title}
                    checked={notifications[notification.key]}
                    onChange={(value) => toggleNotification(notification.key, value)}
                  />
                </div>
              ))}
            </div>
          </Panel>
        </div>

        <aside className="seller-settings-aside">
          <Panel className="seller-verification-card">
            <span className="seller-verification-icon"><i className="bi bi-patch-check-fill" aria-hidden="true" /></span>
            <p className="seller-eyebrow">Votre compte</p>
            <h2>Rôle vendeur actif</h2>
            <p>Votre accès à cet espace a été autorisé par l’équipe AgroSphere après examen de votre demande.</p>
            <Link className="seller-verification-date" to="/compte?section=roles"><i className="bi bi-person-gear" aria-hidden="true" /> Gérer mes autres rôles</Link>
          </Panel>
          <Panel title="Sécurité du compte" description="Gardez vos accès confidentiels.">
            <div className="seller-security-row"><span className="seller-security-icon"><i className="bi bi-key" aria-hidden="true" /></span><span><strong>Mot de passe</strong><small>Dernière mise à jour · il y a 3 mois</small></span></div>
            <button type="button" className="seller-button seller-button-secondary seller-security-button" onClick={() => setToastMessage('La gestion du mot de passe sera disponible avec votre compte connecté.')}>Modifier le mot de passe</button>
          </Panel>
        </aside>
      </div>
      <Toast message={toastMessage} onClose={() => setToastMessage('')} />
    </div>
  )
}
