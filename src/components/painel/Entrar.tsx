"use client";
import { useState } from "react";
import { CamposEndereco, ENDERECO_VAZIO } from "./CamposEndereco";
import { mensagemDe } from "./chamar";
import { campo, principal } from "./estilos";
import Link from "next/link";
import { Pedra } from "@/components/ui/Pedra";
import { cadastrarLoja, entrar } from "@/lib/actions/auth";
import type { Categoria } from "@/lib/types";

const CATEGORIAS: Categoria[] = ["Lanches", "Pizza", "Marmita", "Açaí e sorvete", "Doces", "Bebidas"];

export function Entrar() {
  const [criando, setCriando] = useState(false);
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [endereco, setEndereco] = useState(ENDERECO_VAZIO);

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const texto = (nome: string) => String(f.get(nome) ?? "").trim();
    setErro("");
    setEnviando(true);
    try {
      const senha = String(f.get("senha") ?? "");
      const r = criando
        ? await cadastrarLoja({
            email: texto("email"),
            senha,
            loja: { nome: texto("nome"), descricao: texto("descricao"), categoria: texto("categoria") as Categoria, whatsapp: texto("whatsapp").replace(/\D/g, ""), endereco: { ...endereco, uf: endereco.uf.toUpperCase() } },
          })
        : await entrar(texto("email"), senha);
      if (!r.ok) {
        setErro(mensagemDe(r));
        return setEnviando(false);
      }
      // navegação completa: a sessão acabou de mudar
      window.location.assign("papel" in r && r.papel === "admin" ? "/admin" : "/painel/pedidos");
    } catch {
      setErro("Sem conexão com o servidor. Tente de novo.");
      setEnviando(false);
    }
  }

  const entrada = (name: string, rotulo: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="block font-semibold">
      {rotulo}
      <input name={name} required className={campo} {...extra} />
    </label>
  );

  return (
    <>
    <header className="bg-ceu text-white">
      <div className="mx-auto max-w-sm px-6 py-2">
        <Link href="/" className="inline-flex min-h-11 items-center gap-2 font-placa text-2xl text-rapadura"><Pedra className="size-9" />TapeFoods</Link>
      </div>
      <div aria-hidden className="toalha h-6" />
    </header>
    <main className="mx-auto w-full max-w-sm p-6">
      <h1 className="font-titulo text-3xl font-extrabold">{criando ? "Cadastrar minha loja" : "Painel da loja"}</h1>
      <form key={String(criando)} onSubmit={enviar} className="mt-5 space-y-3">
        {entrada("email", "E-mail", { type: "email", autoComplete: "username" })}
        {entrada("senha", criando ? "Senha (8 caracteres ou mais)" : "Senha", { type: "password", autoComplete: criando ? "new-password" : "current-password", minLength: criando ? 8 : undefined })}
        {criando && (
          <>
            {entrada("nome", "Nome da loja", { maxLength: 60 })}
            {entrada("descricao", "Descrição curta", { maxLength: 120 })}
            <label className="block font-semibold">
              Categoria
              <select name="categoria" required className={campo}>{CATEGORIAS.map((c) => <option key={c}>{c}</option>)}</select>
            </label>
            {entrada("whatsapp", "WhatsApp (55 + DDD + número)", { inputMode: "tel" })}
            <fieldset>
              <legend className="mb-2 font-titulo text-xl font-bold">Endereço da loja</legend>
              <p className="mb-3 text-sm text-suave">Este endereço aparece para os clientes. Se você vende de casa, saiba que ele ficará visível.</p>
              <CamposEndereco valor={endereco} aoMudar={setEndereco} />
            </fieldset>
          </>
        )}
        {erro && <p role="alert" className="rounded-xl bg-rapadura p-3">{erro}</p>}
        <button type="submit" disabled={enviando} className={`${principal} w-full disabled:opacity-60`}>{criando ? "Criar conta" : "Entrar"}</button>
      </form>
      <button type="button" onClick={() => { setCriando(!criando); setErro(""); }} className="mt-4 min-h-11 font-semibold underline">
        {criando ? "Já tenho conta" : "Cadastrar minha loja"}
      </button>
    </main>
    </>
  );
}
