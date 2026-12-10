import { createApiClient } from "./api";

/**
 * Client Axios pour les routes qui demandent une authentification JWT.
 * Avant chaque requête, il lit le jeton `access` dans localStorage et, s'il
 * existe, l'envoie dans l'en-tête `Authorization` au format `Bearer <jeton>`.
 * Sans jeton (ou si localStorage est inaccessible), la requête part sans cet
 * en-tête.
 *
 * Exemple après une connexion réussie :
 * localStorage.setItem("access", accessToken);
 *
 * Exemple de lecture d'une route protégée :
 * import apiAuth from "./apiAuth";
 *
 * async function getCurrentUser() {
 *   const response = await apiAuth.get("/accounts/me/");
 *   return response.data;
 * }
 *
 * À la déconnexion, supprimer le jeton :
 * localStorage.removeItem("access");
 */
const apiAuth = createApiClient();
let refreshInFlight = null;

// L'intercepteur s'exécute juste avant chaque requête faite avec apiAuth.
apiAuth.interceptors.request.use((config) => {
  let token = null;

  try {
    token = globalThis.localStorage?.getItem("access") ?? null;
  } catch {
    // Continue sans authentification si le stockage n'est pas accessible.
  }

  if (token) {
    // Axios peut fournir ses propres headers ou un objet JavaScript ordinaire.
    if (typeof config.headers?.set === "function") {
      config.headers.set("Authorization", `Bearer ${token}`);
    } else {
      config.headers = config.headers ?? {};
      config.headers.Authorization = `Bearer ${token}`;
    }
  }

  return config;
});

apiAuth.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error?.config;
    if (error?.response?.status !== 401 || !config || config._retried || config.url?.includes("/accounts/token/")) {
      return Promise.reject(error);
    }

    let refresh;
    try {
      refresh = globalThis.localStorage?.getItem("refresh") ?? null;
    } catch {
      return Promise.reject(error);
    }
    if (!refresh) return Promise.reject(error);

    config._retried = true;
    try {
      if (!refreshInFlight) {
        refreshInFlight = createApiClient()
          .post("/accounts/token/refresh/", { refresh })
          .then(({ data }) => {
            globalThis.localStorage?.setItem("access", data.access);
            return data.access;
          })
          .finally(() => {
            refreshInFlight = null;
          });
      }
      const access = await refreshInFlight;
      if (typeof config.headers?.set === "function") {
        config.headers.set("Authorization", `Bearer ${access}`);
      } else {
        config.headers = { ...config.headers, Authorization: `Bearer ${access}` };
      }
      return apiAuth(config);
    } catch (refreshError) {
      try {
        globalThis.localStorage?.removeItem("access");
        globalThis.localStorage?.removeItem("refresh");
      } catch {
        // Ignore storage errors; the request still fails closed.
      }
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("agro-auth-change", { detail: null }));
      }
      return Promise.reject(refreshError);
    }
  },
);

// Exporter ce client pour l'utiliser dans les appels nécessitant le JWT.
export default apiAuth;

