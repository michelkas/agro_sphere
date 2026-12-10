import { useId, useState } from 'react'

/** Champ accessible partagé par les formulaires de connexion et d'inscription. */
export default function AuthField({
  id,
  label,
  type = 'text',
  icon,
  hint,
  error,
  className = '',
  ...inputProps
}) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const hintId = hint ? `${inputId}-hint` : undefined
  const errorId = error ? `${inputId}-error` : undefined
  const [isPasswordVisible, setIsPasswordVisible] = useState(false)
  const isPassword = type === 'password'
  const inputType = isPassword && isPasswordVisible ? 'text' : type
  const describedBy = [inputProps['aria-describedby'], hintId, errorId]
    .filter(Boolean)
    .join(' ') || undefined

  return (
    <div className={`auth-field ${error ? 'has-error' : ''} ${className}`.trim()}>
      <label className="auth-field__label" htmlFor={inputId}>
        {label}
        {inputProps.required ? <span className="auth-field__required" aria-hidden="true">*</span> : null}
      </label>

      <div className={`auth-field__control ${error ? 'is-invalid' : ''}`}>
        {icon ? <i className={`bi ${icon} auth-field__leading-icon`} aria-hidden="true" /> : null}
        <input
          {...inputProps}
          id={inputId}
          type={inputType}
          className="auth-field__input"
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
        />
        {isPassword ? (
          <button
            type="button"
            className="auth-field__action"
            onClick={() => setIsPasswordVisible((visible) => !visible)}
            aria-label={isPasswordVisible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
            aria-pressed={isPasswordVisible}
          >
            <i className={`bi ${isPasswordVisible ? 'bi-eye' : 'bi-eye-slash'}`} aria-hidden="true" />
          </button>
        ) : null}
      </div>

      {error ? <p className="auth-field__message auth-field__message--error" id={errorId}>{error}</p> : null}
      {!error && hint ? <p className="auth-field__message" id={hintId}>{hint}</p> : null}
    </div>
  )
}
