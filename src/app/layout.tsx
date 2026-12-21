import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import { ShellApp } from "@/components/layout/ShellApp";
import "./globals.css";

const corpo = Inter({ subsets: ["latin"], display: "swap", variable: "--font-corpo", fallback: ["Arial", "sans-serif"] });
const titulo = Space_Grotesk({ subsets: ["latin"], display: "swap", variable: "--font-titulo", fallback: ["Arial", "sans-serif"] });
const mono = JetBrains_Mono({ subsets: ["latin"], display: "swap", variable: "--font-jetbrains", fallback: ["ui-monospace", "monospace"] });

export const metadata: Metadata = {
  applicationName: "K.R.I.S",
  title: "K.R.I.S — fichas digitais e mesas de RPG investigativo",
  description: "Aplicação web gratuita e não monetizada de fichas digitais e gestão de mesas para RPG investigativo paranormal. Projeto de fã não oficial; contém material gerado/assistido por inteligência artificial.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0b0b0d" };

export const metadata: Metadata = {
  applicationName: "K.R.I.S",
  title: "K.R.I.S — fichas digitais e mesas de RPG investigativo",
  description: "Aplicação web gratuita e não monetizada de fichas digitais e gestão de mesas para RPG investigativo paranormal. Projeto de fã não oficial; contém material gerado/assistido por inteligência artificial.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0b0b0d" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className={`${corpo.variable} ${titulo.variable} ${mono.variable} bg-background text-foreground antialiased`}>
        <ShellApp>{children}</ShellApp>
      </body>
    </html>
  );
}
