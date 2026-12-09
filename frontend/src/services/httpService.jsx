import { useEffect, useState } from "react";
import { createApiClient } from "./api";

const EMPTY_CONFIG = Object.freeze({});

function isPlainObject(value) {
  if (value === null || typeof value !== "object") return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function areEqual(previous, next, visited = new WeakMap()) {
  if (Object.is(previous, next)) return true;

  if (Array.isArray(previous) && Array.isArray(next)) {
    if (previous.length !== next.length) return false;
    if (visited.get(previous) === next) return true;
    visited.set(previous, next);
    return previous.every((value, index) =>
      areEqual(value, next[index], visited),
    );
  }

  if (previous instanceof Date && next instanceof Date) {
    return previous.getTime() === next.getTime();
  }

  if (!isPlainObject(previous) || !isPlainObject(next)) return false;

  const previousKeys = Object.keys(previous);
  const nextKeys = Object.keys(next);
  if (previousKeys.length !== nextKeys.length) return false;
  if (visited.get(previous) === next) return true;
  visited.set(previous, next);

  return previousKeys.every(
    (key) =>
      Object.hasOwn(next, key) &&
      areEqual(previous[key], next[key], visited),
  );
}

/**
 * Lance automatiquement une requête quand l'URL, les données ou la config
 * changent. Les paramètres JSON recréés avec les mêmes valeurs restent stables.
 */
function useHttpRequest(method, url, body, config, hasBody, enabled = true) {
  const [state, setState] = useState({
    body,
    config,
    data: null,
    error: null,
    loading: true,
  });

  // Garder les références équivalentes stables évite de relancer la requête
  // quand un objet JSON est recréé à l'identique au rendu suivant.
  if (!areEqual(state.body, body) || !areEqual(state.config, config)) {
    setState((previous) => ({ ...previous, body, config }));
  }

  const stableBody = state.body;
  const stableConfig = state.config;

  useEffect(() => {
    let isActive = true;

    if (!enabled) {
      setState((previous) => ({
        ...previous,
        data: null,
        error: null,
        loading: false,
      }));

      return () => {
        isActive = false;
      };
    }

    async function sendRequest() {
      setState((previous) => ({
        ...previous,
        data: null,
        error: null,
        loading: true,
      }));

      try {
        const client = createApiClient();
        const response = hasBody
          ? await client[method](url, stableBody, stableConfig)
          : await client[method](url, stableConfig);

        if (isActive) {
          setState((previous) => ({
            ...previous,
            data: response.data,
            error: null,
            loading: false,
          }));
        }
      } catch (error) {
        if (isActive) {
          setState((previous) => ({
            ...previous,
            data: null,
            error,
            loading: false,
          }));
        }
      }
    }

    sendRequest();

    return () => {
      isActive = false;
    };
  }, [method, url, stableBody, stableConfig, hasBody, enabled]);

  return {
    data: state.data,
    responseData: state.data,
    error: state.error,
    loading: state.loading,
  };
}

// Chaque hook conserve le même fonctionnement : la requête part au chargement.
// useGet accepte aussi `{ enabled: false }` en troisième argument pour différer un GET.
/**
 * Exemple d'utilisation :
 * import { useGet } from "../services/httpService";
 *
 * function Categories() {
 *   const { data, error, loading } = useGet("/marketplace/categories/");
 *   const categories = Array.isArray(data)
 *     ? data
 *     : Array.isArray(data?.results)
 *       ? data.results
 *       : [];
 *
 *   if (loading) return <p>Chargement...</p>;
 *   if (error) return <p>Erreur : {error.message}</p>;
 *   return (
 *     <div>
 *       <h1>Catégories</h1>
 *       <ul>
 *         {categories.map((category) => (
 *           <li key={category.id}>
 *             {category.image && <img src={category.image} alt="" />}
 *             <span>{category.name}</span>
 *           </li>
 *         ))}
 *       </ul>
 *     </div>
 *   );
 * }
 *
 * La requête GET part au chargement et repart si l'URL ou la config change.
 * `data` peut être une liste directe ou une réponse paginée contenant `results`.
 *
 * Pour récupérer et afficher le détail d'un article, passe son UUID dans l'URL :
 *
 * import { useGet } from "../services/httpService";
 *
 * function ArticleDetail({ articleId }) {
 *   const { data: article, error, loading } = useGet(
 *     `/marketplace/articles/${articleId}/`,
 *   );
 *
 *   if (loading) return <p>Chargement de l'article...</p>;
 *   if (error) return <p>Erreur : {error.message}</p>;
 *   if (!article) return <p>Article introuvable.</p>;
 *
 *   return (
 *     <article>
 *       {article.image && <img src={article.image} alt={article.name} />}
 *       <h1>{article.name}</h1>
 *       <p>{article.description}</p>
 *       <p>Catégorie : {article.category_name}</p>
 *       <p>{article.discount_percentage > 0 && <del>{article.unit_price} CDF</del>} {article.discounted_price} CDF / {article.unit_measure}</p>
 *     </article>
 *   );
 * }
 *
 * Contrairement à une liste, le détail renvoie un seul objet : on affiche
 * directement ses propriétés, sans utiliser `map`.
 */
export function useGet(url, config = EMPTY_CONFIG, options = {}) {
  return useHttpRequest("get", url, undefined, config, false, options.enabled !== false);
}

/**
 * Exemple d'utilisation :
 * import { usePost } from "../services/httpService";
 *
 * function CreateCategory() {
 *   const { responseData, error, loading } = usePost(
 *     "/my-endpoint/",
 *     { name: "Maïs" },
 *   );
 *   const categories = Array.isArray(responseData)
 *     ? responseData
 *     : responseData
 *       ? [responseData]
 *       : [];
 *
 *   if (loading) return <p>Enregistrement...</p>;
 *   if (error) return <p>Erreur : {error.message}</p>;
 *   return (
 *     <div>
 *       <h1>Catégorie créée</h1>
 *       <ul>
 *         {categories.map((category, index) => (
 *           <li key={category.id ?? index}>{category.name}</li>
 *         ))}
 *       </ul>
 *     </div>
 *   );
 * }
 *
 * Remplace `/my-endpoint/` par ta route POST. La requête part automatiquement
 * au chargement du composant et si l'URL, les données ou la config changent.
 * La réponse peut être un objet unique ou une liste ; l'exemple convertit
 * l'objet en liste avant de l'afficher avec `map`.
 */
export function usePost(url, data, config = EMPTY_CONFIG) {
  return useHttpRequest("post", url, data, config, true);
}

/**
 * Exemple d'utilisation :
 * import { usePut } from "../services/httpService";
 *
 * function ReplaceCategory() {
 *   const { responseData, error, loading } = usePut(
 *     "/my-endpoint/1/",
 *     { name: "Sorgho" },
 *   );
 *   const categories = Array.isArray(responseData)
 *     ? responseData
 *     : responseData
 *       ? [responseData]
 *       : [];
 *
 *   if (loading) return <p>Mise à jour...</p>;
 *   if (error) return <p>Erreur : {error.message}</p>;
 *   return (
 *     <div>
 *       <h1>Catégorie mise à jour</h1>
 *       <ul>
 *         {categories.map((category, index) => (
 *           <li key={category.id ?? index}>{category.name}</li>
 *         ))}
 *       </ul>
 *     </div>
 *   );
 * }
 *
 * Remplace l'URL par ta route PUT. La requête part au chargement et si l'URL,
 * les données ou la config changent.
 */
export function usePut(url, data, config = EMPTY_CONFIG) {
  return useHttpRequest("put", url, data, config, true);
}

/**
 * Exemple d'utilisation :
 * import { useDelete } from "../services/httpService";
 *
 * function RemoveCategory() {
 *   const { responseData, error, loading } = useDelete("/my-endpoint/1/");
 *   const categories = Array.isArray(responseData)
 *     ? responseData
 *     : responseData
 *       ? [responseData]
 *       : [];
 *
 *   if (loading) return <p>Suppression...</p>;
 *   if (error) return <p>Erreur : {error.message}</p>;
 *   return (
 *     <div>
 *       <h1>Suppression terminée</h1>
 *       {categories.length > 0 ? (
 *         <ul>
 *           {categories.map((category, index) => (
 *             <li key={category.id ?? index}>{category.name}</li>
 *           ))}
 *         </ul>
 *       ) : (
 *         <p>L'API n'a pas renvoyé de contenu après la suppression.</p>
 *       )}
 *     </div>
 *   );
 * }
 *
 * Remplace l'URL par ta route DELETE. La requête part au chargement et si
 * l'URL ou la config change. Une API peut répondre sans contenu (HTTP 204),
 * auquel cas `responseData` vaut null.
 */
export function useDelete(url, config = EMPTY_CONFIG) {
  return useHttpRequest("delete", url, undefined, config, false);
}

/**
 * Exemple d'utilisation :
 * import { usePatch } from "../services/httpService";
 *
 * function UpdateCategoryName() {
 *   const { responseData, error, loading } = usePatch(
 *     "/my-endpoint/1/",
 *     { name: "Riz" },
 *   );
 *   const categories = Array.isArray(responseData)
 *     ? responseData
 *     : responseData
 *       ? [responseData]
 *       : [];
 *
 *   if (loading) return <p>Mise à jour...</p>;
 *   if (error) return <p>Erreur : {error.message}</p>;
 *   return (
 *     <div>
 *       <h1>Catégorie mise à jour</h1>
 *       <ul>
 *         {categories.map((category, index) => (
 *           <li key={category.id ?? index}>{category.name}</li>
 *         ))}
 *       </ul>
 *     </div>
 *   );
 * }
 *
 * Remplace l'URL par ta route PATCH. La requête part au chargement et si l'URL,
 * les données ou la config changent.
 */
export function usePatch(url, data, config = EMPTY_CONFIG) {
  return useHttpRequest("patch", url, data, config, true);
}

// L'import par défaut reste le hook GET.
export default useGet;
