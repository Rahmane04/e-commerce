import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

const nextConfig: NextConfig = {
  images: {
    // En local, Laravel tourne sur localhost : Next refuse par défaut de
    // récupérer une image sur une adresse privée (protection SSRF).
    // Autorisé uniquement en développement, jamais en production.
    dangerouslyAllowLocalIP: isDev,
    remotePatterns: [
      // Images de développement (seeder picsum, stockage local Laravel) : jamais en production.
      ...(isDev
        ? [
            { protocol: "https" as const, hostname: "picsum.photos" },
            { protocol: "http" as const, hostname: "localhost", port: "8000", pathname: "/storage/**" },
          ]
        : []),
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: "/scmnltzx/**",
      },
    ],
  },
  // En-têtes de sécurité sur toutes les pages.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // Interdit d'afficher le site dans une iframe d'un autre site (clickjacking sur l'admin).
          { key: "X-Frame-Options", value: "DENY" },
          // Le navigateur ne devine pas le type d'un fichier : il suit le Content-Type.
          { key: "X-Content-Type-Options", value: "nosniff" },
          // Les sites externes ne reçoivent que le domaine d'origine, pas l'URL complète.
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // Caméra, micro et géolocalisation désactivés : le site n'en a pas besoin.
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
