import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Cinzel, EB_Garamond, Inter, JetBrains_Mono } from "next/font/google";

import { ShellApp } from "@/components/layout/ShellApp";

import "./globals.css";

// Corpo editorial: serifa de livro (EB Garamond) para leitura de ficha.
const corpo = EB_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-corpo",
  fallback: ["Georgia", "Times New Roman", "serif"],
});

// Títulos de capítulo/dossiê: Cinzel.
const titulo = Cinzel({
  subsets: ["latin"],
  weight: ["600", "700"],
  display: "swap",
  variable: "--font-titulo",
  fallback: ["Georgia", "Times New Roman", "serif"],
});

// Interface (badges, inputs, botões miúdos): sans limpa para tamanhos pequenos.
const interface_ = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-ui",
  fallback: ["Arial", "sans-serif"],
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-jetbrains",
  fallback: ["ui-monospace", "monospace"],
});

export const metadata: Metadata = {
  applicationName: "K.R.I.S",
  title: "K.R.I.S — fichas digitais e mesas de RPG investigativo",
  description:
    "Aplicação web gratuita e não monetizada de fichas digitais e gestão de mesas para RPG investigativo paranormal. Projeto de fã não oficial; contém material gerado/assistido por inteligência artificial.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0b0b0d",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body
        className={`${corpo.variable} ${titulo.variable} ${interface_.variable} ${mono.variable} bg-background text-foreground antialiased`}
      >
        <ShellApp>{children}</ShellApp>
      </body>
    </html>
  );
}
