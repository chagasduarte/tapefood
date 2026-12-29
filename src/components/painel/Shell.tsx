"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { chamar } from "./chamar";
import { principal } from "./estilos";
import { Pedra } from "@/components/ui/Pedra";
import { sair } from "@/lib/actions/auth";
import { meuPainel } from "@/lib/actions/loja";
import type { Loja, Produto, SituacaoCadastro } from "@/lib/types";

type Dados = { loja: Loja; produtos: Produto[]; situacaoCadastro: SituacaoCadastro };
type Painel = Dados & { mudarLoja: (parte: Partial<Loja>) => void; mudarProdutos: (f: (atual: Produto[]) => Produto[]) => void; recarregar: () => Promise<void> };

const Contexto = createContext<Painel | null>(null);

export function usePainel() {
  const valor = useContext(Contexto);
  if (!valor) throw new Error("usePainel fora do painel");
  return valor;
}

const ABAS = [
  ["/painel/pedidos", "Pedidos"],
  ["/painel/catalogo", "Cardápio"],
  ["/painel/vendas", "Vendas"],
  ["/painel/loja", "Loja"],
] as const;

function Area({ children, rota }: { children: React.ReactNode; rota: string }) {
  const [dados, setDados] = useState<Dados | null>(null);
  const [erro, setErro] = useState("");

  const carregar = useCallback(async () => {
    const r = await chamar(meuPainel);
    if (!r.ok) return setErro(r.mensagem);
    setErro("");
    setDados({ loja: r.loja, produtos: r.produtos, situacaoCadastro: r.situacaoCadastro });
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- busca inicial: o estado só muda depois da resposta
    carregar();
  }, [carregar]);

  if (!dados) {
    return (
      <main className="p-6">
        <p className="text-suave">{erro || "Carregando…"}</p>
        {erro && <button type="button" className={`${principal} mt-3`} onClick={carregar}>Tentar de novo</button>}
      </main>
    );
  }

  const painel: Painel = {
    ...dados,
    recarregar: carregar,
    mudarLoja: (parte) => setDados((d) => d && { ...d, loja: { ...d.loja, ...parte } }),
    mudarProdutos: (f) => setDados((d) => d && { ...d, produtos: f(d.produtos) }),
  };

  async function encerrar() {
    try {
      await sair();
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- recarga completa de propósito: a sessão mudou
      window.location.assign("/painel/entrar");
    } catch {
      setErro("Sem conexão: não foi possível sair.");
    }
  }

  return (
    <Contexto value={painel}>
      <header className="bg-tinta text-white">
        <div className="mx-auto max-w-5xl px-4">
          <div className="flex items-center justify-between gap-3 pt-2">
            <p className="flex min-w-0 items-center gap-2 font-titulo text-xl font-bold"><Pedra className="size-8 shrink-0" />{dados.loja.nome}</p>
            <button type="button" onClick={encerrar} className="min-h-11 text-sm font-semibold underline">Sair</button>
          </div>
          <nav className="flex gap-1 overflow-x-auto">
            {ABAS.map(([href, nome]) => (
              <Link key={href} href={href} aria-current={rota === href ? "page" : undefined}
                className="min-h-11 rounded-t-xl px-3 py-2.5 font-semibold aria-[current=page]:bg-fundo aria-[current=page]:text-tinta sm:px-4">
                {nome}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-5">
        {erro && <p role="alert" className="mb-4 rounded-xl bg-rapadura p-3">{erro}</p>}
        {dados.situacaoCadastro !== "aprovada" && (
          <p className="mb-4 rounded-xl bg-rapadura p-3">
            {dados.situacaoCadastro === "pendente"
              ? "Sua loja está aguardando aprovação. Você já pode montar o cardápio; ela aparece na vitrine depois de aprovada."
              : "Sua loja está bloqueada e não aparece na vitrine. Fale com o administrador."}
          </p>
        )}
        {children}
      </main>
    </Contexto>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  const rota = usePathname();
  return rota === "/painel/entrar" ? <>{children}</> : <Area rota={rota}>{children}</Area>;
}
