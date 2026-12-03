import { useRef, useState } from "react";
import "./card.css";

const SEUIL_GLISSEMENT = 50; // px pour changer de photo
const SEUIL_CLIC = 8; // en dessous, le geste est un clic

export default function ProductCard({
  images = [],
  titre,
  prix,
  ancienPrix,
  devise = "FC",
  note, // sur 5
  avis, // nombre d'avis
  details = [], // [{ label, valeur }]
  onVoir,
  onAjouterPanier,
}) {
  const [index, setIndex] = useState(0);
  const [ouvert, setOuvert] = useState(false);
  const [decalage, setDecalage] = useState(0);
  const [etat, setEtat] = useState("libre"); // libre | envoi | ajoute | erreur
  const depart = useRef(null);

  // Accepte une fonction synchrone ou asynchrone (appel API)
  const ajouter = async () => {
    setEtat("envoi");
    try {
      await onAjouterPanier?.();
      setEtat("ajoute");
    } catch {
      setEtat("erreur");
    }
    setTimeout(() => setEtat("libre"), 1500);
  };

  const dernier = Math.max(images.length - 1, 0);
  const actif = Math.min(index, dernier);
  const aller = (i) => setIndex(Math.max(0, Math.min(i, dernier)));

  const debut = (e) => {
    if (e.button !== 0) return;
    depart.current = { x: e.clientX, y: e.clientY, bouge: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const deplacement = (e) => {
    const d = depart.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (Math.hypot(dx, e.clientY - d.y) > SEUIL_CLIC) d.bouge = true;
    // Résistance sur la première et la dernière photo
    const auBord = (actif === 0 && dx > 0) || (actif === dernier && dx < 0);
    setDecalage(auBord ? dx / 3 : dx);
  };

  const fin = (e) => {
    const d = depart.current;
    if (!d) return;
    depart.current = null;
    setDecalage(0);
    const dx = e.clientX - d.x;
    if (!d.bouge) setOuvert(true);
    else if (Math.abs(dx) > SEUIL_GLISSEMENT) aller(actif + (dx < 0 ? 1 : -1));
  };

  const annuler = () => {
    depart.current = null;
    setDecalage(0);
  };

  const clavier = (e) => {
    if (e.key === "ArrowRight") aller(actif + 1);
    else if (e.key === "ArrowLeft") aller(actif - 1);
    else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setOuvert(true);
    }
  };

  const formater = (montant) =>
    typeof montant === "number"
      ? new Intl.NumberFormat("fr-CD", {
          style: "currency",
          currency: devise,
          minimumFractionDigits: 0,
          maximumFractionDigits: 2,
        }).format(montant)
      : montant;

  // La remise est calculée à partir des deux prix (numériques)
  const enPromo = typeof prix === "number" && typeof ancienPrix === "number" && ancienPrix > prix;
  const remise = enPromo ? Math.round((1 - prix / ancienPrix) * 100) : 0;

  return (
    <article
      className="pc card w-100 shadow-sm overflow-hidden"
      onKeyDown={(e) => e.key === "Escape" && setOuvert(false)}
    >
      <div className="pc-media position-relative">
        <div
          className="pc-viewport h-100"
          role="button"
          tabIndex={ouvert ? -1 : 0}
          aria-label={`${titre} : photo ${actif + 1} sur ${images.length}. Afficher les détails`}
          onPointerDown={debut}
          onPointerMove={deplacement}
          onPointerUp={fin}
          onPointerCancel={annuler}
          onKeyDown={clavier}
          // Activation par lecteur d'écran (clic sans pointeur)
          onClick={(e) => e.detail === 0 && setOuvert(true)}
        >
          <div
            className={`pc-piste d-flex h-100${decalage ? " pc-piste--glisse" : ""}`}
            style={{ transform: `translateX(calc(${-actif * 100}% + ${decalage}px))` }}
          >
            {images.map((src, i) => (
              <img
                key={`${src}-${i}`}
                className="w-100 h-100 flex-shrink-0 object-fit-cover"
                src={src}
                alt={`${titre} ${i + 1}`}
                draggable={false}
              />
            ))}
          </div>
        </div>

        {remise > 0 && (
          <span className="badge text-bg-danger position-absolute top-0 start-0 m-2 pe-none">
            -{remise}%
          </span>
        )}

        {images.length > 1 && (
          <div className="pc-points position-absolute start-50 translate-middle-x d-flex">
            {images.map((_, i) => (
              <button
                key={i}
                type="button"
                className={`border-0 bg-transparent p-0${i === actif ? " actif" : ""}`}
                aria-label={`Photo ${i + 1}`}
                aria-current={i === actif}
                onClick={() => aller(i)}
              />
            ))}
          </div>
        )}
      </div>

      <div className="card-body d-flex flex-column p-3 pt-2">
        <h3 className="pc-titre card-title fs-6 fw-semibold mb-2">{titre}</h3>
        <p className="d-flex flex-wrap align-items-baseline gap-2 mb-1">
          {enPromo && <del className="small text-secondary">{formater(ancienPrix)}</del>}
          <strong>{formater(prix)}</strong>
        </p>
        <div className="d-flex align-items-center justify-content-between gap-2">
          {typeof note === "number" ? (
            <span className="d-flex align-items-center gap-1" role="img" aria-label={`Note : ${note} sur 5`}>
              <span className="pc-etoiles position-relative text-nowrap">
                <span
                  className="position-absolute top-0 start-0 overflow-hidden text-warning"
                  style={{ width: `${(Math.min(Math.max(note, 0), 5) / 5) * 100}%` }}
                >
                  ★★★★★
                </span>
                ★★★★★
              </span>
              {avis != null && <small className="text-secondary">({avis})</small>}
            </span>
          ) : (
            <span />
          )}
          <button
            type="button"
            className="pc-panier btn d-flex align-items-center justify-content-center p-0"
            aria-label={`Ajouter ${titre} au panier`}
            disabled={etat !== "libre"}
            onClick={ajouter}
          >
            {etat === "envoi" ? (
              <span className="spinner-border spinner-border-sm" aria-hidden="true" />
            ) : etat === "ajoute" ? (
              "✓"
            ) : etat === "erreur" ? (
              "!"
            ) : (
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                <circle cx="9" cy="20" r="1.5" />
                <circle cx="18" cy="20" r="1.5" />
                <path d="M2 3h3l2.7 12h11l2.3-8H6" />
              </svg>
            )}
          </button>
          {/* Annonce pour les lecteurs d'écran */}
          <span className="visually-hidden" aria-live="polite">
            {{ libre: "", envoi: "Ajout…", ajoute: "Ajouté au panier", erreur: "Échec de l'ajout" }[etat]}
          </span>
        </div>
      </div>

      {/* Panneau de détails : un clic hors du bouton « Voir » le referme */}
      <div
        className={`pc-details${ouvert ? " ouvert" : ""} position-absolute top-0 start-0 w-100 h-100 d-flex flex-column justify-content-end gap-2 p-3 text-bg-dark`}
        onClick={() => setOuvert(false)}
      >
        <button
          type="button"
          className="btn-close btn-close-white position-absolute top-0 end-0 m-3"
          aria-label="Fermer les détails"
        />
        <h4 className="fs-6 mb-0">{titre}</h4>
        {details.length > 0 && (
          <dl className="small mb-0 overflow-auto">
            {details.map(({ label, valeur }) => (
              <div key={label} className="d-flex justify-content-between gap-3 py-1 border-bottom border-secondary">
                <dt className="fw-normal text-white-50">{label}</dt>
                <dd className="mb-0 text-end fw-semibold">{valeur}</dd>
              </div>
            ))}
          </dl>
        )}
        <button
          type="button"
          className="btn btn-light fw-semibold flex-shrink-0"
          onClick={(e) => {
            e.stopPropagation();
            onVoir?.();
          }}
        >
          Voir
        </button>
      </div>
    </article>
  );
}
