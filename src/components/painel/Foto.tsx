"use client";
import { Camera } from "lucide-react";
import { useState } from "react";

const LADO = 1600;

/** Foto de celular costuma passar de 5 MB: reduz no aparelho antes de enviar. Se não der, vai a original. */
async function reduzir(arquivo: File): Promise<Blob> {
  try {
    const imagem = await createImageBitmap(arquivo, { imageOrientation: "from-image" });
    const escala = Math.min(1, LADO / Math.max(imagem.width, imagem.height));
    if (escala === 1 && arquivo.size <= 1_000_000) return arquivo;
    const tela = document.createElement("canvas");
    tela.width = Math.round(imagem.width * escala);
    tela.height = Math.round(imagem.height * escala);
    const contexto = tela.getContext("2d")!;
    contexto.fillStyle = "#fff"; // JPEG não tem transparência
    contexto.fillRect(0, 0, tela.width, tela.height);
    contexto.drawImage(imagem, 0, 0, tela.width, tela.height);
    const menor = await new Promise<Blob | null>((ok) => tela.toBlob(ok, "image/jpeg", 0.85));
    return menor ?? arquivo;
  } catch {
    return arquivo;
  }
}

/** Envia a imagem e devolve o caminho dela. A foto só vale depois de salvar o formulário. */
export function CampoFoto({ url, rotulo, aoMudar, aoEnviar }: { url?: string; rotulo: string; aoMudar: (url: string) => void; aoEnviar?: (enviando: boolean) => void }) {
  const [estado, setEstado] = useState("");
  const [ocupado, setOcupado] = useState(false);

  async function enviar(arquivo: File) {
    setEstado("Enviando…");
    setOcupado(true);
    aoEnviar?.(true);
    try {
      const corpo = new FormData();
      corpo.set("foto", await reduzir(arquivo), "foto");
      const resposta = await fetch("/api/painel/fotos", { method: "POST", body: corpo });
      const r = await resposta.json();
      if (r.ok) {
        aoMudar(r.url);
        setEstado("");
      } else {
        setEstado(resposta.status === 413 ? "A foto precisa ter até 5 MB." : (r.mensagem ?? "Use uma foto JPEG, PNG ou WebP."));
      }
    } catch {
      setEstado("Não foi possível enviar a foto.");
    }
    setOcupado(false);
    aoEnviar?.(false);
  }

  return (
    <div>
      <p className="font-semibold">{rotulo}</p>
      <div className="mt-1 flex items-center gap-3">
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element -- já vem reduzida e em WebP do servidor
          <img src={url} alt="" className="size-24 shrink-0 rounded-xl object-cover" />
        ) : null}
        <div className={`flex ${url ? "flex-col items-start" : "w-full"} gap-1`}>
          <label className={`flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-full border-2 border-dashed border-urucum px-5 font-semibold text-urucum has-focus-visible:outline-3 has-focus-visible:outline-urucum has-disabled:opacity-50 ${url ? "" : "w-full"}`}>
            <Camera size={20} aria-hidden />
            {ocupado ? "Enviando…" : url ? "Trocar foto" : "Adicionar foto"}
            <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={ocupado} aria-label={url ? `Trocar ${rotulo}` : `Adicionar ${rotulo}`}
              onChange={(e) => { const f = e.target.files?.[0]; if (f) enviar(f); e.target.value = ""; }} />
          </label>
          {url && <button type="button" onClick={() => aoMudar("")} className="min-h-11 px-2 text-sm font-semibold underline">Remover foto</button>}
        </div>
      </div>
      <p role="status" className="text-sm">{ocupado ? "" : estado}</p>
    </div>
  );
}
