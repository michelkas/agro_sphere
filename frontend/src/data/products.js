const noms = [
  'Maïs jaune local', 'Tomates fraîches', 'Avocats mûrs à point', 'Pommes de terre',
  'Haricots rouges', 'Oignons frais', 'Aubergines locales', 'Poivrons verts',
  'Riz local', 'Manioc frais', 'Patates douces', 'Arachides grillées',
  'Bananes plantain', 'Ananas sucré', 'Mangues fraîches', 'Épinards du marché',
  'Carottes fraîches', 'Choux verts', 'Courges locales', 'Piments rouges',
]

const images = [
  'https://images.unsplash.com/photo-1551754655-cd27e38d2076?auto=format&fit=crop&w=700&q=80',
  'https://images.unsplash.com/photo-1546094096-0df4bcaaa337?auto=format&fit=crop&w=700&q=80',
  'https://images.unsplash.com/photo-1523049673857-eb18f1d7b578?auto=format&fit=crop&w=700&q=80',
  'https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&w=700&q=80',
  'https://images.unsplash.com/photo-1567892737950-30c4db37cd89?auto=format&fit=crop&w=700&q=80',
  'https://images.unsplash.com/photo-1534939561126-855b8675edd7?auto=format&fit=crop&w=700&q=80',
  'https://images.unsplash.com/photo-1650171298050-4f6f97573f29?auto=format&fit=crop&w=700&q=80',
  'https://images.unsplash.com/photo-1563565375-f3fdfdbefa83?auto=format&fit=crop&w=700&q=80',
  'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=700&q=80',
  'https://images.unsplash.com/photo-1596097635121-14b63b7a0c3c?auto=format&fit=crop&w=700&q=80',
  'https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&w=700&q=80',
  'https://images.unsplash.com/photo-1567892737950-30c4db37cd89?auto=format&fit=crop&w=700&q=80',
  'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=700&q=80',
  'https://images.unsplash.com/photo-1550258987-190a2d41a8ba?auto=format&fit=crop&w=700&q=80',
  'https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&w=700&q=80',
  'https://images.unsplash.com/photo-1576045057995-568f588f82fb?auto=format&fit=crop&w=700&q=80',
  'https://images.unsplash.com/photo-1445282768818-728615cc910a?auto=format&fit=crop&w=700&q=80',
  'https://images.unsplash.com/photo-1594282486552-05b4d80fbb9f?auto=format&fit=crop&w=700&q=80',
  'https://images.unsplash.com/photo-1570586437263-ab629fccc818?auto=format&fit=crop&w=700&q=80',
  'https://images.unsplash.com/photo-1588252303782-cb80119abd6d?auto=format&fit=crop&w=700&q=80',
]

const produits = noms.map((titre, index) => ({
  titre,
  prix: 1200 + (index * 375) % 4300,
  ancienPrix: index % 3 === 0 ? 1800 + (index * 375) % 4300 : null,
  image: images[index],
  categorie: ['Récolte locale', 'Fruits & légumes', 'Sélection du marché'][index % 3],
  note: Number((4.2 + (index % 8) / 10).toFixed(1)),
  avis: 8 + index * 3,
  images: [images[index]],
}))

export default produits
