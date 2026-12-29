"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { esvaziar, substituir, totais, useCarrinho } from "@/lib/carrinho";
import { reais } from "@/lib/formato";
import { situacao } from "@/lib/horario";
import { criarPedido } from "@/lib/services/pedidos";
import { useAgora } from "@/lib/useAgora";
import { useMontado } from "@/lib/useMontado";
import type { Carrinho, ErroPedido, Loja } from "@/lib/types";

/** "1.234,50" -> 123450; texto inválido -> NaN */
const centavos = (v: string) => (/^\d+([.,]\d{1,2})?$/.test(v.trim()) ? Math.round(Number(v.trim().replace(",", ".")) * 100) : NaN);

const esquema = z
  .object({
    nome: z.string().trim().min(2, "Informe seu nome"),
    telefone: z.string().refine((v) => /^\d{10,11}$/.test(v.replace(/\D/g, "")), "Informe o telefone com DDD"),
    tipo: z.enum(["entrega", "retirada"]),
    bairro: z.string(),
    rua: z.string().trim(),
    numero: z.string().trim(),
    referencia: z.string().trim(),
    forma: z.enum(["pix", "cartao", "dinheiro"]),
    troco: z.string(),
  })
  .superRefine((d, ctx) => {
    const falta = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
    if (d.tipo === "entrega") {
      if (!d.bairro) falta("bairro", "Escolha o bairro");
      if (!d.rua) falta("rua", "Informe a rua");
      if (!d.numero) falta("numero", "Informe o número ou S/N");
    }
    if (d.forma === "dinheiro" && d.troco.trim() && Number.isNaN(centavos(d.troco))) falta("troco", "Use só números, como 50 ou 50,00");
  });

// getRandomValues funciona também em http; a chave dá acesso ao pedido, então precisa ser imprevisível
const novaChave = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");

const MENSAGEM: Record<Exclude<ErroPedido, "PRECO_MUDOU">, string> = {
  LOJA_FECHADA: "A loja está fechada agora. Sua sacola fica guardada.",
  ITEM_INDISPONIVEL: "Um item da sacola esgotou ou não tem essa quantidade. Volte à sacola e diminua ou remova o item.",
  OPCAO_INVALIDA: "Um adicional da sacola mudou. Remova o item e escolha de novo.",
  BAIRRO_NAO_ATENDIDO: "A loja não entrega nesse bairro. Escolha outro ou retire na loja.",
  DADOS_INVALIDOS: "Confira os dados do pedido e tente de novo.",
  MUITAS_TENTATIVAS: "Muitas tentativas seguidas. Espere alguns minutos.",
};

type Dados = z.infer<typeof esquema>;

const campo = "mt-1 h-12 w-full rounded-xl border border-linha bg-white px-3 font-normal aria-invalid:border-erro";
const opcao = "flex min-h-12 items-center gap-3 rounded-xl border border-linha bg-white px-4 has-checked:border-urucum";

const NOME_FORMA = { pix: "Pix direto para a loja", cartao: "Cartão na maquininha", dinheiro: "Dinheiro" };

function Erro({ texto }: { texto?: string }) {
  return texto ? <span role="alert" className="mt-1 block text-sm font-normal text-erro">{texto}</span> : null;
}

export function Checkout({ lojas }: { lojas: Loja[] }) {
  const carrinho = useCarrinho();
  const montado = useMontado();
  const router = useRouter();
  const [enviado, setEnviado] = useState("");

  if (!montado || enviado) return <p className="pt-8 text-suave">Carregando…</p>;

  const loja = lojas.find((l) => l.slug === carrinho?.lojaSlug);
  if (!carrinho || !loja) {
    return (
      <div className="pt-8">
        <h1 className="font-titulo text-3xl font-extrabold">Sua sacola está vazia</h1>
        <Link href="/" className="mt-4 inline-flex min-h-12 items-center rounded-full bg-urucum px-6 font-semibold text-white">Ver lojas</Link>
      </div>
    );
  }

  return (
    <Formulario
      key={loja.slug}
      loja={loja}
      carrinho={carrinho}
      aoConcluir={(id) => {
        setEnviado(id);
        esvaziar();
        router.replace(`/pedido/${id}`);
      }}
    />
  );
}

