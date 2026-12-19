import type { Metadata } from "next";
import type { ReactNode } from "react";

import { ShellApp } from "@/components/layout/ShellApp";

import "./globals.css";

export const metadata: Metadata = {
  title: "K.R.I.S — fichas digitais e mesas de RPG investigativo",
  description:
    "Aplicação web gratuita e não monetizada de fichas digitais e gestão de mesas para RPG investigativo paranormal. Projeto de fã não oficial; contém material gerado/assistido por inteligência artificial.",
};

/**
 * Layout raiz: delega cabeçalho, seletor de tema e rodapé com os avisos
 * obrigatórios ao `ShellApp` (componente de cliente), mantendo `lang="pt-BR"`.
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
