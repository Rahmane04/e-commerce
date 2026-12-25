import { getAuthToken, clearAuthToken } from "@/infrastructure/auth/auth-token";

/**
 * Sur Vercel en production, l'absence de NEXT_PUBLIC_API_URL fait échouer le build
 * au lieu de livrer un site qui appelle localhost en silence.
 * En local et sur les aperçus, repli sur l'API de développement.
 */
function resolveApiUrl(): string {
  const url = process.env.NEXT_PUBLIC_API_URL;
  if (url) return url;
  if (process.env.VERCEL_ENV === "production") {
    throw new Error("NEXT_PUBLIC_API_URL est absente : définissez-la dans Vercel (Production) puis redéployez.");
  }
  return "http://localhost:8000/api";
}

export const API_URL = resolveApiUrl();

/**
 * Délai maximum d'un appel à l'API. Sans lui, un backend qui ne répond plus
 * (serveur en panne ou en cours de redémarrage) bloque les pages indéfiniment
 * au lieu d'afficher la page d'erreur.
 */
const API_TIMEOUT_MS = 30_000;

/** fetch avec délai maximum ; un dépassement devient une ApiError lisible (504). */
async function fetchWithTimeout(url: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(url, { ...init, signal: init.signal ?? AbortSignal.timeout(API_TIMEOUT_MS) });
  } catch (err) {
    if (err instanceof DOMException && err.name === "TimeoutError") {
      throw new ApiError("Le serveur ne répond pas pour le moment. Réessayez dans quelques instants.", 504);
    }
    throw err;
  }
}

export class ApiError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
    this.name = "ApiError";
  }
}

/** Requête authentifiée : attache le Bearer token pour les routes admin protégées. */
export async function authedFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const token = getAuthToken();
  // Pour un fichier (FormData), le navigateur doit fixer lui-même le Content-Type
  // (avec la frontière multipart) : on ne le force donc pas.
  const isFormData = typeof FormData !== "undefined" && init.body instanceof FormData;

  const res = await fetchWithTimeout(`${API_URL}${path}`, {
    ...init,
    headers: {
      Accept: "application/json",
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
    cache: "no-store",
  });

  if (!res.ok) {
    if (res.status === 401 && typeof window !== "undefined") {
      clearAuthToken();
      window.location.href = "/admin/login";
    }
    const body = await res.json().catch(() => null);
    throw new Error(body?.message ?? `Erreur API (${res.status}) sur ${path}`);
  }

  return res;
}

/** Requête publique : sans token d'authentification (ex: création de commande, consultation catalogue). */
export async function publicFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const res = await fetchWithTimeout(`${API_URL}${path}`, {
    ...init,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      ...init.headers,
    },
    cache: "no-store",
  });

  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new ApiError(body?.message ?? `Erreur API (${res.status}) sur ${path}`, res.status);
  }

  return res;
}

export async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await authedFetch(path, init);
  return res.json();
}
