import grande from "@/assets/pedra-da-andorinha.webp";
import pequena from "@/assets/pedra-da-andorinha-760.webp";

/**
 * A Pedra da Andorinha, símbolo da cidade. No celular o título fica no céu, acima da foto;
 * em telas largas, à esquerda da pedra. Em nenhum dos dois ela é coberta.
 */
export function Capa() {
  return (
    <div className="relative mx-[calc(50%-50vw)] bg-ceu text-white sm:h-[clamp(28rem,34vw,38rem)]">
      <div className="relative z-10 mx-auto max-w-4xl px-4 pt-6 sm:pt-12">
        <h1 className="font-titulo text-3xl font-extrabold leading-tight drop-shadow-md sm:max-w-64 sm:text-4xl">Peça direto do comércio da cidade</h1>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element -- já vem nos dois tamanhos usados, sem passar pelo otimizador */}
      <img src={grande.src} srcSet={`${pequena.src} 760w, ${grande.src} 1360w`} sizes="100vw" fetchPriority="high"
        alt="Pedra da Andorinha: um grande rochedo sobre a caatinga, sob o céu azul"
        className="ceu-funde -mt-6 aspect-[4/3] w-full object-cover sm:absolute sm:inset-0 sm:mt-0 sm:aspect-auto sm:h-full sm:object-[50%_32%]" />
      <p className="absolute right-3 bottom-9 z-10 rounded-full bg-tinta/70 px-3 py-1 text-xs font-semibold">Pedra da Andorinha</p>
    </div>
  );
}
