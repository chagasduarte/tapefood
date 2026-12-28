import type { Metadata, Viewport } from "next";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/figtree";
import "./globals.css";

export const metadata: Metadata = {
  title: "TapeFoods",
  description: "Peça direto do comércio da sua cidade.",
};

export const viewport: Viewport = { themeColor: "#ffc933" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="flex min-h-dvh flex-col antialiased">{children}</body>
    </html>
  );
}
