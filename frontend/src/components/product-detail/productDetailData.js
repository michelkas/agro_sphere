export const referenceProduct = {
  titre: 'Brocoli',
  categorie: 'Légumes',
  prix: 2500,
  image: 'https://images.unsplash.com/photo-1584270354949-c26b0d5b4a0c?auto=format&fit=crop&w=1200&q=85',
  galerie: [
    'https://images.unsplash.com/photo-1584270354949-c26b0d5b4a0c?auto=format&fit=crop&w=1200&q=85',
    'https://images.unsplash.com/photo-1459411621453-7b03977f4bfc?auto=format&fit=crop&w=1200&q=85',
    'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=1200&q=85',
  ],
  note: 4.8,
  avis: 126,
}

export const relatedProducts = [
  {
    titre: 'Tomates fraîches',
    categorie: 'Fruits & légumes',
    prix: 2200,
    image: 'https://images.unsplash.com/photo-1546094096-0df4bcaaa337?auto=format&fit=crop&w=650&q=80',
    note: 5,
  },
  {
    titre: 'Concombres',
    categorie: 'Récolte locale',
    prix: 1500,
    image: 'https://images.unsplash.com/photo-1449300079323-02e209d9d3a6?auto=format&fit=crop&w=650&q=80',
    note: 4.8,
  },
  {
    titre: 'Aubergines',
    categorie: 'Récolte locale',
    prix: 2500,
    image: 'https://images.unsplash.com/photo-1650171298050-4f6f97573f29?auto=format&fit=crop&w=650&q=80',
    note: 4.8,
  },
  {
    titre: 'Chou-fleur',
    categorie: 'Fruits & légumes',
    prix: 2500,
    image: 'https://images.unsplash.com/photo-1568584711271-6c929fb49d9b?auto=format&fit=crop&w=650&q=80',
    note: 4.8,
  },
]

export const productFormats = [
  { label: '500 g', multiplicateur: 1 },
  { label: '1 kg', multiplicateur: 1.9 },
  { label: '2 kg', multiplicateur: 3.6 },
  { label: '5 kg', multiplicateur: 8.5 },
]

export const formatPrix = (prix) => new Intl.NumberFormat('fr-CD').format(prix)


