import { useState } from 'react'

export default function ProductGallery({ product }) {
  const images = product.galerie?.length
    ? product.galerie
    : product.images?.length
      ? product.images
      : [product.image]
  const [activeImage, setActiveImage] = useState(images[0])

  return (
    <div className="pd-gallery">
      <div className="pd-main-image">
        <img src={activeImage} alt={product.titre} />
      </div>
      {images.length > 1 ? (
        <div className="pd-thumbnails" aria-label="Photos du produit">
          {images.map((image, index) => (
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
