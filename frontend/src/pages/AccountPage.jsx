import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import apiAuth from '../services/apiAuth.jsx'
import { getApiErrorMessage, signOut, switchActiveRole } from '../services/auth.js'
import useAuth from '../context/useAuth.js'
import './account.css'

const money = new Intl.NumberFormat('fr-CD', { maximumFractionDigits: 0 })
const dates = new Intl.DateTimeFormat('fr-CD', { dateStyle: 'medium' })
const dateTimes = new Intl.DateTimeFormat('fr-CD', { dateStyle: 'medium', timeStyle: 'short' })
const roleNames = { buyer: 'Acheteur', seller: 'Vendeur', famer: 'Agriculteur' }
const orderStates = {
  PENDING: 'En attente',
  CONFIRMED: 'Confirmée',
  PROCESSING: 'En préparation',
  SHIPPED: 'Expédiée',
  DELIVERED: 'Livrée',
  CANCELLED: 'Annulée',
  REFUNDED: 'Remboursée',
}

function readableRole(role) {
  return roleNames[role?.name] ?? role?.name ?? 'Compte'
}

function requestState(status) {
  return { PENDING: 'En cours d’examen', APPROVED: 'Approuvée', REJECTED: 'Refusée' }[status] ?? status
}

function formatDate(value) {
  return value ? dates.format(new Date(value)) : '—'
}

function orderStatusClass(status) {
  return `account-status account-status--${String(status).toLowerCase()}`
}

