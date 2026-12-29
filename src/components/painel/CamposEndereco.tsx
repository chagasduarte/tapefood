"use client";
import { useRef, useState } from "react";
import { campo } from "./estilos";
import { buscarCep, mascaraCep, soDigitos } from "@/lib/cep";
import type { EnderecoLoja } from "@/lib/types";

export const ENDERECO_VAZIO: EnderecoLoja = { cep: "", rua: "", numero: "", complemento: "", bairro: "", cidade: "", uf: "" };

export function CamposEndereco({ valor, aoMudar, obrigatorio = true }: {
  valor: EnderecoLoja;
  /** recebe uma função, para a resposta do CEP não apagar o que foi digitado enquanto ela vinha */
  aoMudar: (mudar: (atual: EnderecoLoja) => EnderecoLoja) => void;
  obrigatorio?: boolean;
}) {
  const [aviso, setAviso] = useState("");
  const consulta = useRef<AbortController | null>(null);
  const numero = useRef<HTMLInputElement>(null);
  const rua = useRef<HTMLInputElement>(null);

  async function mudarCep(texto: string) {
    const cep = soDigitos(texto);
    if (cep === valor.cep) return;
    consulta.current?.abort();
    aoMudar((e) => ({ ...e, cep }));
    if (cep.length < 8) return setAviso("");

    const atual = (consulta.current = new AbortController());
    setAviso("Buscando o endereço…");
    try {
      const achado = await buscarCep(cep, atual.signal);
      if (atual.signal.aborted) return;
      if (!achado) return setAviso("CEP não encontrado. Confira o número ou preencha o endereço.");
      // cidade com CEP único não traz rua nem bairro: mantém o que já houver
      aoMudar((e) => ({ ...e, ...achado, rua: achado.rua, bairro: achado.bairro }));
      setAviso(achado.rua ? "Endereço encontrado. Informe o número." : `CEP de ${achado.cidade}. Informe a rua, o número e o bairro.`);
      (achado.rua ? numero : rua).current?.focus();
    } catch {
      if (!atual.signal.aborted) setAviso("Não foi possível consultar o CEP agora. Preencha o endereço.");
    }
  }

  const entrada = (chave: Exclude<keyof EnderecoLoja, "cep">, rotulo: string, extra: React.InputHTMLAttributes<HTMLInputElement> & { ref?: React.Ref<HTMLInputElement> } = {}) => (
    <label className="block font-semibold">
      {rotulo}
      <input value={valor[chave]} onChange={(e) => { const v = e.target.value; aoMudar((a) => ({ ...a, [chave]: v })); }}
        required={obrigatorio && chave !== "complemento"} maxLength={80} className={campo} {...extra} />
    </label>
  );

  return (
    <div className="space-y-3">
      <label className="block font-semibold">
        CEP
        <input value={mascaraCep(valor.cep)} onChange={(e) => mudarCep(e.target.value)} required={obrigatorio} inputMode="numeric" autoComplete="postal-code"
          placeholder="00000-000" pattern="\d{5}-\d{3}" title="CEP com 8 números" className={campo} />
      </label>
      <p role="status" className="text-sm text-suave">{aviso}</p>
      {entrada("rua", "Rua", { ref: rua, autoComplete: "address-line1" })}
      <div className="flex gap-3">
        <div className="w-28">{entrada("numero", "Número", { ref: numero, placeholder: "ou S/N", maxLength: 10 })}</div>
        <div className="flex-1">{entrada("complemento", "Complemento", { maxLength: 40 })}</div>
      </div>
      {entrada("bairro", "Bairro", { maxLength: 60 })}
      <div className="flex gap-3">
        <div className="flex-1">{entrada("cidade", "Cidade", { maxLength: 60 })}</div>
        <div className="w-20">{entrada("uf", "UF", { maxLength: 2, pattern: "[A-Za-z]{2}", style: { textTransform: "uppercase" } })}</div>
      </div>
    </div>
  );
}
