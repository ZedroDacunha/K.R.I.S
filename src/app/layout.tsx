import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import { ShellApp } from "@/components/layout/ShellApp";

import "./globals.css";

const COR_TEMA = "hsl(222 20% 5%)";

export const metadata: Metadata = {
  applicationName: "K.R.I.S",
  title: "K.R.I.S — fichas digitais e mesas de RPG investigativo",
  description:
    "Aplicação web gratuita e não monetizada de fichas digitais e gestão de mesas para RPG investigativo paranormal. Projeto de fã não oficial; contém material gerado/assistido por inteligência artificial.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: COR_TEMA,
};

/**
 * Layout raiz: delega cabeçalho, seletor de tema e rodapé com os avisos
 * obrigatórios ao ShellApp, mantendo lang="pt-BR".
 * O manifest é injetado automaticamente pelo arquivo src/app/manifest.ts.
 */
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="bg-background text-foreground antialiased">
        <ShellApp>{children}</ShellApp>
      </body>
    </html>
  );
}
