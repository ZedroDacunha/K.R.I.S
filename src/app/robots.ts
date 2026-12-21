import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/agentes/",
        "/campanhas/",
        "/escudo/",
        "/portrait/",
        "/compartilhado/",
        "/auth/",
        "/redefinir-senha",
      ],
    },
  };
}
