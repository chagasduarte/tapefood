"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { mensagemDe } from "./chamar";
import { principal, secundario } from "./estilos";
import { definirSituacao, listarCadastros } from "@/lib/actions/admin";
import { sair } from "@/lib/actions/auth";
import type { CadastroAdmin } from "@/lib/types";

export function Admin() {
  const [cadastros, setCadastros] = useState<CadastroAdmin[] | null>(null);
  const [erro, setErro] = useState("");
  const [semAcesso, setSemAcesso] = useState(false);

  const carregar = useCallback(async () => {
    try {
      const r = await listarCadastros();
      if (r.ok) return setCadastros(r.cadastros);
      if (r.erro === "NAO_AUTENTICADO") return setSemAcesso(true);
      setErro(mensagemDe(r));
    } catch {
      setErro("Sem conexão com o servidor.");
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- busca inicial: o estado só muda depois da resposta
    carregar();
  }, [carregar]);

  async function mudar(slug: string, situacao: "aprovada" | "bloqueada") {
    setErro("");
    try {
      const r = await definirSituacao(slug, situacao);
      if (!r.ok) setErro(mensagemDe(r));
      await carregar();
    } catch {
      setErro("Sem conexão com o servidor.");
    }
  }

  async function encerrar() {
    await sair();
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- recarga completa de propósito: a sessão mudou
    window.location.assign("/painel/entrar");
  }

  if (semAcesso) {
    return (
      <main className="mx-auto max-w-xl p-6">
        <h1 className="font-titulo text-3xl font-extrabold">Área do administrador</h1>
        <p className="mt-2 text-suave">Entre com a conta de administrador.</p>
        <Link href="/painel/entrar" className={`${principal} mt-4 inline-flex items-center`}>Entrar</Link>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-2xl p-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-titulo text-2xl font-extrabold">Lojas cadastradas</h1>
        <button type="button" className="min-h-11 font-semibold underline" onClick={encerrar}>Sair</button>
      </div>
      {erro && <p role="alert" className="mt-3 rounded-xl bg-rapadura p-3">{erro}</p>}
      {!cadastros && !erro && <p className="mt-3 text-suave">Carregando…</p>}
      <ul className="mt-4 space-y-3">
        {cadastros?.map((c) => (
          <li key={c.slug} className="rounded-2xl border border-linha bg-white p-4">
            <h2 className="font-semibold">{c.nome}</h2>
            <p className="text-sm text-suave">{c.categoria}, WhatsApp {c.whatsapp}</p>
            <p className="break-all text-sm text-suave">{c.email ?? "sem conta"}</p>
            <p className="mt-1 text-sm font-semibold">Situação: {c.situacaoCadastro}</p>
            <div className="mt-2 flex gap-2">
              {c.situacaoCadastro !== "aprovada" && <button type="button" className={secundario} onClick={() => mudar(c.slug, "aprovada")}>Aprovar</button>}
              {c.situacaoCadastro !== "bloqueada" && <button type="button" className={secundario} onClick={() => mudar(c.slug, "bloqueada")}>Bloquear</button>}
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
