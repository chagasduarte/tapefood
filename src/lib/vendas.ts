/** Contas da tela de vendas: funções puras, sem tela e sem armazenamento. */
import { FUSO } from "./horario";
import type { FormaPagamento, Pedido, Produto } from "./types";

/** O dia de vendas vira às 5h: o pedido da 1h conta na noite anterior. */
export const VIRADA = 5;
const HORA = 3_600_000;

const formatoDia = new Intl.DateTimeFormat("en-CA", { timeZone: FUSO, year: "numeric", month: "2-digit", day: "2-digit" });
const formatoHora = new Intl.DateTimeFormat("en-US", { timeZone: FUSO, hour: "2-digit", hourCycle: "h23" });

/** "2026-12-28" */
export const diaDeVenda = (data: Date) => formatoDia.format(new Date(data.getTime() - VIRADA * HORA));
export const horaNaCidade = (data: Date) => Number(formatoHora.format(data));
export const diaCurto = (dia: string) => `${dia.slice(8)}/${dia.slice(5, 7)}`;

export type Barra = { rotulo: string; valor: number };

export function resumir(pedidos: Pedido[], dias: number, agora: Date) {
  const chaves = Array.from({ length: dias }, (_, i) => diaDeVenda(new Date(agora.getTime() - (dias - 1 - i) * 24 * HORA)));
  const noPeriodo = pedidos.filter((p) => chaves.includes(diaDeVenda(new Date(p.criadoEm))));
  const concluidos = noPeriodo.filter((p) => p.status === "concluido");
  const cancelados = noPeriodo.filter((p) => p.status === "cancelado").length;
  const soma = (lista: Pedido[], campo: "total" | "taxaEntrega") => lista.reduce((s, p) => s + p[campo], 0);
  const faturamento = soma(concluidos, "total");

  const porDia: Barra[] = chaves.map((dia) => ({ rotulo: diaCurto(dia), valor: soma(concluidos.filter((p) => diaDeVenda(new Date(p.criadoEm)) === dia), "total") }));

  // horas na ordem do dia de vendas, só entre a primeira e a última com pedido
  const horas = Array.from({ length: 24 }, (_, i) => (i + VIRADA) % 24).map((h) => ({
    rotulo: `${h}h`,
    valor: concluidos.filter((p) => horaNaCidade(new Date(p.criadoEm)) === h).length,
  }));
  const primeira = horas.findIndex((h) => h.valor);
  const porHora = primeira < 0 ? [] : horas.slice(primeira, horas.findLastIndex((h) => h.valor) + 1);

  const produtos = new Map<string, Barra>();
  for (const item of concluidos.flatMap((p) => p.itens)) {
    const atual = produtos.get(item.produtoId) ?? { rotulo: item.nome, valor: 0 };
    produtos.set(item.produtoId, { rotulo: item.nome, valor: atual.valor + item.quantidade });
  }

  const formas: FormaPagamento[] = ["pix", "cartao", "dinheiro"];

  return {
    pedidos: noPeriodo,
    faturamento,
    taxas: soma(concluidos, "taxaEntrega"),
    concluidos: concluidos.length,
    ticket: concluidos.length ? Math.round(faturamento / concluidos.length) : 0,
    cancelados,
    andamento: noPeriodo.length - concluidos.length - cancelados,
    porDia,
    porHora,
    maisVendidos: [...produtos.values()].sort((a, b) => b.valor - a.valor).slice(0, 5),
    porForma: formas.map((f) => ({ rotulo: { pix: "Pix", cartao: "Cartão", dinheiro: "Dinheiro" }[f], valor: soma(concluidos.filter((p) => p.pagamento.forma === f), "total") })),
  };
}

/** CSV para planilha em português. Sem nome, telefone ou endereço do cliente. */
export function paraCsv(pedidos: Pedido[]) {
  const celula = (v: string | number) => {
    let texto = String(v);
    if (/^[=+\-@\t\r]/.test(texto)) texto = `'${texto}`; // impede que a planilha execute como fórmula
    return `"${texto.replaceAll('"', '""')}"`;
  };
  const valor = (c: number) => (c / 100).toFixed(2).replace(".", ",");
  const linhas = [
    ["Pedido", "Data", "Status", "Pagamento", "Itens", "Subtotal", "Entrega", "Total"],
    ...pedidos.map((p) => [
      p.numero,
      new Date(p.criadoEm).toLocaleString("pt-BR", { timeZone: FUSO }),
      p.status,
      p.pagamento.forma,
      p.itens.map((i) => `${i.quantidade}x ${i.nome}`).join(", "),
      valor(p.subtotal),
      valor(p.taxaEntrega),
      valor(p.total),
    ]),
  ];
  return "\uFEFF" + linhas.map((l) => l.map(celula).join(";")).join("\r\n");
}

/** Vendas inventadas, sempre iguais, para mostrar a tela a um comerciante. Nunca são salvas. */
export function pedidosDeExemplo(lojaSlug: string, produtos: Produto[], agora: Date): Pedido[] {
  if (!produtos.length) return [];
  let semente = 7;
  const sorteio = (n: number) => (semente = (semente * 48271) % 2147483647) % n;
  const inicioDeHoje = new Date(`${diaDeVenda(agora)}T00:00:00-03:00`).getTime();
  const lista: Pedido[] = [];
  for (let dia = 29; dia >= 0; dia--) {
    for (let n = 4 + sorteio(8); n > 0; n--) {
      const quando = new Date(inicioDeHoje - dia * 24 * HORA + (18 + sorteio(5)) * HORA + sorteio(60) * 60_000);
      if (quando > agora) continue;
      const produto = produtos[Math.min(sorteio(produtos.length), sorteio(produtos.length))];
      const quantidade = 1 + sorteio(3);
      const subtotal = produto.preco * quantidade;
      const taxaEntrega = sorteio(3) ? 500 : 0;
      lista.push({
        id: `exemplo-${lista.length}`, numero: lista.length + 1, criadoEm: quando.toISOString(), lojaSlug, lojaNome: "",
        cliente: { nome: "", telefone: "" }, entrega: { tipo: "retirada" },
        pagamento: { forma: (["pix", "pix", "cartao", "dinheiro"] as const)[sorteio(4)], trocoPara: null },
        itens: [{ id: "1", produtoId: produto.id, nome: produto.nome, precoUnitario: produto.preco, quantidade, opcaoIds: [], adicionais: [], observacao: "" }],
        subtotal, taxaEntrega, total: subtotal + taxaEntrega, status: sorteio(18) ? "concluido" : "cancelado",
      });
    }
  }
  return lista;
}
