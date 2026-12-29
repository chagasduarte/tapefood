import pedra from "@/assets/pedra-da-andorinha-prato.webp";

/** Faixa baixa no azul do céu, com a Pedra da Andorinha servida num prato. */
export function Capa() {
  return (
    <div className="relative mx-[calc(50%-50vw)] bg-ceu text-white">
      <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-4 pt-2 pb-5 sm:pt-4 sm:pb-8">
        <div>
          <h1 className="font-placa text-2xl leading-snug sm:text-4xl sm:leading-snug">O que vai ser hoje em Taperuaba?</h1>
          <p className="mt-2 text-sm text-white/85 sm:text-base">Peça direto do comércio da cidade.</p>
        </div>
        <figure className="shrink-0 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element -- já vem cortada e pequena, sem passar pelo otimizador */}
          <img src={pedra.src} width={400} height={400} fetchPriority="high" alt="Pedra da Andorinha, um grande rochedo sob o céu azul"
            className="size-28 rounded-full border-[6px] border-white object-cover shadow-xl ring-1 ring-tinta/10 sm:size-44 sm:border-8" />
          <figcaption className="mt-1 text-xs text-white/85">Pedra da Andorinha</figcaption>
        </figure>
      </div>
      <div aria-hidden className="toalha h-6" />
    </div>
  );
}
