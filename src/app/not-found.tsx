import type { Metadata } from "next";

export const metadata: Metadata = { title: "Página não encontrada | TapeFoods" };

// O Next carrega esta página junto com todas as outras: o jogo fica num quadro para o código dele só baixar aqui.
export default function NaoEncontrada() {
  return <iframe src="/offline.html?perdida" title="Não encontramos essa página" className="fixed inset-0 z-50 h-dvh w-full border-0" />;
}
