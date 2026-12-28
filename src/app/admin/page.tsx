import type { Metadata } from "next";
import { Admin } from "@/components/painel/Admin";

export const metadata: Metadata = { title: "Administração | TapeFoods", robots: { index: false } };

export default function PaginaAdmin() {
  return <Admin />;
}
