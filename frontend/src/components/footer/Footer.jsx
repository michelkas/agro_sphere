import './footer.css'

const linkGroups = [
  {
    title: 'Découvrir AgroSphere',
    links: [
      ['À propos', '/#accueil'],
      ['Nos produits', '/#produits'],
      ['Nos producteurs', '/#collections'],
      ['Nos engagements', '/#accueil'],
    ],
  },
  {
    title: 'Besoin d’aide ?',
    links: [
      ['Livraison & commandes', '/#produits'],
      ['Suivre ma commande', '/#produits'],
      ['Questions fréquentes', '/#accueil'],
      ['Nous contacter', '#agro-contact'],
    ],
  },
  {
    title: 'Pour les producteurs',
    links: [
      ['Espace vendeur', '/seller'],
      ['Rejoindre le réseau', '/#collections'],
      ['Conseils agricoles', '/#collections'],
    ],
  },
]

const socials = [
  { label: 'Facebook', icon: 'bi-facebook' },
  { label: 'Instagram', icon: 'bi-instagram' },
  { label: 'WhatsApp', icon: 'bi-whatsapp' },
]

export default function Footer() {
  return (
    <footer className="agro-footer" id="agro-contact">
      <div className="container-fluid agro-footer-container">
        <div className="agro-footer-main">
          <section className="agro-footer-intro" aria-label="À propos d’AgroSphere">
            <a className="agro-footer-brand" href="/" aria-label="AgroSphere, accueil">
              <span className="agro-footer-mark" aria-hidden="true"><i /><i /></span>
              <span>Agro<span>Sphere</span></span>
            </a>
            <p>Le marché des produits frais et locaux, au plus près de celles et ceux qui les cultivent.</p>
            <div className="agro-footer-socials" aria-label="Réseaux sociaux">
              {socials.map(({ label, icon }) => (
                <a href="#agro-contact" key={label} aria-label={label}>
                  <i className={`bi ${icon}`} aria-hidden="true" />
                </a>
              ))}
            </div>
          </section>

          {linkGroups.map((group) => (
            <nav className="agro-footer-links" aria-label={group.title} key={group.title}>
              <h2>{group.title}</h2>
              {group.links.map(([label, href]) => <a href={href} key={label}>{label}</a>)}
            </nav>
          ))}

          <section className="agro-footer-payments" aria-label="Informations de paiement">
            <h2>Paiement sécurisé</h2>
            <p>Choisissez votre mode de paiement au moment de la commande.</p>
            <div className="agro-payment-methods" aria-label="Paiement mobile, carte bancaire ou espèces">
              <span><i className="bi bi-phone" aria-hidden="true" /> Mobile</span>
              <span><i className="bi bi-credit-card-2-front" aria-hidden="true" /> Carte</span>
              <span><i className="bi bi-cash-coin" aria-hidden="true" /> Espèces</span>
            </div>
          </section>
        </div>

        <div className="agro-footer-bottom" id="agro-legal">
          <p>© {new Date().getFullYear()} AgroSphere. Tous droits réservés.</p>
          <div>
            <a href="#agro-legal">Conditions d’utilisation</a>
            <a href="#agro-legal">Confidentialité</a>
            <a href="#agro-legal">Préférences de cookies</a>
          </div>
          <span className="agro-footer-location">
            <i className="bi bi-geo-alt" aria-hidden="true" /> Lubumbashi, RDC
          </span>
        </div>
      </div>
    </footer>
  )
}
