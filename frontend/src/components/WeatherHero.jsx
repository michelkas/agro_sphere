import { useId, useState } from 'react'
import './weatherHero.css'

const slides = [
  {
    eyebrow: 'AGRICULTURE CONNECTÉE',
    title: 'La météo de votre champ, en un coup d’œil.',
    description: 'Une station météo pensée pour mieux suivre vos cultures et préparer chaque journée au champ.',
    condition: 'Ensoleillé',
    temperature: '27',
    rain: '12%',
    wind: '8 km/h',
    icon: 'bi-sun',
  },
  {
    eyebrow: 'PRÉVISIONS LOCALES',
    title: 'Choisissez le bon moment pour agir.',
    description: 'Suivez les conditions météo et planifiez vos travaux agricoles avec plus de sérénité.',
    condition: 'Éclaircies',
    temperature: '24',
    rain: '35%',
    wind: '11 km/h',
    icon: 'bi-cloud-sun',
  },
  {
    eyebrow: 'ALERTES AGRICOLES',
    title: 'Anticipez les changements de temps.',
    description: 'Gardez un œil sur les précipitations, le vent et les températures près de vos parcelles.',
    condition: 'Pluie possible',
    temperature: '22',
    rain: '68%',
    wind: '16 km/h',
    icon: 'bi-cloud-rain',
  },
]

export default function WeatherHero() {
  const headingId = useId()
  const [activeIndex, setActiveIndex] = useState(0)
  const slide = slides[activeIndex]

  const moveTo = (index) => {
    setActiveIndex((index + slides.length) % slides.length)
  }

  return (
    <section className="weather-hero" aria-roledescription="carrousel" aria-labelledby={headingId}>
      <div className="weather-hero-panel">
        <div className="weather-hero-copy" aria-live="polite">
          <p className="weather-hero-eyebrow"><span aria-hidden="true" />{slide.eyebrow}</p>
          <h1 id={headingId}>{slide.title}</h1>
          <p className="weather-hero-description">{slide.description}</p>

          <div className="weather-hero-actions">
            <a className="weather-hero-primary" href="#produits">
              Découvrir AgroSphere <i className="bi bi-arrow-up-right" aria-hidden="true" />
            </a>
            <a className="weather-hero-secondary" href="#collections">
              <span className="weather-hero-play" aria-hidden="true"><i className="bi bi-arrow-right" /></span>
              Nos sélections
            </a>
          </div>

          <div className="weather-hero-benefits" aria-label="Avantages">
            <span><i className="bi bi-geo-alt" aria-hidden="true" /> Conditions locales</span>
            <span><i className="bi bi-moisture" aria-hidden="true" /> Suivi des cultures</span>
            <span><i className="bi bi-cloud-check" aria-hidden="true" /> Prévisions utiles</span>
          </div>
        </div>

        <div
          className="weather-hero-visual"
          role="img"
          aria-label={
            `Données de démonstration : ${slide.condition}, ${slide.temperature} degrés, ` +
            `pluie ${slide.rain}, vent ${slide.wind}`
          }
        >
          <div className="weather-hero-halo" aria-hidden="true" />
          <div className="weather-field-lines" aria-hidden="true" />
          <div className="weather-hero-caption">
            <span className="weather-live-dot" /> STATION AGRICOLE{' '}
            <span className="weather-caption-divider">/</span> DÉMO
          </div>

          <div className="weather-data-card weather-data-main" aria-hidden="true">
            <div className="weather-data-heading">
              <span className="weather-data-icon">
                <i className={`bi ${slide.icon}`} />
              </span>
              <span>{slide.condition}</span>
            </div>
            <div className="weather-temperature">{slide.temperature}<span>°C</span></div>
            <div className="weather-location"><i className="bi bi-geo-alt-fill" /> Votre parcelle</div>
            <div className="weather-data-divider" />
            <div className="weather-data-metrics">
              <span><i className="bi bi-droplet-half" /><strong>{slide.rain}</strong><small>Pluie</small></span>
              <span><i className="bi bi-wind" /><strong>{slide.wind}</strong><small>Vent</small></span>
            </div>
          </div>

          <div className="weather-station" aria-hidden="true">
            <span className="station-crossbar" />
            <span className="station-cup station-cup-left" />
            <span className="station-cup station-cup-right" />
            <span className="station-sensor" />
            <span className="station-sensor-top" />
            <span className="station-solar-panel"><i /><i /><i /></span>
            <span className="station-pole" />
            <span className="station-ground" />
          </div>

          <div className="weather-demo-note">
            <i className="bi bi-info-circle" aria-hidden="true" /> Valeurs illustratives
          </div>
        </div>

        <div className="weather-hero-controls" aria-label="Navigation du carrousel">
          <button
            type="button"
            className="weather-hero-arrow"
            aria-label="Diapositive précédente"
            onClick={() => moveTo(activeIndex - 1)}
          >
            <i className="bi bi-arrow-left" aria-hidden="true" />
          </button>
          <div className="weather-hero-pagination" role="group" aria-label="Choisir une diapositive">
            {slides.map((item, index) => (
              <button
                type="button"
                className={`weather-hero-dot${index === activeIndex ? ' is-active' : ''}`}
                key={item.eyebrow}
                aria-label={`Diapositive ${index + 1} sur ${slides.length}`}
                aria-current={index === activeIndex ? 'true' : undefined}
                onClick={() => moveTo(index)}
              />
            ))}
          </div>
          <span className="weather-hero-count" aria-hidden="true">
            0{activeIndex + 1}<span>/</span>0{slides.length}
          </span>
          <button
            type="button"
            className="weather-hero-arrow"
            aria-label="Diapositive suivante"
            onClick={() => moveTo(activeIndex + 1)}
          >
            <i className="bi bi-arrow-right" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  )
}
