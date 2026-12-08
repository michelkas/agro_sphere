import catalogue from '../../data/products.js'

const categories = ['Légumes', 'Fruits', 'Céréales', 'Tubercules', 'Légumes', 'Fruits']

export const initialProducts = catalogue.slice(0, 6).map((product, index) => ({
  id: `product-${index + 1}`,
  reference: `AGR-${String(321 + index).padStart(4, '0')}`,
  name: product.titre,
  category: categories[index],
  price: product.prix,
  stock: [84, 26, 11, 42, 7, 19][index],
  minStock: 12,
  unit: index === 2 ? 'kg' : 'lot',
  image: product.image,
  updatedAt: index < 2 ? 'Aujourd’hui' : 'Hier',
}))

export const initialOrders = [
  {
    id: 'CMD-2048',
    customer: 'Mireille Kabeya',
    initials: 'MK',
    date: 'Aujourd’hui, 09:42',
    itemCount: 3,
    total: 84500,
    status: 'À confirmer',
    payment: 'Payé',
    items: ['Tomates fraîches × 2', 'Avocats mûrs à point × 1'],
  },
  {
    id: 'CMD-2047',
    customer: 'Patrick Ilunga',
    initials: 'PI',
    date: 'Aujourd’hui, 08:16',
    itemCount: 2,
    total: 52000,
    status: 'En préparation',
    payment: 'Payé',
    items: ['Maïs jaune local × 2'],
  },
  {
    id: 'CMD-2046',
    customer: 'Sarah Mbuyi',
    initials: 'SM',
    date: 'Hier, 16:28',
    itemCount: 4,
    total: 118000,
    status: 'Expédiée',
    payment: 'Payé',
    items: ['Pommes de terre × 2', 'Haricots rouges × 1', 'Oignons frais × 1'],
  },
  {
    id: 'CMD-2045',
    customer: 'Jean-Pierre Kanku',
    initials: 'JK',
    date: 'Hier, 13:04',
    itemCount: 1,
    total: 24500,
    status: 'Livrée',
    payment: 'Payé',
    items: ['Mangues fraîches × 1'],
  },
  {
    id: 'CMD-2044',
    customer: 'Aline Tshibanda',
    initials: 'AT',
    date: '6 déc., 11:50',
    itemCount: 2,
    total: 67000,
    status: 'Annulée',
    payment: 'Remboursé',
    items: ['Manioc frais × 1', 'Piments rouges × 1'],
  },
]

export const revenueSeries = {
  week: [
    { label: 'Lun.', value: 320000 },
    { label: 'Mar.', value: 460000 },
    { label: 'Mer.', value: 385000 },
    { label: 'Jeu.', value: 590000 },
    { label: 'Ven.', value: 515000 },
    { label: 'Sam.', value: 720000 },
    { label: 'Dim.', value: 610000 },
  ],
  month: [
    { label: '1–5', value: 980000 },
    { label: '6–10', value: 1240000 },
    { label: '11–15', value: 1120000 },
    { label: '16–20', value: 1560000 },
    { label: '21–25', value: 1390000 },
    { label: '26–30', value: 1830000 },
  ],
  year: [
    { label: 'Juil.', value: 3900000 },
    { label: 'Août', value: 4250000 },
    { label: 'Sept.', value: 3980000 },
    { label: 'Oct.', value: 4720000 },
    { label: 'Nov.', value: 5140000 },
    { label: 'Déc.', value: 5920000 },
  ],
}

export const topProducts = initialProducts.slice(0, 4).map((product, index) => ({
  ...product,
  sold: [148, 126, 94, 72][index],
  revenue: [592000, 504000, 376000, 288000][index],
}))

export const orderStatusSummary = [
  { label: 'À confirmer', count: 8, color: 'amber' },
  { label: 'En préparation', count: 12, color: 'blue' },
  { label: 'Expédiées', count: 19, color: 'violet' },
  { label: 'Livrées', count: 89, color: 'green' },
]

export const reportCategories = [
  { label: 'Légumes frais', share: 38, amount: 1311000, color: 'green' },
  { label: 'Fruits de saison', share: 27, amount: 931500, color: 'lime' },
  { label: 'Céréales', share: 21, amount: 724500, color: 'amber' },
  { label: 'Autres produits', share: 14, amount: 483000, color: 'blue' },
]

export const initialSellerSettings = {
  owner: 'Jean Mukendi',
  store: 'Ferme Mukendi',
  email: 'jean.mukendi@agrosphere.cd',
  phone: '+243 812 345 678',
  location: 'Lubumbashi, Haut-Katanga',
  address: 'Route Kasenga, quartier Golf',
}
