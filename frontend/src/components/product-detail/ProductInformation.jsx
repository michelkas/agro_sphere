const tabs = [
  ['description', 'Description'],
  ['nutrition', 'Nutrition'],
  ['avis', 'Avis'],
]

export default function ProductInformation({ product, activeTab, onTabChange }) {
  return (
    <section className="pd-information" aria-label="Informations sur le produit">
      <div className="pd-tabs" role="tablist" aria-label="Détails du produit">
        {tabs.map(([key, label]) => (
          <button
            type="button"
            key={key}
            id={`pd-tab-${key}`}
            role="tab"
            aria-selected={activeTab === key}
            aria-controls="pd-tab-panel"
            className={activeTab === key ? 'is-active' : ''}
            onClick={() => onTabChange(key)}
          >
            {label}
          </button>
        ))}
      </div>
      <div
        id="pd-tab-panel"
        className="pd-tab-panel"
        role="tabpanel"
        aria-labelledby={`pd-tab-${activeTab}`}
      >
        {activeTab === 'description' ? (
          <>
            {product.isMarketplaceArticle ? (
              <p>
                {product.description?.trim() || 'Le vendeur n’a pas encore ajouté de description.'}
              </p>
            ) : (
              <>
                <p>
                  {product.titre} frais, récolté auprès de producteurs locaux et soigneusement sélectionné
                  avant livraison. Savoureux et facile à préparer, il apporte une touche de fraîcheur à
                  vos repas.
                </p>
                <ul>
                  <li>Récolté à maturité</li>
                  <li>Préparé et expédié sous 24 heures</li>
                  <li>À conserver au frais après réception</li>
                </ul>
              </>
            )}
          </>
        ) : activeTab === 'nutrition' ? (
          <p>
            Les informations nutritionnelles détaillées seront affichées dès qu’elles seront fournies
            par le producteur.
          </p>
        ) : (
          <div id="pd-reviews" className="pd-review-summary">
            {product.isMarketplaceArticle ? (
              product.note != null ? (
                <>
                  <strong>★ {product.note} / 5</strong>
                  <span>{product.avis ?? 0} avis de clients.</span>
                </>
              ) : (
                <span>Aucun avis n’a encore été publié pour cet article.</span>
              )
            ) : (
              <>
                <strong>★ {product.note ?? 4.8} / 5</strong>
                <span>Basé sur {product.avis ?? 126} avis de clients.</span>
              </>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
