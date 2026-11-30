import type { Metadata, Viewport } from "next";
import { Oswald, Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { SessionProvider } from 'next-auth/react';

const oswald = Oswald({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "A Ordem no Cárcere — Pré-Lançamento & Google Forms",
  description: "Estúdio de capa profissional (1600×400) e criador oficial no Google Forms para o pré-lançamento do livro A Ordem no Cárcere, de Maiquel Mendes.",
  openGraph: {
    title: "A Ordem no Cárcere — Pré-Lançamento & Google Forms",
    description: "Estúdio de capa profissional (1600×400) e criador oficial no Google Forms para o pré-lançamento do livro A Ordem no Cárcere, de Maiquel Mendes.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${oswald.variable} ${plusJakartaSans.variable} ${jetbrainsMono.variable} scroll-smooth`}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className="min-h-screen bg-[#0B0C0E] text-[#F3F4F6] antialiased selection:bg-[#D99B26]/30 selection:text-white">
        <SessionProvider>{children}</SessionProvider>
      </body>
    </html>
  );
}