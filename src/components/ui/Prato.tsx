import { CakeSlice, CookingPot, CupSoda, Hamburger, IceCreamBowl, Pizza } from "lucide-react";
import type { Loja } from "@/lib/types";

const ICONES = { Lanches: Hamburger, Pizza, Marmita: CookingPot, "Açaí e sorvete": IceCreamBowl, Doces: CakeSlice, Bebidas: CupSoda };

/** Prato redondo com a foto da loja ou, sem foto, o desenho da categoria na cor dela. */
export function Prato({ loja, fechada }: { loja: Loja; fechada?: boolean }) {
  if (loja.fotoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- já vem reduzida e em WebP do servidor
      <img src={loja.fotoUrl} alt="" loading="lazy" className={`size-20 shrink-0 rounded-full object-cover ${fechada ? "grayscale" : ""}`} />
    );
  }
  const Icone = ICONES[loja.categoria];
  return (
    <span aria-hidden className="grid size-20 shrink-0 place-items-center rounded-full border border-linha bg-fundo">
      <span className="grid size-15 place-items-center rounded-full border border-linha bg-white" style={{ color: fechada ? "var(--color-suave)" : loja.cor }}>
        <Icone size={30} strokeWidth={1.75} />
      </span>
    </span>
  );
}
