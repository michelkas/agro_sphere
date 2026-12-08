import './categoryProductGroups.css'

const groupes = [
  {
    titre: 'Les favoris du marché',
    classe: 'garden',
    produits: ['Tomates fraîches', 'Avocats mûrs à point', 'Aubergines locales', 'Poivrons verts'],
  },
  {
    titre: 'Les indispensables',
    classe: 'essentials',
    produits: ['Maïs jaune local', 'Pommes de terre', 'Manioc frais', 'Riz local'],
  },
  {
    titre: 'Offres du marché',
    classe: 'deals',
    produits: ['Maïs jaune local', 'Pommes de terre', 'Aubergines locales', 'Manioc frais'],
  },
  {
    titre: 'Fruits de saison',
    classe: 'seasonal',
    produits: ['Bananes plantain', 'Ananas sucré', 'Mangues fraîches', 'Avocats mûrs à point'],
  },
]

const formatPrix = (montant) => new Intl.NumberFormat('fr-CD').format(montant)

function ProduitCategorie({ produit, ouvrir }) {
  return (
    <button
      type="button"
      className="cpg-product"
      onClick={() => ouvrir(produit)}
      aria-label={`Voir le détail de ${produit.titre}, ${formatPrix(produit.prix)} CDF`}
    >
      <span className="cpg-product-image">
        <img src={produit.image} alt="" loading="lazy" />
        <span className="cpg-product-tag">Du marché</span>
      </span>
      <span className="cpg-product-copy">
        <span className="cpg-product-name" title={produit.titre}>{produit.titre}</span>
        <span className="cpg-product-price">
          <strong>{formatPrix(produit.prix)} CDF</strong>
          {produit.ancienPrix ? <del>{formatPrix(produit.ancienPrix)}</del> : null}
        </span>
      </span>
    </button>
  )
}

export default function CategoryProductGroups({ products = [], onOpenProduct }) {
  const groupesAvecProduits = groupes
    .map((groupe) => ({
      ...groupe,
      items: groupe.produits
        .map((titre) => products.find((produit) => produit.titre === titre))
        .filter(Boolean),
    }))
    .filter((groupe) => groupe.items.length > 0)

  if (!groupesAvecProduits.length) return null

  return (
    <section className="category-product-groups" aria-label="Produits par catégorie">
      <div className="cpg-grid">
        {groupesAvecProduits.map((groupe) => (
          <article className={`cpg-card cpg-card--${groupe.classe}`} key={groupe.titre}>
            <header className="cpg-card-heading">
              <h2>{groupe.titre}</h2>
              <a href="#produits" aria-label={`Voir tous les produits : ${groupe.titre}`}>
                <i className="bi bi-chevron-right" aria-hidden="true" />
              </a>
            </header>
            <div className="cpg-products">
              {groupe.items.map((produit) => (
                <ProduitCategorie key={`${groupe.titre}-${produit.titre}`} produit={produit} ouvrir={onOpenProduct} />
              ))}
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
