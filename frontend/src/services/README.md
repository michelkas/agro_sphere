# Services HTTP

Les hooks de `httpService.jsx` centralisent l'appel Axios et son état React. Dans un composant, vous n'avez donc pas à réécrire `useState`, `useEffect`, `try/catch` ou `await` pour chaque requête.

## Configuration

Dans `frontend/.env`, configurez l'URL racine de l'API, préfixe Django compris :

```dotenv
VITE_API_URL=http://127.0.0.1:8000/api/
```

Redémarrez Vite après modification. Les routes données aux hooks sont relatives à cette base, par exemple `"/marketplace/categories/"`.

## Lecture automatique avec `useGet`

`useGet` lance la requête au montage, l'annule au démontage et expose `data`, `loading`, `error` ainsi que `refetch`.

```jsx
import { useGet } from "../services/httpService";

function Categories() {
  const { data, loading, error, refetch } = useGet(
    "/marketplace/categories/",
  );

  if (loading) return <p>Chargement…</p>;
  if (error) return <button onClick={refetch}>Réessayer</button>;

  const categories = data?.results ?? data ?? [];
  return categories.map((category) => (
    <p key={category.id}>{category.name}</p>
  ));
}
```

La configuration Axios est le deuxième argument. Elle peut contenir `params`, `headers`, etc. :

```jsx
const { data, loading, error } = useGet("/marketplace/articles/", {
  params: { search: "manioc", page: 1 },
});
```

## Écritures avec `usePost`, `usePut`, `usePatch` et `useDelete`

Les hooks d'écriture n'envoient rien au montage. Ils renvoient une fonction `mutate` à appeler depuis un événement. L'état `loading`, la réponse `data` et l'erreur `error` sont gérés par le hook. Une erreur est enregistrée dans `error` et n'est pas relancée : le composant n'a pas besoin de `try/catch`.

```jsx
import { useAuthenticatedPost } from "../services/httpService";

function AddToCart({ articleId }) {
  const { mutate, loading, error, data } = useAuthenticatedPost(
    "/cart/items/",
  );

  return (
    <>
      <button
        disabled={loading}
        onClick={() => mutate({ article: articleId, quantity: 1 })}
      >
        {loading ? "Ajout…" : "Ajouter au panier"}
      </button>
      {error && <p role="alert">L'ajout au panier a échoué.</p>}
      {data && <p>Article ajouté.</p>}
    </>
  );
}
```

Les signatures des hooks sont :

```js
const read = useGet(url, axiosConfig); // GET automatique, read.refetch()
const create = usePost(url, axiosConfig); // create.mutate(body, axiosConfig)
const replace = usePut(url, axiosConfig);
const update = usePatch(url, axiosConfig);
const remove = useDelete(url, axiosConfig); // remove.mutate(undefined, config)
```

Les variantes authentifiées sont `useAuthenticatedGet`, `useAuthenticatedPost`, `useAuthenticatedPut`, `useAuthenticatedPatch` et `useAuthenticatedDelete`.

## Authentification JWT

Le client authentifié (`apiAuth.jsx`) lit `access` dans `localStorage` et ajoute `Authorization: Bearer <access>`. Pour les routes de compte, utilisez les endpoints suivants :

- `POST /accounts/register/` pour créer un compte acheteur ;
- `POST /accounts/token/` pour ouvrir une session avec l'adresse e-mail et le mot de passe ;
- `GET /accounts/me/` pour lire le profil, le rôle actif et les rôles accordés.

`auth.js` gère la connexion, l'inscription, la déconnexion et le changement de rôle. Le client renouvelle automatiquement le jeton d'accès expiré avec le jeton `refresh`. Les espaces acheteur et vendeur restent protégés côté interface et côté API.

Les demandes de rôle sont envoyées à `POST /accounts/role-requests/` et examinées dans l'administration Django. Une demande affiche une échéance de traitement de 24 heures.

## En dehors d'un composant React

Pour les scripts ou modules qui ne peuvent pas appeler un hook, `httpService` et `authenticatedHttpService` fournissent les mêmes verbes sous forme de promesses et renvoient `response.data` :

```js
const categories = await httpService.get("/marketplace/categories/");
const currentUser = await authenticatedHttpService.get("/accounts/me/");
```

Ces appels impératifs rejettent leur promesse en cas d'erreur. Les clients Axios bruts `api` et `apiAuth` sont également exportés par `api.jsx` et `apiAuth.jsx` si vous avez besoin de la réponse Axios complète.