export default function AccountPage() {
  const { user, refreshUser } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const showRoleSection = searchParams.get('section') === 'roles'
  const [orders, setOrders] = useState([])
  const [roles, setRoles] = useState([])
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [pageError, setPageError] = useState('')
  const [requestError, setRequestError] = useState('')
  const [notice, setNotice] = useState('')
  const [selectedRole, setSelectedRole] = useState('')
  const [reason, setReason] = useState('')
  const [submittingRequest, setSubmittingRequest] = useState(false)
  const [switchingRole, setSwitchingRole] = useState('')

  const loadRoleData = useCallback(async () => {
    const [rolesResponse, requestResponse] = await Promise.all([
      apiAuth.get('/accounts/roles/'),
      apiAuth.get('/accounts/role-requests/'),
    ])
    setRoles(Array.isArray(rolesResponse.data) ? rolesResponse.data : rolesResponse.data.results ?? [])
    setRequests(Array.isArray(requestResponse.data) ? requestResponse.data : requestResponse.data.results ?? [])
  }, [])

  useEffect(() => {
    let active = true
    async function loadPage() {
      setLoading(true)
      setPageError('')
      try {
        const [ordersResponse, rolesResponse, requestsResponse] = await Promise.all([
          apiAuth.get('/orders/'),
          apiAuth.get('/accounts/roles/'),
          apiAuth.get('/accounts/role-requests/'),
          refreshUser(),
        ])
        if (!active) return
        setOrders(Array.isArray(ordersResponse.data) ? ordersResponse.data : ordersResponse.data.results ?? [])
        setRoles(Array.isArray(rolesResponse.data) ? rolesResponse.data : rolesResponse.data.results ?? [])
        setRequests(Array.isArray(requestsResponse.data) ? requestsResponse.data : requestsResponse.data.results ?? [])
      } catch (error) {
        if (active) setPageError(getApiErrorMessage(error))
      } finally {
        if (active) setLoading(false)
      }
    }
    loadPage()
    return () => { active = false }
  }, [refreshUser])

  useEffect(() => {
    if (!showRoleSection) return
    const timeout = window.setTimeout(() => document.getElementById('roles')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80)
    return () => window.clearTimeout(timeout)
  }, [showRoleSection])

  const assignedRoles = user.roles ?? []
  const currentRoleId = user.profile?.role?.id
  const assignedRoleIds = new Set(assignedRoles.map((role) => String(role.id)))
  const pendingRequest = requests.find((item) => item.status === 'PENDING')
  const requestableRoles = roles.filter((role) => !assignedRoleIds.has(String(role.id)))
  const pendingOrders = orders.filter((order) => ['PENDING', 'CONFIRMED', 'PROCESSING'].includes(order.status)).length
  const spending = useMemo(() => orders.reduce((sum, order) => sum + Number(order.total_amount || 0), 0), [orders])
  const fullName = [user.first_name, user.last_name].filter(Boolean).join(' ') || user.username
  const initials = fullName.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()

  async function submitRoleRequest(event) {
    event.preventDefault()
    if (!selectedRole) return
    setSubmittingRequest(true)
    setRequestError('')
    setNotice('')
    try {
      const { data: createdRequest } = await apiAuth.post('/accounts/role-requests/', { role_id: selectedRole, reason })
      setRequests((current) => [createdRequest, ...current])
      setReason('')
      setSelectedRole('')
      setNotice('Votre demande a été transmise. Elle sera examinée sous 24 heures.')
      try {
        await loadRoleData()
      } catch (error) {
        setPageError(getApiErrorMessage(error))
      }
    } catch (error) {
      setRequestError(getApiErrorMessage(error))
    } finally {
      setSubmittingRequest(false)
    }
  }

  async function changeRole(role) {
    setSwitchingRole(String(role.id))
    setPageError('')
    try {
      await switchActiveRole(role.id)
      await refreshUser()
      navigate(role.name === 'seller' ? '/seller' : '/compte', { replace: true })
    } catch (error) {
      setPageError(getApiErrorMessage(error))
    } finally {
      setSwitchingRole('')
    }
  }

  return (
    <main className="account-page">
      <div className="account-container">
        <div className="account-breadcrumb"><Link to="/">Accueil</Link><i className="bi bi-chevron-right" aria-hidden="true" /><span>Mon espace</span></div>
        <header className="account-welcome">
          <div className="account-welcome-copy">
            <span className="account-kicker">ESPACE PERSONNEL · {readableRole(user.profile?.role).toUpperCase()}</span>
            <h1>Bonjour, {user.first_name || fullName.split(' ')[0]}</h1>
            <p>Retrouvez vos commandes et gérez les accès liés à votre compte AgroSphere.</p>
          </div>
          <div className="account-user-card">
            <span className="account-avatar">{initials}</span>
            <span><strong>{fullName}</strong><small>{user.email}</small></span>
            <button type="button" onClick={() => { signOut(); navigate('/', { replace: true }) }} aria-label="Se déconnecter" title="Se déconnecter">
              <i className="bi bi-box-arrow-right" aria-hidden="true" />
            </button>
          </div>
        </header>

        {pageError ? <p className="account-alert" role="alert">{pageError}</p> : null}

        <section className="account-metrics" aria-label="Résumé de vos commandes">
          <article><span className="account-metric-icon account-tone-green"><i className="bi bi-bag-check" aria-hidden="true" /></span><span><strong>{loading ? '—' : orders.length}</strong><small>Commandes passées</small></span></article>
          <article><span className="account-metric-icon account-tone-amber"><i className="bi bi-hourglass-split" aria-hidden="true" /></span><span><strong>{loading ? '—' : pendingOrders}</strong><small>En cours</small></span></article>
          <article><span className="account-metric-icon account-tone-blue"><i className="bi bi-wallet2" aria-hidden="true" /></span><span><strong>{loading ? '—' : `${money.format(spending)} CDF`}</strong><small>Total commandé</small></span></article>
        </section>

        <div className="account-content-grid">
          <section className="account-panel account-orders-panel">
            <div className="account-panel-heading">
              <div><span className="account-kicker">VOTRE ACTIVITÉ</span><h2>Mes commandes</h2></div>
              <Link to="/commandes">Historique complet <i className="bi bi-arrow-up-right" aria-hidden="true" /></Link>
            </div>

            {loading ? <div className="account-empty"><span className="account-loader" />Chargement de vos commandes…</div> : orders.length ? (
              <div className="account-order-list">
                {orders.map((order) => (
                  <article className="account-order" key={order.id}>
                    <span className="account-order-icon"><i className="bi bi-receipt" aria-hidden="true" /></span>
                    <div className="account-order-main">
                      <div className="account-order-title"><strong>Commande {order.order_number}</strong><span className={orderStatusClass(order.status)}>{orderStates[order.status] ?? order.status}</span></div>
                      <p>{order.items?.map((item) => `${item.product_name} × ${item.quantity}`).join(' · ') || 'Détail indisponible'}</p>
                      <small>Passée le {formatDate(order.created_at)}</small>
                    </div>
                    <strong className="account-order-total">{money.format(Number(order.total_amount || 0))} CDF</strong>
                    <Link className="account-order-follow" to={`/commandes/${order.id}`}>Suivre <i className="bi bi-arrow-right" aria-hidden="true" /></Link>
                  </article>
                ))}
              </div>
            ) : (
              <div className="account-empty">
                <span className="account-empty-icon"><i className="bi bi-basket2" aria-hidden="true" /></span>
                <strong>Votre première commande vous attend</strong>
                <span>Vos commandes et leur suivi apparaîtront ici.</span>
                <Link className="account-primary-button" to="/articles">Découvrir les produits</Link>
              </div>
            )}
          </section>

          <aside className="account-side-column">
            <section className="account-panel account-roles-panel" id="roles">
              <div className="account-panel-heading account-panel-heading--compact">
                <div><span className="account-kicker">VOS ACCÈS</span><h2>Mes espaces</h2></div>
              </div>
              <p className="account-panel-intro">Passez d’un espace à l’autre dès qu’un rôle vous est attribué.</p>
              {notice ? <p className="account-success" role="status">{notice}</p> : null}
              <div className="account-role-list">
                {assignedRoles.map((role) => {
                  const isActive = String(role.id) === String(currentRoleId)
                  return (
                    <div className={`account-role-item ${isActive ? 'is-active' : ''}`} key={role.id}>
                      <span className="account-role-icon"><i className={`bi ${role.name === 'seller' ? 'bi-shop' : 'bi-person'}`} aria-hidden="true" /></span>
                      <span><strong>Espace {readableRole(role).toLowerCase()}</strong><small>{isActive ? 'Compte actuellement actif' : 'Accès autorisé'}</small></span>
                      {isActive ? <span className="account-active-tag">Actif</span> : (
                        <button type="button" onClick={() => changeRole(role)} disabled={Boolean(switchingRole)}>
                          {switchingRole === String(role.id) ? '…' : 'Ouvrir'}
                        </button>
                      )}
                    </div>
                  )
                })}
              </div>

              {pendingRequest ? (
                <div className="account-request-pending" role="status">
                  <span className="account-request-pending-icon"><i className="bi bi-hourglass-split" aria-hidden="true" /></span>
                  <div>
                    <strong>Une demande est déjà en cours</strong>
                    <p>Votre demande pour le rôle {readableRole(pendingRequest.role)} est en cours d’examen. L’espace de demande restera désactivé jusqu’à la décision de l’équipe.</p>
                    <small>Réponse prévue avant le {dateTimes.format(new Date(pendingRequest.review_due_at))}</small>
                  </div>
                </div>
              ) : requestableRoles.length ? (
                <form className="account-role-request" onSubmit={submitRoleRequest}>
                  <h3>Demander un autre rôle</h3>
                  <label htmlFor="requested-role">Rôle souhaité</label>
                  <select id="requested-role" value={selectedRole} onChange={(event) => setSelectedRole(event.target.value)} required>
                    <option value="">Choisir un espace</option>
                    {requestableRoles.map((role) => <option value={role.id} key={role.id}>{readableRole(role)}</option>)}
                  </select>
                  <label htmlFor="role-reason">Présentez brièvement votre demande <span>(facultatif)</span></label>
                  <textarea id="role-reason" rows="3" maxLength="1000" value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Votre activité, votre besoin…" />
                  {requestError ? <p className="account-alert" role="alert">{requestError}</p> : null}
                  <button className="account-primary-button account-primary-button--wide" type="submit" disabled={submittingRequest || !selectedRole}>
                    {submittingRequest ? 'Envoi en cours…' : 'Envoyer ma demande'}
                  </button>
                  <small className="account-review-note"><i className="bi bi-clock-history" aria-hidden="true" /> Réponse prévue sous 24 heures.</small>
                </form>
              ) : null}

              {requests.length ? (
                <div className="account-request-history">
                  <h3>Demandes de rôle</h3>
                  {requests.map((item) => (
                    <div className="account-request-item" key={item.id}>
                      <span>
                        <strong>{readableRole(item.role)}</strong>
                        <small>{item.status === 'PENDING' ? `Réponse prévue avant le ${dateTimes.format(new Date(item.review_due_at))}` : `Demandé le ${formatDate(item.created_at)}`}</small>
                      </span>
                      <span className={`account-request-state account-request-state--${item.status.toLowerCase()}`}>{requestState(item.status)}</span>
                    </div>
                  ))}
                </div>
              ) : null}
            </section>

            <section className="account-help-card">
              <span><i className="bi bi-shield-check" aria-hidden="true" /></span>
              <div><strong>Un compte bien protégé</strong><p>Vos commandes et votre espace vendeur ne sont visibles que par vous.</p></div>
            </section>
          </aside>
        </div>
      </div>
    </main>
  )
}
