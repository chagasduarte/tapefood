import { Minus, Plus } from "lucide-react";

export function Contador({ valor, min = 1, rotulo, aoMudar }: { valor: number; min?: number; rotulo: string; aoMudar: (v: number) => void }) {
  const botao = "grid size-11 place-items-center rounded-full disabled:opacity-30";
  return (
    <div className="flex items-center rounded-full border border-linha">
      <button type="button" className={botao} disabled={valor <= min} onClick={() => aoMudar(valor - 1)} aria-label={`Diminuir ${rotulo}`}>
        <Minus size={18} />
      </button>
      <span className="w-6 text-center font-semibold tabular-nums" aria-live="polite">{valor}</span>
      <button type="button" className={botao} disabled={valor >= 99} onClick={() => aoMudar(valor + 1)} aria-label={`Aumentar ${rotulo}`}>
        <Plus size={18} />
      </button>
    </div>
  );
}
