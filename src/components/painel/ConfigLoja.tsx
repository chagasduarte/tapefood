"use client";
import { useState } from "react";
import { usePainel } from "./Shell";
import { campo, deCentavos, paraCentavos, principal, secundario } from "./estilos";
import { CamposEndereco, ENDERECO_VAZIO } from "./CamposEndereco";
import { chamar } from "./chamar";
import { CampoFoto } from "./Foto";
import { pausarLoja, salvarLoja } from "@/lib/actions/loja";
import { situacao } from "@/lib/horario";
import { useAgora } from "@/lib/useAgora";
import type { FormaPagamento, Loja } from "@/lib/types";

const DIAS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
const FORMAS: [FormaPagamento, string][] = [["pix", "Pix"], ["cartao", "Cartão na maquininha"], ["dinheiro", "Dinheiro"]];
const SEM_PRAZO = "9999-12-31T00:00:00.000Z";

const hhmm = (min: number) => `${String(Math.floor(min / 60) % 24).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
const minutos = (v: string) => Number(v.slice(0, 2)) * 60 + Number(v.slice(3, 5));
const daquiA = (min: number) => new Date(Date.now() + min * 60_000).toISOString();

function Pausa({ loja }: { loja: Loja }) {
  const agora = useAgora();
  const status = agora ? situacao(loja, agora) : null;
  const pausada = !!(agora && loja.pausadaAte && agora < new Date(loja.pausadaAte));
  const { mudarLoja } = usePainel();
  const [erro, setErro] = useState("");
  async function pausar(ate: string | null) {
    const r = await chamar(() => pausarLoja(ate));
    if (!r.ok) return setErro(r.mensagem);
    setErro("");
    mudarLoja({ pausadaAte: r.pausadaAte });
  }
  return (
    <section className="rounded-2xl border border-linha bg-white p-4">
      {erro && <p role="alert" className="mb-2 rounded-xl bg-rapadura p-3">{erro}</p>}
      <p className={`font-semibold ${status?.aberta ? "text-aberta" : ""}`}>{status?.texto ?? "\u00a0"}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {pausada ? (
          <button type="button" className={principal} onClick={() => pausar(null)}>Voltar a receber pedidos</button>
        ) : (
          <>
            <button type="button" className={secundario} onClick={() => pausar(daquiA(30))}>Pausar por 30 min</button>
            <button type="button" className={secundario} onClick={() => pausar(daquiA(60))}>Pausar por 1 hora</button>
            <button type="button" className={secundario} onClick={() => pausar(SEM_PRAZO)}>Pausar até eu voltar</button>
          </>
        )}
      </div>
    </section>
  );
}

function Formulario({ loja }: { loja: Loja }) {
  const { mudarLoja } = usePainel();
  const [enviando, setEnviando] = useState(false);
  const [dados, setDados] = useState(loja);
  const [bairros, setBairros] = useState(loja.taxasPorBairro.map((b) => ({ bairro: b.bairro, taxa: deCentavos(b.taxa) })));
  const [erro, setErro] = useState("");
  // loja antiga só tem o texto: os campos começam vazios e só valem se forem preenchidos
  const [endereco, setEndereco] = useState(loja.enderecoDetalhado ?? ENDERECO_VAZIO);
  const preencheuEndereco = !!loja.enderecoDetalhado || Object.values(endereco).some(Boolean);
  const [salvo, setSalvo] = useState(false);
  const mudar = (parte: Partial<Loja>) => { setDados((d) => ({ ...d, ...parte })); setSalvo(false); };
  const mudarBairros = (lista: typeof bairros) => { setBairros(lista); setSalvo(false); };

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    const taxas = bairros.map((b) => ({ bairro: b.bairro.trim(), taxa: paraCentavos(b.taxa) }));
    const whatsapp = dados.whatsapp.replace(/\D/g, "");
    const problema =
      (!dados.nome.trim() && "Informe o nome da loja.") ||
      (!/^\d{12,13}$/.test(whatsapp) && "WhatsApp com 55, DDD e número, só dígitos.") ||
      (!(dados.tempoMin > 0 && dados.tempoMax >= dados.tempoMin) && "O tempo máximo precisa ser maior que o mínimo.") ||
      (!dados.aceitaEntrega && !dados.aceitaRetirada && "Marque entrega, retirada ou os dois.") ||
      (!dados.formasPagamento.length && "Marque ao menos uma forma de pagamento.") ||
      (dados.formasPagamento.includes("pix") && !dados.chavePix.trim() && "Informe a chave Pix.") ||
      (dados.aceitaEntrega && !taxas.length && "Adicione ao menos um bairro atendido.") ||
      (taxas.some((t) => !t.bairro || Number.isNaN(t.taxa)) && "Preencha o nome e a taxa de cada bairro.") ||
      (new Set(taxas.map((t) => t.bairro.toLowerCase())).size !== taxas.length && "Há bairro repetido.");
    setErro(problema || "");
    if (problema) return;
    setEnviando(true);
    const enderecoDetalhado = preencheuEndereco ? { ...endereco, uf: endereco.uf.toUpperCase() } : undefined;
    const r = await chamar(() => salvarLoja({ ...dados, whatsapp, taxasPorBairro: taxas, enderecoDetalhado }));
    setEnviando(false);
    if (!r.ok) return setErro(r.mensagem);
    setDados(r.loja);
    // a pausa é controlada à parte e não muda aqui
    mudarLoja({ ...r.loja, pausadaAte: loja.pausadaAte });
    setSalvo(true);
  }

  const texto = (chave: "nome" | "descricao" | "whatsapp" | "endereco" | "chavePix", rotulo: string) => (
    <label className="block font-semibold">
      {rotulo}
      <input value={dados[chave]} onChange={(e) => mudar({ [chave]: e.target.value })} maxLength={120} className={campo} />
    </label>
  );
  const marcar = (rotulo: string, marcado: boolean, aoMudar: (v: boolean) => void) => (
    <label key={rotulo} className="flex min-h-11 items-center gap-3">
      <input type="checkbox" checked={marcado} onChange={(e) => aoMudar(e.target.checked)} className="size-5 accent-urucum" /> {rotulo}
    </label>
  );

  return (
    <form onSubmit={salvar} className="mt-6 space-y-8">
      <fieldset className="space-y-3">
        <legend className="mb-2 font-titulo text-xl font-bold">Dados</legend>
        {texto("nome", "Nome da loja")}
        {texto("descricao", "Descrição curta")}
        {texto("whatsapp", "WhatsApp (55 + DDD + número)")}
        <CampoFoto url={dados.fotoUrl} rotulo="Foto da loja" aoMudar={(fotoUrl) => mudar({ fotoUrl })} />
        <div className="flex gap-3">
          {(["tempoMin", "tempoMax"] as const).map((k) => (
            <label key={k} className="block flex-1 font-semibold">
              {k === "tempoMin" ? "Tempo mínimo (min)" : "Tempo máximo (min)"}
              <input type="number" min={1} value={dados[k] || ""} onChange={(e) => mudar({ [k]: Number(e.target.value) })} className={campo} />
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-2 font-titulo text-xl font-bold">Endereço</legend>
        {!loja.enderecoDetalhado && <p className="mb-3 text-suave">Endereço atual: {loja.endereco || "não informado"}. Digite o CEP para atualizar.</p>}
        <CamposEndereco valor={endereco} obrigatorio={preencheuEndereco} aoMudar={(f) => { setEndereco(f); setSalvo(false); }} />
      </fieldset>

      <fieldset>
        <legend className="mb-2 font-titulo text-xl font-bold">Horários</legend>
        {DIAS.map((dia, i) => {
          const turno = dados.horarios[i];
          const trocar = (t: Loja["horarios"][number]) => mudar({ horarios: dados.horarios.map((h, j) => (j === i ? t : h)) });
          return (
            <div key={dia} className="flex flex-wrap items-center gap-3 border-b border-linha py-1">
              <div className="w-28">{marcar(dia, !!turno, (v) => trocar(v ? { abre: 18 * 60, fecha: 23 * 60 } : null))}</div>
              {turno ? (
                <div className="flex items-center gap-2">
                  <input type="time" required aria-label={`${dia}: abre`} value={hhmm(turno.abre)} onChange={(e) => e.target.value && trocar({ ...turno, abre: minutos(e.target.value) })} className="h-11 rounded-xl border border-linha bg-white px-2" />
                  às
                  <input type="time" required aria-label={`${dia}: fecha`} value={hhmm(turno.fecha)} onChange={(e) => e.target.value && trocar({ ...turno, fecha: minutos(e.target.value) })} className="h-11 rounded-xl border border-linha bg-white px-2" />
                </div>
              ) : <span className="text-suave">Fechada</span>}
            </div>
          );
        })}
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="mb-2 font-titulo text-xl font-bold">Entrega e retirada</legend>
        {marcar("Faço entrega", dados.aceitaEntrega, (v) => mudar({ aceitaEntrega: v }))}
        {marcar("Cliente pode retirar na loja", dados.aceitaRetirada, (v) => mudar({ aceitaRetirada: v }))}
        {dados.aceitaEntrega && (
          <>
            {bairros.map((b, i) => (
              <div key={i} className="flex items-end gap-2">
                <label className="block flex-1 text-sm font-semibold">Bairro
                  <input value={b.bairro} onChange={(e) => mudarBairros(bairros.map((x, j) => (j === i ? { ...x, bairro: e.target.value } : x)))} className={campo} />
                </label>
                <label className="block w-24 text-sm font-semibold">Taxa (R$)
                  <input inputMode="decimal" value={b.taxa} onChange={(e) => mudarBairros(bairros.map((x, j) => (j === i ? { ...x, taxa: e.target.value } : x)))} className={campo} />
                </label>
                <button type="button" className="min-h-11 text-sm font-semibold underline" onClick={() => mudarBairros(bairros.filter((_, j) => j !== i))}>Remover</button>
              </div>
            ))}
            <button type="button" className={secundario} onClick={() => mudarBairros([...bairros, { bairro: "", taxa: "" }])}>Adicionar bairro</button>
          </>
        )}
      </fieldset>

      <fieldset>
        <legend className="mb-2 font-titulo text-xl font-bold">Pagamento</legend>
        {FORMAS.map(([f, nome]) => marcar(nome, dados.formasPagamento.includes(f), (v) =>
          mudar({ formasPagamento: v ? [...dados.formasPagamento, f] : dados.formasPagamento.filter((x) => x !== f) })))}
        {dados.formasPagamento.includes("pix") && texto("chavePix", "Chave Pix")}
      </fieldset>

      {erro && <p role="alert" className="rounded-xl bg-rapadura p-4">{erro}</p>}
      <div className="flex items-center gap-4">
        <button type="submit" disabled={enviando} className={`${principal} disabled:opacity-60`}>Salvar</button>
        <p role="status" className="font-semibold text-aberta">{salvo ? "Salvo" : ""}</p>
      </div>
    </form>
  );
}

export function ConfigLoja() {
  const { loja } = usePainel();
  return (
    <div className="mx-auto max-w-xl">
      <h1 className="mb-4 font-titulo text-2xl font-extrabold">Loja</h1>
      <Pausa loja={loja} />
      <Formulario key={loja.slug} loja={loja} />
    </div>
  );
}
