/** Static catalog seed. Replace these arrays with API data when the backend is ready. */
export const categories = [
  { icon: '🌱', name: 'Semences', count: '48 références' },
  { icon: '🧪', name: 'Engrais', count: '32 références' },
  { icon: '🐓', name: 'Élevage', count: '26 références' },
  { icon: '🚜', name: 'Équipements', count: '19 références' },
  { icon: '🥬', name: 'Produits frais', count: '72 références' },
  { icon: '🛡️', name: 'Phytosanitaire', count: '14 références' },
  { icon: '🌾', name: 'Céréales', count: '38 références' },
]

export const products = {
  featured: [
    { name: 'Maïs jaune, semences sélectionnées', meta: 'Semences · Sac de 5 kg', price: '18 500 FC', oldPrice: '22 000 FC', rating: '4.9', badge: 'POPULAIRE', image: 'photo-1551754655-cd27e38d2076', color: '#f4edce' },
    { name: 'Tomates fraîches de saison', meta: 'Maraîchage · Cagette 10 kg', price: '12 000 FC', rating: '4.8', badge: 'LOCAL', image: 'photo-1546094096-0df4bcaaa337', color: '#f8e9e1' },
    { name: 'Miel pur du Haut-Katanga', meta: 'Élevage · Pot de 500 g', price: '9 500 FC', rating: '5.0', image: 'photo-1587049352851-8d4e89133924', color: '#f4ecd7' },
    { name: 'Avocats frais, récolte du jour', meta: 'Fruits · Lot de 6', price: '5 000 FC', rating: '4.7', badge: 'RÉCOLTE DU JOUR', image: 'photo-1523049673857-eb18f1d7b578', color: '#eaf0df' },
  ],
  equipment: [
    { name: 'Pulvérisateur à dos 16 litres', meta: 'Équipement · Traitement', price: '38 000 FC', rating: '4.8', badge: 'EN STOCK', image: 'photo-1581578731548-c64695cc6952', color: '#e8eee5' },
    { name: 'Arrosoir renforcé 10 litres', meta: 'Irrigation · Jardin', price: '8 500 FC', rating: '4.6', image: 'photo-1558618666-fcd25c85cd64', color: '#e8eff1' },
    { name: 'Gants de travail agricoles', meta: 'Protection · Paire', price: '4 000 FC', rating: '4.8', badge: 'ESSENTIEL', image: 'photo-1584286595398-a59511e7f6e5', color: '#f0e9dc' },
    { name: 'Kit de démarrage maraîcher', meta: 'Ensemble · 5 outils', price: '52 000 FC', rating: '4.9', image: 'photo-1416879595882-3373a0480b5b', color: '#e9eddf' },
  ],
}

products.deals = [
  { ...products.featured[0], name: 'Semences de maïs hybride, 5 kg', price: '18 500 FC', oldPrice: '24 000 FC', badge: '-20 %' },
  { ...products.equipment[0], name: 'Pulvérisateur agricole 16 L', price: '38 000 FC', oldPrice: '45 000 FC', badge: '-15 %' },
  { ...products.featured[2], name: 'Miel naturel du Katanga, 500 g', price: '9 500 FC', oldPrice: '12 000 FC', badge: '-20 %' },
  { ...products.equipment[2], name: 'Gants de protection renforcés', price: '4 000 FC', oldPrice: '6 000 FC', badge: '-30 %' },
  { ...products.featured[1], name: 'Tomates fraîches, cagette 10 kg', price: '12 000 FC', oldPrice: '15 000 FC', badge: '-20 %' },
  { ...products.equipment[1], name: 'Arrosoir agricole 10 litres', price: '8 500 FC', oldPrice: '10 000 FC', badge: '-15 %' },
]
products.newArrivals = [
  { ...products.equipment[3], name: 'Kit maraîcher complet', badge: 'NOUVEAU' },
  { ...products.featured[3], name: 'Avocats frais, lot de 6', badge: 'NOUVEAU' },
  { ...products.equipment[0], name: 'Pulvérisateur dorsal 16 L', badge: 'NOUVEAU' },
  { ...products.featured[2], name: 'Miel pur, récolte récente', badge: 'NOUVEAU' },
]
