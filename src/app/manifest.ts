import type { MetadataRoute } from "next";

const COR_TEMA = "hsl(222 20% 5%)";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "K.R.I.S — Fichas e Mesa de RPG",
    short_name: "K.R.I.S",
    description:
      "Fichas interativas, rolagem de dados, escudo do mestre e overlay para streaming (projeto de fã não oficial e gratuito).",
    lang: "pt-BR",
    start_url: "/agentes",
    scope: "/",
    display: "standalone",
    background_color: COR_TEMA,
    theme_color: COR_TEMA,
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}
