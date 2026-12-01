/** Hero artwork with a weather station placeholder ready for API integration. */
export function Hero() {
  return <section className="hero" id="accueil">
    <div className="hero-photo" />
    <div className="hero-shade" />
    <div className="hero-content"><span className="hero-kicker"><i /> SAISON DES PLANTATIONS · 2026</span><h1>La terre nourrit.<br/><em>Ensemble, cultivons</em><br/>l’avenir.</h1><p>Tout ce qu’il faut pour faire grandir votre activité, de la semence à la récolte.</p><div className="hero-actions"><a className="button-primary" href="#categories">Découvrir la boutique <span>↗</span></a><a className="button-ghost" href="#conseils"><span className="play">▶</span> Conseils de saison</a></div><div className="hero-proof"><span>✳ <b>100%</b><small>filières locales</small></span><span>♧ <b>+2 400</b><small>producteurs</small></span><span>⌁ <b>24h</b><small>pour vous répondre</small></span></div></div>
    <aside className="weather-card"><div className="weather-head"><span className="weather-icon">☀</span><span><b>Station météo</b><small>VOTRE EXPLOITATION <i className="weather-dot"/></small></span><button aria-label="Configurer la station météo">↗</button></div><div className="weather-temp">--<sup>°</sup><span>Configurer<br/>votre station</span></div><div className="weather-line"></div><div className="weather-foot"><span>☁ Conditions <b>—</b></span><span>☂ Pluie <b>— %</b></span><span>⌁ Vent <b>— km/h</b></span></div><p>Les données météo apparaîtront ici.<br/>Connectez votre station dans la configuration.</p></aside>
    <div className="hero-pagination"><span>01</span><i/><span>03</span><button aria-label="Slide suivante">→</button></div>
  </section>
}
