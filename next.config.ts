import type { NextConfig } from "next";

/**
 * Configuração mínima do K.R.I.S.
 * Projeto clean-room: sem imagens, fontes ou otimizações externas de terceiros.
 */
const nextConfig: NextConfig = {
  /**
   * Em desenvolvimento o Next bloqueia requisições cross-origin para
   * `/_next/*` (responde 403 "Unauthorized"). O preview deste workspace roda
   * atrás de um proxy `https://<porta>-<sandbox>.e2b.app`, cujo host não é
   * `localhost` — sem liberar essa origem, os chunks JS não carregam, a página
   * não hidrata e o `<form>` de login faz submit nativo (a página recarrega e
   * os campos somem). Só afeta `next dev`; produção e impressão não mudam.
   */
  allowedDevOrigins: ["*.e2b.app"],
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "X-DNS-Prefetch-Control", value: "on" },
        ],
      },
    ];
  },
};

export default nextConfig;
