import { useState } from 'react'

const emptyProduct = {
  name: '',
  category: '',
  price: '',
  stock: '',
  minStock: 0,
  unit: 'kg',
  description: '',
}

export default function ProductFormModal({ product, categories = [], error = '', isSaving = false, onClose, onSave }) {
  const [form, setForm] = useState(() => (product ? { ...product } : { ...emptyProduct, category: categories[0]?.id ?? '' }))

  function updateField(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  async function submit(event) {
    event.preventDefault()
    await onSave({
      ...form,
      price: Number(form.price),
      stock: Number(form.stock),
      minStock: Number(form.minStock),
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
              <p>Renseignez les informations de votre article.</p>
            </div>
          </div>
          <button type="button" className="seller-modal-close" onClick={onClose} aria-label="Fermer la fenêtre">
            <i className="bi bi-x-lg" aria-hidden="true" />
          </button>
        </div>
        <form className="seller-form" onSubmit={submit}>
          <label className="seller-field seller-field-full">
            <span>Nom du produit</span>
            <input name="name" value={form.name} onChange={updateField} placeholder="Ex. Tomates fraîches" required autoFocus />
          </label>
          <label className="seller-field">
            <span>Catégorie</span>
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
          <label className="seller-field">
            <span>Prix unitaire (CDF)</span>
            <input name="price" type="number" min="0" step="50" value={form.price} onChange={updateField} placeholder="0" required />
          </label>
          <label className="seller-field">
            <span>Stock disponible</span>
            <input name="stock" type="number" min="0" step="1" value={form.stock} onChange={updateField} placeholder="0" required />
          </label>
          <label className="seller-field seller-field-full">
            <span>Seuil d’alerte de stock</span>
            <input name="minStock" type="number" min="0" step="1" value={form.minStock} onChange={updateField} required />
            <small>Une alerte s’affiche lorsque le stock atteint ce niveau.</small>
          </label>
          <label className="seller-field seller-field-full">
            <span>Description</span>
            <textarea name="description" rows="3" value={form.description} onChange={updateField} placeholder="Décrivez votre produit…" />
          </label>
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
