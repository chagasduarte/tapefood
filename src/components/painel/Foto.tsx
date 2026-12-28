"use client";
import { useState } from "react";

/** Envia a imagem e devolve o caminho dela. A foto só vale depois de salvar o formulário. */
export function CampoFoto({ url, rotulo, aoMudar, aoEnviar }: { url?: string; rotulo: string; aoMudar: (url: string) => void; aoEnviar?: (enviando: boolean) => void }) {
  const [estado, setEstado] = useState("");

  async function enviar(arquivo: File) {
    setEstado("Enviando…");
    aoEnviar?.(true);
    try {
      const corpo = new FormData();
      corpo.set("foto", arquivo);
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
    aoEnviar?.(false);
  }

  return (
    <div>
      <label className="block font-semibold">
        {rotulo}
        <input type="file" accept="image/jpeg,image/png,image/webp" className="mt-1 block w-full text-sm font-normal"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) enviar(f); e.target.value = ""; }} />
      </label>
      <p role="status" className="text-sm">{estado}</p>
      {url && (
        <div className="mt-2 flex items-end gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element -- já vem reduzida e em WebP do servidor */}
          <img src={url} alt="" className="size-24 rounded-xl object-cover" />
          <button type="button" onClick={() => aoMudar("")} className="min-h-11 text-sm font-semibold underline">Remover foto</button>
        </div>
      )}
    </div>
  );
}
