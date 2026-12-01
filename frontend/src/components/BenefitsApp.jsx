const benefits = [
  ['♧', 'Paiement sécurisé', 'Vos achats protégés à chaque étape'],
  ['⇄', 'Livraison organisée', 'Jusqu’à votre exploitation'],
  ['↻', 'Retours simplifiés', 'Un accompagnement sans détour'],
  ['☏', 'Conseillers agricoles', 'Des humains à votre écoute'],
]

/** Trust cards, app promotion and QR placeholder. */
export function BenefitsApp() {
  return <><section className="benefit-strip">{benefits.map(([icon, title, copy]) => <article className="benefit" key={title}><span>{icon}</span><div><b>{title}</b><small>{copy}</small><a href="#aide">En savoir plus ↗</a></div></article>)}</section><section className="app-promo"><div className="app-visual"><span className="app-phone app-phone-back">🌱<small>AgroSphère</small></span><span className="app-phone app-phone-front">☀<small>Bonjour, Amina</small><i>Votre marché local</i><b>🌽 · 🥬 · 🐝</b></span></div><div className="app-copy"><span className="eyebrow">L’AGRICULTURE DANS VOTRE POCHE</span><h2>Votre ferme avance<br/>avec vous.</h2><p>Retrouvez vos produits, vos commandes et les conseils de saison au même endroit.</p><div className="app-buttons"><a href="#app">▶ &nbsp; App Store</a><a href="#app">▷ &nbsp; Google Play</a></div></div><div className="app-features"><span>✳ &nbsp; Des offres réservées aux membres</span><span>♧ &nbsp; Vos commandes en un coup d’œil</span><span>⌁ &nbsp; Conseils selon votre saison</span><span>☏ &nbsp; Un conseiller toujours disponible</span></div><div className="qr-card"><div className="qr-pattern" aria-hidden="true">▦ ▪ ▦<br/>▪ ▦ ▪<br/>▦ ▪ ▦</div><b>Bientôt disponible</b><small>Scannez pour découvrir<br/>l’application AgroSphère</small></div></section></>
}
