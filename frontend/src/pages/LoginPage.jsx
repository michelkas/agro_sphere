import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import AuthField from '../components/auth/AuthField.jsx'
import AuthLayout from '../components/auth/AuthLayout.jsx'
import { getApiErrorMessage, signIn } from '../services/auth.js'
import './auth.css'

export default function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [values, setValues] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [formNotice, setFormNotice] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  function updateField(event) {
    const { name, value } = event.target
    setValues((previous) => ({ ...previous, [name]: value }))
    setErrors((previous) => ({ ...previous, [name]: '' }))
    setFormError('')
    setFormNotice('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = {}
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) nextErrors.email = 'Saisissez une adresse e-mail valide.'
    if (!values.password) nextErrors.password = 'Saisissez votre mot de passe.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return

    setIsSubmitting(true)
    setFormError('')
    try {
      await signIn(values.email.trim(), values.password)
      navigate(location.state?.from ?? '/compte', { replace: true })
    } catch (error) {
      setFormError(getApiErrorMessage(error))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthLayout mode="login">
      <div className="auth-heading">
        <span className="auth-heading__icon"><i className="bi bi-person-check" aria-hidden="true" /></span>
        <span className="auth-kicker">VOTRE ESPACE AGROSPHERE</span>
        <h2>Connexion</h2>
        <p>Connectez-vous pour retrouver votre espace.</p>
      </div>

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <AuthField
          label="Adresse e-mail"
          name="email"
          type="email"
          icon="bi-envelope"
          placeholder="nom@exemple.com"
          autoComplete="email"
          value={values.email}
          onChange={updateField}
          error={errors.email}
          required
        />
        <div className="auth-password-row">
          <AuthField
            label="Mot de passe"
            name="password"
            type="password"
            icon="bi-lock"
            placeholder="Votre mot de passe"
            autoComplete="current-password"
            value={values.password}
            onChange={updateField}
            error={errors.password}
            required
          />
          <button
            type="button"
            className="auth-text-button"
            onClick={() => setFormNotice('La récupération du mot de passe par e-mail n’est pas encore disponible.')}
          >
            Mot de passe oublié ?
          </button>
        </div>

        {formError ? <p className="auth-alert" role="alert"><i className="bi bi-exclamation-circle" aria-hidden="true" />{formError}</p> : null}
        {formNotice ? <p className="auth-notice" role="status"><i className="bi bi-info-circle" aria-hidden="true" />{formNotice}</p> : null}

        <button className="auth-submit" type="submit" disabled={isSubmitting}>
          {isSubmitting ? <><span className="auth-spinner" aria-hidden="true" /> Connexion en cours…</> : <>Se connecter <i className="bi bi-arrow-right" aria-hidden="true" /></>}
        </button>
      </form>

      <p className="auth-switch">Vous n’avez pas encore de compte ? <Link to="/inscription" state={location.state}>Créer un compte</Link></p>
    </AuthLayout>
  )
}
