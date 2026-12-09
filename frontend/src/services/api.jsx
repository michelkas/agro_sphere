import axios from "axios";

const API_URL = (import.meta.env.VITE_API_URL ?? "").trim().replace(/\/+$/, "");

/**
 * Crée un client Axios pour l'API. Laisser Axios définir Content-Type permet
 * notamment au navigateur d'ajouter la bonne boundary pour un FormData.
 */
export const createApiClient = () =>
  axios.create({
    baseURL: API_URL || undefined,
    headers: {
      Accept: "application/json",
    },
  });

const api = createApiClient();

export default api;
