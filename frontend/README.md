# AgroSphère — frontend

Vitrine responsive React pour une place de marché dédiée à l’agriculture et à l’élevage. Le catalogue visible est fourni par des données de démonstration, prévues pour être remplacées par les réponses de votre backend.

## Démarrage

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

Modifiez les URL dans `.env.local`, puis redémarrez Vite après toute modification de configuration. Le fichier `.env.local` est ignoré par Git. Le modèle partageable est `.env.example`.

## Configuration API

Dans `src/services/api.js`, `request()` centralise `fetch`, les erreurs HTTP, JSON et les réponses `204`. `apiConfig` rassemble les endpoints et méthodes pour le catalogue, les catégories et la météo. Pour connecter le backend, indiquez sa base publique et le chemin/méthode de chaque ressource dans `.env.local` :

```env
VITE_API_BASE_URL=http://localhost:8000/api
```

Les endpoints et méthodes sont configurés dans `apiConfig` au début de `src/services/api.js`. Modifiez-y simplement le chemin et la méthode (`GET`, `POST`, `PUT`, `PATCH` ou `DELETE`) pour chaque ressource. Exemple d’appel depuis un composant ou un hook :

```js
import { api } from './services/api.js'

const catalog = await api.catalog()
const result = await api.weather(undefined, { signal: abortController.signal })
await api.catalog({ name: 'Nouvel article' }, { method: 'POST' })
```

Pour les nouvelles ressources, ajoutez une entrée dans `apiConfig` et une fonction dans `api`. Le fichier `.env.local` ne contient que la base URL. Passez les entêtes ou `signal` comme second argument. Les paramètres d’une requête `GET` doivent être ajoutés à l’URL par l’appelant; les corps JSON sont envoyés pour les méthodes autres que `GET` et `HEAD`.

### Sécurité des variables

Vite embarque toute variable préfixée par `VITE_` dans le code livré au navigateur. Utilisez ces variables uniquement pour des informations publiques, comme l’URL de l’API. Ne mettez jamais de mot de passe, clé secrète, jeton privé ou identifiant de base de données dans `.env.local` côté frontend : les secrets doivent rester dans la configuration du backend. Le serveur doit aussi contrôler les autorisations et valider les données reçues.

## Composants

- `src/App.jsx` assemble les sections, gère le formulaire d’inscription de démonstration, et fournit les produits initiaux à `ProductSection`.
- `src/components/Header.jsx` affiche la marque, la navigation responsive, la recherche et les raccourcis compte/panier. La recherche est visuelle; reliez son état à l’API catalogue.
- `src/components/Hero.jsx` affiche la présentation principale et la carte « Station météo ». Les valeurs météo sont volontairement des emplacements vides, prêts à être remplacés avec `api.weather()`.
- `src/components/Categories.jsx` affiche les filières depuis `src/data/catalog.js`.
- `src/components/PromoGrid.jsx` affiche les mises en avant saisonnières et les entrées vers les conseils.
- `src/components/Collections.jsx` affiche les raccourcis visuels vers les univers maraîchage, élevage, outils et terroir.
- `src/components/ProductSection.jsx` reçoit `title`, `eyebrow` et `items`; ses options `countdown` et `feature` activent le compte à rebours et la tuile vedette.
- `src/components/BestSellers.jsx` met en avant cinq produits classés.
- `src/components/BenefitsApp.jsx` regroupe les engagements, la promotion de l’application et un emplacement QR code.
- `src/components/Community.jsx` contient témoignage, inscription newsletter et statistiques de la place de marché.
- `src/components/Footer.jsx` contient la navigation complète, le service client et les moyens de paiement.
- `src/data/catalog.js` contient les catégories et catalogues fictifs; remplacez ces constantes par les réponses backend.
- `src/services/api.js` centralise les URL, méthodes et requêtes HTTP.
- `src/App.css` définit la mise en page et les styles responsive; `src/index.css` contient les styles globaux.

## Adapter les données backend

Dans `App.jsx`, récupérez les tableaux depuis `api.catalog()` et transmettez-les à `ProductSection`. Chaque produit attendu possède `name`, `meta`, `price`, `rating`, `image` et `color`; `badge` et `oldPrice` sont facultatifs. L’image utilise actuellement un identifiant Unsplash dans les données de démonstration. Remplacez-le par le champ image de votre backend et ajustez `ProductSection` à votre format de réponse.

La carte météo est une interface préparée, pas une station météo déjà connectée : choisissez le format de réponse de votre backend, appelez `api.weather()` et affichez ses valeurs dans `Hero`.

## Commandes

- `npm run dev` : serveur de développement.
- `npm run build` : compilation de production.
- `npm run lint` : vérification ESLint.
- `npm run preview` : aperçu de la compilation.