function Formulario({ loja, carrinho, aoConcluir }: { loja: Loja; carrinho: Carrinho; aoConcluir: (pedidoId: string) => void }) {
  const agora = useAgora();
  const [aviso, setAviso] = useState("");
  // mesmo conteúdo reenviado usa a mesma chave (evita duplicar); conteúdo diferente, chave nova
  const [chaves] = useState(() => new Map<string, string>());
  /** taxa informada pelo servidor quando a da tela estava desatualizada */
  const [taxaNova, setTaxaNova] = useState<{ bairro: string; taxa: number } | null>(null);
  const taxaDoBairro = (nome: string) => (taxaNova?.bairro === nome ? taxaNova.taxa : loja.taxasPorBairro.find((t) => t.bairro === nome)?.taxa);

  const { register, handleSubmit, control, setError, formState: { errors, isSubmitting } } = useForm<Dados>({
    resolver: zodResolver(esquema),
    defaultValues: { nome: "", telefone: "", tipo: loja.aceitaEntrega ? "entrega" : "retirada", bairro: "", rua: "", numero: "", referencia: "", forma: loja.formasPagamento[0], troco: "" },
  });
  const [tipo, bairro, forma] = useWatch({ control, name: ["tipo", "bairro", "forma"] });

  const { subtotal } = totais(carrinho);
  const taxa = tipo === "entrega" ? taxaDoBairro(bairro) : 0;
  const total = subtotal + (taxa ?? 0);
  const status = agora ? situacao(loja, agora) : null;

  async function enviar(d: Dados) {
    setAviso("");
    const taxaEntrega = d.tipo === "entrega" ? (taxaDoBairro(d.bairro) ?? 0) : 0;
    const totalEsperado = subtotal + taxaEntrega;
    const trocoPara = d.forma === "dinheiro" && d.troco.trim() ? centavos(d.troco) : null;
    if (trocoPara !== null && trocoPara < totalEsperado) {
      return setError("troco", { message: `O valor precisa ser pelo menos ${reais(totalEsperado)}` }, { shouldFocus: true });
    }

    const pedido = {
      lojaSlug: loja.slug,
      cliente: { nome: d.nome, telefone: d.telefone.replace(/\D/g, "") },
      entrega: d.tipo === "retirada" ? ({ tipo: "retirada" } as const) : ({ tipo: "entrega", endereco: { rua: d.rua, numero: d.numero, bairro: d.bairro, referencia: d.referencia } } as const),
      pagamento: { forma: d.forma, trocoPara },
      itens: carrinho.itens.map(({ produtoId, opcaoIds, quantidade, observacao }) => ({ produtoId, opcaoIds, quantidade, observacao })),
      totalEsperado,
    };
    const conteudo = JSON.stringify(pedido);
    const chaveIdempotencia = chaves.get(conteudo) ?? novaChave();
    chaves.set(conteudo, chaveIdempotencia);

    let resultado;
    try {
      resultado = await criarPedido({ ...pedido, chaveIdempotencia });
    } catch {
      return setAviso("Não foi possível enviar o pedido. Confira a conexão e tente de novo.");
    }

    if (resultado.ok) return aoConcluir(resultado.pedidoId);
    if (resultado.erro === "PRECO_MUDOU") {
      substituir({ ...carrinho, itens: resultado.itens.map((item, n) => ({ ...item, id: carrinho.itens[n].id })) });
      if (d.tipo === "entrega") setTaxaNova({ bairro: d.bairro, taxa: resultado.taxaEntrega });
      return setAviso(`Os preços mudaram. O novo total é ${reais(resultado.total)}. Toque em “Fazer pedido” para confirmar.`);
    }
    setAviso(MENSAGEM[resultado.erro]);
  }

  const entrada = (nome: "nome" | "telefone" | "rua" | "numero" | "referencia", rotulo: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="block font-semibold">
      {rotulo}
      <input {...register(nome)} {...extra} aria-invalid={!!errors[nome]} className={campo} />
      <Erro texto={errors[nome]?.message} />
    </label>
  );

  return (
    <form onSubmit={handleSubmit(enviar)} noValidate className="mx-auto max-w-xl space-y-6 pt-6">
      <div>
        <h1 className="font-titulo text-3xl font-extrabold">Finalizar pedido</h1>
        <Link href="/carrinho" className="inline-block py-2 font-semibold underline">{carrinho.lojaNome}: voltar à sacola</Link>
      </div>

      <div className="space-y-3">
        {entrada("nome", "Seu nome", { maxLength: 80, autoComplete: "name" })}
        {entrada("telefone", "Telefone com DDD", { type: "tel", inputMode: "tel", autoComplete: "tel-national" })}
      </div>

      <fieldset className="space-y-3">
        <legend className="mb-2 font-titulo text-xl font-bold">Como receber</legend>
        {loja.aceitaEntrega && <label className={opcao}><input type="radio" value="entrega" {...register("tipo")} className="size-5 accent-urucum" /> Entregar no meu endereço</label>}
        {loja.aceitaRetirada && <label className={opcao}><input type="radio" value="retirada" {...register("tipo")} className="size-5 accent-urucum" /> Retirar na loja</label>}
        {tipo === "retirada" ? (
          <p className="text-suave">Retire em {loja.endereco}.</p>
        ) : (
          <>
            <label className="block font-semibold">
              Bairro
              <select {...register("bairro")} aria-invalid={!!errors.bairro} className={campo}>
                <option value="">Escolha o bairro</option>
                {loja.taxasPorBairro.map((t) => <option key={t.bairro} value={t.bairro}>{t.bairro} ({reais(t.taxa)})</option>)}
              </select>
              <Erro texto={errors.bairro?.message} />
            </label>
            {entrada("rua", "Rua", { maxLength: 120, autoComplete: "address-line1" })}
            {entrada("numero", "Número", { maxLength: 20 })}
            {entrada("referencia", "Ponto de referência (opcional)", { maxLength: 140 })}
          </>
        )}
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="mb-2 font-titulo text-xl font-bold">Pagamento</legend>
        {loja.formasPagamento.map((f) => (
          <label key={f} className={opcao}><input type="radio" value={f} {...register("forma")} className="size-5 accent-urucum" /> {NOME_FORMA[f]}</label>
        ))}
        {forma === "dinheiro" && (
          <label className="block font-semibold">
            Troco para quanto? (deixe vazio se não precisar)
            <input {...register("troco")} inputMode="decimal" aria-invalid={!!errors.troco} className={campo} />
            <Erro texto={errors.troco?.message} />
          </label>
        )}
      </fieldset>

      <dl className="space-y-1 border-t border-linha pt-4 tabular-nums">
        <div className="flex justify-between"><dt>Subtotal</dt><dd>{reais(subtotal)}</dd></div>
        <div className="flex justify-between"><dt>Entrega</dt><dd>{taxa === undefined ? "Escolha o bairro" : reais(taxa)}</dd></div>
        <div className="flex justify-between text-lg font-bold"><dt>Total</dt><dd>{reais(total)}</dd></div>
      </dl>

      {aviso && <p role="alert" className="rounded-xl bg-rapadura p-4">{aviso}</p>}
      <button type="submit" disabled={!status?.aberta || isSubmitting} className="min-h-12 w-full rounded-full bg-urucum font-semibold text-white disabled:bg-linha disabled:text-suave">
        {status && !status.aberta ? `Loja fechada. ${status.texto}` : "Fazer pedido"}
      </button>
    </form>
  );
}
