import { Link } from 'react-router-dom'

function LeafMark() {
  return (
    <svg className="auth-leaf-mark" viewBox="0 0 72 72" fill="none" aria-hidden="true">
      <path d="M35.8 58.3c-.5-14.9 4.1-27.8 15.7-39.1" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M41.2 39.8c-12.4.6-20.6-4.1-23.1-15.1 11.1-1 19.3 3.7 23.1 15.1Z" fill="currentColor" fillOpacity=".8" />
      <path d="M45.6 31.4c-1.3-12.4 3.6-20.2 14.7-22.4 1 11-3.6 19-14.7 22.4Z" fill="currentColor" fillOpacity=".6" />
      <path d="M37.1 51.1c-12.1 2.9-20.6-.6-24.7-11 10.7-3 19.3.4 24.7 11Z" fill="currentColor" fillOpacity=".48" />
      <path d="M35.8 57.8H23m12.8 0h13" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  )
}

export default function AuthLayout({ mode, children }) {
  const isRegister = mode === 'register'

  return (
    <main className="auth-screen">
      <Link to="/" className="auth-mobile-brand" aria-label="AgroSphere, accueil">
        <span className="auth-brand-icon"><LeafMark /></span>
        <span>Agro<span>Sphere</span></span>
      </Link>

      <section className={`auth-card auth-card--${mode}`} aria-label={isRegister ? 'Créer un compte AgroSphere' : 'Se connecter à AgroSphere'}>
        <aside className="auth-story">
          <div className="auth-story__glow auth-story__glow--one" />
          <div className="auth-story__glow auth-story__glow--two" />
          <Link to="/" className="auth-brand" aria-label="AgroSphere, accueil">
            <span className="auth-brand-icon"><LeafMark /></span>
            <span>Agro<span>Sphere</span></span>
          </Link>

          <div className="auth-story__content">
            <span className="auth-eyebrow"><span /> LE MARCHÉ LOCAL, TOUT SIMPLEMENT</span>
            <h1>{isRegister ? 'Le meilleur du terroir, à portée de main.' : 'Heureux de vous retrouver.'}</h1>
            <p>
              {isRegister
                ? 'Rejoignez une communauté qui rapproche producteurs locaux et consommateurs, chaque jour.'
                : 'Retrouvez vos producteurs, vos produits préférés et tout ce qui fait la richesse de notre terroir.'}
            </p>
          </div>

          <div className="auth-story__note">
            <span className="auth-story__note-icon"><i className="bi bi-leaf" aria-hidden="true" /></span>
            <span><strong>Du champ à votre table</strong><small>Une agriculture locale qui nous rassemble.</small></span>
          </div>

          <div className="auth-botanical" aria-hidden="true">
            <LeafMark />
            <LeafMark />
            <LeafMark />
          </div>
        </aside>

        <section className="auth-form-panel">
          <Link to="/" className="auth-back-link"><i className="bi bi-arrow-left" aria-hidden="true" /> Retour</Link>
          {children}
          <p className="auth-legal">En continuant, vous participez à faire grandir les filières locales.</p>
        </section>
      </section>

      <p className="auth-copyright">© {new Date().getFullYear()} AgroSphere <span aria-hidden="true">·</span> Le goût du local</p>
    </main>
  )
}
