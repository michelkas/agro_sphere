import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import AuthField from '../components/auth/AuthField.jsx'
import AuthLayout from '../components/auth/AuthLayout.jsx'
import { getApiErrorMessage, signUp } from '../services/auth.js'
import './auth.css'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function RegisterPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [values, setValues] = useState({ fullName: '', email: '', password: '', confirmPassword: '' })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  function updateField(event) {
    const { name, value } = event.target
    setValues((previous) => ({ ...previous, [name]: value }))
    setErrors((previous) => ({ ...previous, [name]: '' }))
    setFormError('')
  }

  function validate() {
    const nextErrors = {}
    if (values.fullName.trim().length < 2) nextErrors.fullName = 'Saisissez votre nom complet.'
    if (!EMAIL_PATTERN.test(values.email.trim())) nextErrors.email = 'Saisissez une adresse e-mail valide.'
    if (values.password.length < 8) nextErrors.password = 'Choisissez au moins 8 caractères.'
    if (!values.confirmPassword) nextErrors.confirmPassword = 'Confirmez votre mot de passe.'
    else if (values.confirmPassword !== values.password) nextErrors.confirmPassword = 'Les mots de passe ne correspondent pas.'
    return nextErrors
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = validate()
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return

    setIsSubmitting(true)
    setFormError('')
    try {
      await signUp(values)
      navigate(location.state?.from ?? '/compte', { replace: true })
    } catch (error) {
      setFormError(getApiErrorMessage(error))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthLayout mode="register">
      <div className="auth-heading">
        <span className="auth-heading__icon"><i className="bi bi-person-plus" aria-hidden="true" /></span>
        <span className="auth-kicker">BIENVENUE DANS LA COMMUNAUTÉ</span>
        <h2>Créer un compte</h2>
        <p>Quelques informations pour commencer.</p>
      </div>

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <AuthField
          label="Nom complet"
          name="fullName"
          icon="bi-person"
          placeholder="Ex. Marie Kabeya"
          autoComplete="name"
          value={values.fullName}
          onChange={updateField}
          error={errors.fullName}
          required
        />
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
        <AuthField
          label="Mot de passe"
          name="password"
          type="password"
          icon="bi-lock"
          placeholder="8 caractères minimum"
          autoComplete="new-password"
          value={values.password}
          onChange={updateField}
          error={errors.password}
          required
        />
        <AuthField
          label="Confirmer le mot de passe"
          name="confirmPassword"
          type="password"
          icon="bi-shield-lock"
          placeholder="Saisissez-le à nouveau"
          autoComplete="new-password"
          value={values.confirmPassword}
          onChange={updateField}
          error={errors.confirmPassword}
          required
        />

        {formError ? <p className="auth-alert" role="alert"><i className="bi bi-exclamation-circle" aria-hidden="true" />{formError}</p> : null}

        <button className="auth-submit" type="submit" disabled={isSubmitting}>
          {isSubmitting ? <><span className="auth-spinner" aria-hidden="true" /> Création en cours…</> : <>Créer mon compte <i className="bi bi-arrow-right" aria-hidden="true" /></>}
        </button>
      </form>

      <p className="auth-switch">Vous avez déjà un compte ? <Link to="/connexion" state={location.state}>Se connecter</Link></p>
    </AuthLayout>
  )
}
