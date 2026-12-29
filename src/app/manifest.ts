import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "TapeFoods",
    short_name: "TapeFoods",
    description: "Peça direto do comércio da sua cidade.",
    lang: "pt-BR",
    start_url: "/",
    display: "standalone",
    background_color: "#f4f2ee",
    theme_color: "#1d4a7a",
    icons: [
      { src: "/icones/192.png", sizes: "192x192", type: "image/png" },
      { src: "/icones/512.png", sizes: "512x512", type: "image/png" },
      { src: "/icones/mascara.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [{ name: "Painel da loja", url: "/painel/pedidos" }],
  };
}
