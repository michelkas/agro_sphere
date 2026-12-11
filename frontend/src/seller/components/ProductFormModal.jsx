import { useRef, useState } from 'react'

const emptyProduct = {
  name: '',
  category: '',
  price: '',
  stock: '',
  minStock: 0,
  unit: 'kg',
  discountPercentage: 0,
  description: '',
  image: '',
  imageFile: null,
}

export default function ProductFormModal({ product, categories = [], error = '', isSaving = false, onClose, onSave }) {
  const [form, setForm] = useState(() => (product ? { ...product } : { ...emptyProduct, category: categories[0]?.id ?? '' }))
  const [additionalPhotoRows, setAdditionalPhotoRows] = useState([{ id: 1, file: null }])
  const nextPhotoRowId = useRef(2)
  const selectedCategory = categories.find((category) => String(category.id) === String(form.category))

  function updateField(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  function updateImage(event) {
    const imageFile = event.target.files?.[0] ?? null
    setForm((current) => ({ ...current, imageFile }))
  }

  function updateAdditionalImage(rowId, file) {
    setAdditionalPhotoRows((current) => current.map((row) => (
      row.id === rowId ? { ...row, file } : row
    )))
  }

  function addAdditionalImage() {
    const id = nextPhotoRowId.current
    nextPhotoRowId.current += 1
    setAdditionalPhotoRows((current) => [...current, { id, file: null }])
  }

  function removeAdditionalImage(rowId) {
    setAdditionalPhotoRows((current) => current.filter((row) => row.id !== rowId))
  }

  async function submit(event) {
    event.preventDefault()
    await onSave({
      ...form,
      price: Number(form.price),
      stock: Number(form.stock),
      minStock: Number(form.minStock),
      discountPercentage: Number(form.discountPercentage || 0),
      additionalImageFiles: additionalPhotoRows.map((row) => row.file).filter(Boolean),
    })
  }

  return (
    <div className="seller-modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="seller-modal" role="dialog" aria-modal="true" aria-labelledby="seller-product-form-title">
        <div className="seller-modal-heading">
          <div>
            <span className="seller-modal-icon"><i className="bi bi-box-seam" aria-hidden="true" /></span>
            <div>
              <h2 id="seller-product-form-title">{product ? 'Modifier le produit' : 'Ajouter un produit'}</h2>
              <p>Présentez votre produit avec ses détails, son tarif et ses photos.</p>
            </div>
          </div>
          <button type="button" className="seller-modal-close" onClick={onClose} aria-label="Fermer la fenêtre">
            <i className="bi bi-x-lg" aria-hidden="true" />
          </button>
        </div>
        <form className="seller-form" onSubmit={submit}>
          <section className="seller-form-section" aria-labelledby="seller-product-details-heading">
            <div className="seller-form-section-heading">
              <span className="seller-form-section-number">01</span>
              <div>
                <h3 id="seller-product-details-heading">Informations du produit</h3>
                <p>Les éléments qui permettront aux clients de le trouver.</p>
              </div>
            </div>
            <div className="seller-form-grid">
              <label className="seller-field seller-field-full">
                <span>Nom du produit <b aria-hidden="true">*</b></span>
                <input name="name" value={form.name} onChange={updateField} placeholder="Ex. Tomates fraîches de saison" required autoFocus />
              </label>
              <label className="seller-field">
                <span>Catégorie <b aria-hidden="true">*</b></span>
                <select name="category" value={form.category} onChange={updateField} required>
                  <option value="">Choisir une catégorie</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>{category.name}</option>
                  ))}
                </select>
              </label>
              <label className="seller-field">
                <span>Unité de vente</span>
                <select name="unit" value={form.unit} onChange={updateField}>
                  {['kg', 'lot', 'pièce', 'sac', 'botte'].map((unit) => <option key={unit}>{unit}</option>)}
                </select>
              </label>
              {selectedCategory?.requires_approval ? (
                <div className="seller-category-review-note seller-field-full" role="status">
                  <i className="bi bi-shield-check" aria-hidden="true" />
                  <span>
                    Cette catégorie demande une validation avant publication.
                    {selectedCategory.publication_guidelines ? ` ${selectedCategory.publication_guidelines}` : ''}
                  </span>
                </div>
              ) : null}
              <label className="seller-field seller-field-full">
                <span>Description</span>
                <textarea name="description" rows="3" value={form.description} onChange={updateField} placeholder="Origine, qualité, récolte, conservation…" />
              </label>
            </div>
          </section>

          <section className="seller-form-section" aria-labelledby="seller-product-pricing-heading">
            <div className="seller-form-section-heading">
              <span className="seller-form-section-number">02</span>
              <div>
                <h3 id="seller-product-pricing-heading">Prix et disponibilité</h3>
                <p>Définissez le prix, la réduction éventuelle et le stock.</p>
              </div>
            </div>
            <div className="seller-form-grid">
              <label className="seller-field">
                <span>Prix unitaire (CDF) <b aria-hidden="true">*</b></span>
                <input name="price" type="number" min="0.01" step="50" value={form.price} onChange={updateField} placeholder="Ex. 2 500" required />
              </label>
              <label className="seller-field">
                <span>Réduction (%)</span>
                <input
                  name="discountPercentage"
                  type="number"
                  min="0"
                  max="100"
                  step="1"
                  value={form.discountPercentage ?? 0}
                  onChange={updateField}
                />
                <small>De 0 à 100 %. Utilisez 0 sans réduction.</small>
              </label>
              <label className="seller-field">
                <span>Stock disponible <b aria-hidden="true">*</b></span>
                <input name="stock" type="number" min="0" step="1" value={form.stock} onChange={updateField} placeholder="Ex. 25" required />
              </label>
              <label className="seller-field">
                <span>Seuil d’alerte</span>
                <input name="minStock" type="number" min="0" step="1" value={form.minStock} onChange={updateField} required />
                <small>Vous serez averti quand le stock atteint ce seuil.</small>
              </label>
            </div>
          </section>

          <section className="seller-form-section seller-form-section-photos" aria-labelledby="seller-product-photos-heading">
            <div className="seller-form-section-heading">
              <span className="seller-form-section-number">03</span>
              <div>
                <h3 id="seller-product-photos-heading">Photos du produit</h3>
                <p>Une image principale et des vues supplémentaires pour mieux le présenter.</p>
              </div>
            </div>
            <div className="seller-form-photo-main">
              <div className="seller-form-photo-main-preview">
                {form.imageFile ? (
                  <span className="seller-form-photo-placeholder"><i className="bi bi-image" aria-hidden="true" /></span>
                ) : form.image ? (
                  <img src={form.image} alt="Image principale actuelle du produit" />
                ) : (
                  <span className="seller-form-photo-placeholder"><i className="bi bi-camera" aria-hidden="true" /></span>
                )}
              </div>
              <label className="seller-field seller-form-photo-main-field">
                <span>Image principale</span>
                <input name="image" type="file" accept="image/*" onChange={updateImage} />
                <small>
                  {form.imageFile?.name || (form.image ? 'Choisissez une nouvelle image pour la remplacer.' : 'Choisissez la photo qui représentera le produit.')}
                </small>
              </label>
            </div>
            {Array.isArray(form.images) && form.images.length ? (
              <div className="seller-form-existing-photos">
                <span className="seller-form-subheading">Photos déjà associées <small>{form.images.length}</small></span>
                <div className="seller-product-image-list">
                  {form.images.map((image) => (
                    <img key={image.id ?? image.image} src={image.image} alt={image.alt_text || 'Photo du produit'} />
                  ))}
                </div>
              </div>
            ) : null}
            <div className="seller-additional-photos">
              <div className="seller-form-subheading-row">
                <span className="seller-form-subheading">Photos supplémentaires</span>
                <span className="seller-form-optional">Facultatif</span>
              </div>
              <div className="seller-additional-photo-list">
                {additionalPhotoRows.map((row, index) => (
                  <div className="seller-additional-photo-row" key={row.id}>
                    <span className="seller-additional-photo-index">{String(index + 1).padStart(2, '0')}</span>
                    <label className="seller-field seller-additional-photo-field">
                      <span>Photo supplémentaire {index + 1}</span>
                      <input
                        type="file"
                        accept="image/*"
                        aria-label={`Choisir la photo supplémentaire ${index + 1}`}
                        onChange={(event) => updateAdditionalImage(row.id, event.target.files?.[0] ?? null)}
                      />
                      {row.file ? <small className="seller-photo-file-name">{row.file.name}</small> : null}
                    </label>
                    {additionalPhotoRows.length > 1 ? (
                      <button
                        type="button"
                        className="seller-photo-remove"
                        onClick={() => removeAdditionalImage(row.id)}
                        disabled={isSaving}
                        aria-label={`Retirer le champ photo ${index + 1}`}
                        title="Retirer ce champ"
                      >
                        <i className="bi bi-trash3" aria-hidden="true" />
                      </button>
                    ) : <span aria-hidden="true" />}
                  </div>
                ))}
              </div>
              <button type="button" className="seller-add-photo-button" onClick={addAdditionalImage} disabled={isSaving}>
                <i className="bi bi-plus-lg" aria-hidden="true" /> Ajouter une autre photo
              </button>
              <small className="seller-photo-review-hint">
                Les photos ajoutées à un produit déjà publié seront visibles après validation.
              </small>
            </div>
          </section>

          {error ? <p className="seller-form-error seller-field-full" role="alert">{error}</p> : null}
          <div className="seller-modal-actions seller-field-full">
            <button type="button" className="seller-button seller-button-secondary" onClick={onClose}>Annuler</button>
            <button type="submit" className="seller-button seller-button-primary" disabled={isSaving}>
              <i className={`bi ${isSaving ? 'bi-arrow-repeat' : 'bi-check2'}`} aria-hidden="true" /> {isSaving ? 'Enregistrement…' : product ? 'Enregistrer les modifications' : 'Ajouter le produit'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
