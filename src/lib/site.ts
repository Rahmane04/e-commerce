/** Nom de la marque, affiché dans les titres, l'aperçu des liens partagés et l'admin. */
export const SITE_NAME = "Lingère Bi By Dié Dié";

/**
 * URL publique du site (métadonnées, image d'aperçu WhatsApp/Instagram, sitemap).
 * Priorité à NEXT_PUBLIC_SITE_URL ; sinon le domaine de production Vercel ;
 * en local, localhost. Pas de domaine codé en dur qui n'existe pas encore.
 */
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000");
