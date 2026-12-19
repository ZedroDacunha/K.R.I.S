import type { Metadata } from "next";
import type { ReactNode } from "react";

import "./globals.css";

export const metadata: Metadata = {
  title: "K.R.I.S — fichas digitais e mesas de RPG investigativo",
  description:
    "Aplicação web gratuita e não monetizada de fichas digitais e gestão de mesas para RPG investigativo paranormal. Projeto de fã não oficial; contém material gerado/assistido por inteligência artificial.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="flex min-h-screen flex-col bg-background text-foreground antialiased">
        <main className="flex-1">{children}</main>
        <footer className="border-t border-border px-4 py-6 text-center text-xs leading-relaxed text-muted-foreground">
          <p>
            K.R.I.S — nome de trabalho temporário. Projeto de fã não oficial, gratuito e sem
            monetização.
          </p>
          <p>
            Contém material gerado/assistido por inteligência artificial. Sem vínculo com autores,
            editoras ou detentores de direitos de quaisquer obras.
          </p>
        </footer>
      </body>
    </html>
  );
}
