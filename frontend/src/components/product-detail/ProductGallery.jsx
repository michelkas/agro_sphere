import { useState } from 'react'

export default function ProductGallery({ product }) {
  const images = product.galerie?.length
    ? product.galerie
    : product.images?.length
      ? product.images
      : [product.image]
  const availableImages = images.filter(Boolean)
  const [activeImage, setActiveImage] = useState(availableImages[0])

  return (
    <div className="pd-gallery">
      <div className="pd-main-image">
        {activeImage ? (
          <img src={activeImage} alt={product.titre} />
        ) : (
          <div className="pd-image-placeholder" role="img" aria-label={`Image non disponible pour ${product.titre}`}>
            <i className="bi bi-image" aria-hidden="true" />
            <span>Image non disponible</span>
          </div>
        )}
      </div>
      {availableImages.length > 1 ? (
        <div className="pd-thumbnails" aria-label="Photos du produit">
          {availableImages.map((image, index) => (
            <button
              type="button"
              key={`${image}-${index}`}
              className={activeImage === image ? 'is-active' : ''}
              onClick={() => setActiveImage(image)}
              aria-label={`Afficher la photo ${index + 1} de ${product.titre}`}
              aria-pressed={activeImage === image}
            >
              <img src={image} alt="" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}
