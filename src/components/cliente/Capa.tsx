import { Pedra } from "@/components/ui/Pedra";

/** O céu, a Pedra da Andorinha e a mesa posta. A busca vem logo depois, apoiada na toalha. */
export function Capa() {
  return (
    <div className="mx-[calc(50%-50vw)] bg-ceu text-white">
      <div className="mx-auto flex max-w-4xl items-end justify-between gap-3 px-4 pt-3 sm:gap-10 sm:pt-4">
        <div className="pb-6 sm:pb-14">
          <h1 className="font-placa text-[1.625rem] leading-tight text-balance sm:text-5xl sm:leading-tight">O que vai ser hoje em Taperuaba?</h1>
          <p className="mt-2 text-sm text-white/85 sm:mt-3 sm:text-lg">Peça direto do comércio da cidade.</p>
        </div>
        <Pedra tamanho="grande" className="w-[calc(100vw-13.5rem)] max-w-44 shrink-0 sm:w-88 sm:max-w-none" />
      </div>
      <div aria-hidden className="toalha h-12" />
    </div>
  );
}
