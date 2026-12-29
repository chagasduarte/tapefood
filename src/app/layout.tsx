import type { Metadata, Viewport } from "next";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/figtree";
import "@fontsource/alfa-slab-one";
import "./globals.css";
import { RegistrarSW } from "@/components/RegistrarSW";

export const metadata: Metadata = {
  title: "TapeFoods",
  description: "Peça direto do comércio da sua cidade.",
  icons: { icon: [{ url: "/icones/icone.svg", type: "image/svg+xml" }, { url: "/icones/192.png", sizes: "192x192", type: "image/png" }], apple: "/icones/apple.png" },
  appleWebApp: { capable: true, title: "TapeFoods" },
};

export const viewport: Viewport = { themeColor: "#1d4a7a" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="flex min-h-dvh flex-col antialiased">{children}<RegistrarSW /></body>
    </html>
  );
}
