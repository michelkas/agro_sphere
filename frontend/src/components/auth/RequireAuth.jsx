import { Navigate, useLocation } from 'react-router-dom'
import useAuth from '../../context/useAuth.js'

export default function RequireAuth({ children, role }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return <main className="account-loading" role="status">Chargement de votre espace…</main>
  }
  if (!user) {
    return <Navigate to="/connexion" replace state={{ from: location }} />
  }

  if (role) {
    const assigned = user.roles?.some((item) => item.name === role)
    const active = user.profile?.role?.name === role
    if (!assigned || !active) {
      return <Navigate to="/compte?section=roles" replace />
    }
  }

  return children
}
