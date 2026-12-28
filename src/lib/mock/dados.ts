import type { GrupoOpcoes, Loja, Produto, Turno } from "../types";

/** Lojas e produtos fictícios, só para demonstração. */

const h = (abre: number, fecha: number): Turno => ({ abre: abre * 60, fecha: fecha * 60 });
const todoDia = (t: Turno) => Array<Turno | null>(7).fill(t);

const bairros = (base: number) => [
  { bairro: "Centro", taxa: base },
  { bairro: "São José", taxa: base + 200 },
  { bairro: "Boa Vista", taxa: base + 300 },
];

export const lojas: Loja[] = [
  { slug: "lanche-da-praca", nome: "Lanche da Praça", descricao: "Hambúrguer na chapa e porções", categoria: "Lanches", cor: "#1f3a93", horarios: todoDia(h(17, 2)), taxasPorBairro: bairros(300), tempoMin: 30, tempoMax: 45, whatsapp: "5500000000000", chavePix: "lanche-da-praca@exemplo.com", endereco: "Praça Central, 10, Centro", formasPagamento: ["pix", "cartao", "dinheiro"], aceitaRetirada: true, aceitaEntrega: true, pausadaAte: null },
  { slug: "forno-da-vila", nome: "Forno da Vila", descricao: "Pizza de massa fina em forno a lenha", categoria: "Pizza", cor: "#8a2f5c", horarios: [h(18, 0), null, h(18, 23), h(18, 23), h(18, 23), h(18, 0), h(18, 0)], taxasPorBairro: bairros(500), tempoMin: 40, tempoMax: 60, whatsapp: "5500000000000", chavePix: "forno-da-vila@exemplo.com", endereco: "Praça Central, 20, Centro", formasPagamento: ["pix", "cartao", "dinheiro"], aceitaRetirada: true, aceitaEntrega: true, pausadaAte: null },
  { slug: "cozinha-da-cida", nome: "Cozinha da Cida", descricao: "Marmita caseira no almoço", categoria: "Marmita", cor: "#1b6e4a", horarios: [null, h(10, 14), h(10, 14), h(10, 14), h(10, 14), h(10, 14), h(10, 15)], taxasPorBairro: bairros(200), tempoMin: 25, tempoMax: 40, whatsapp: "5500000000000", chavePix: "cozinha-da-cida@exemplo.com", endereco: "Praça Central, 30, Centro", formasPagamento: ["pix", "cartao", "dinheiro"], aceitaRetirada: true, aceitaEntrega: true, pausadaAte: null },
  { slug: "acai-do-largo", nome: "Açaí do Largo", descricao: "Açaí no copo e na tigela", categoria: "Açaí e sorvete", cor: "#4b2a7b", horarios: todoDia(h(11, 22)), taxasPorBairro: bairros(300), tempoMin: 20, tempoMax: 35, whatsapp: "5500000000000", chavePix: "acai-do-largo@exemplo.com", endereco: "Praça Central, 40, Centro", formasPagamento: ["pix", "cartao", "dinheiro"], aceitaRetirada: true, aceitaEntrega: true, pausadaAte: null },
  { slug: "doce-quintal", nome: "Doce Quintal", descricao: "Bolos de pote e brigadeiros", categoria: "Doces", cor: "#a63d17", horarios: [null, null, h(13, 19), h(13, 19), h(13, 19), h(13, 19), h(9, 16)], taxasPorBairro: bairros(400), tempoMin: 30, tempoMax: 50, whatsapp: "5500000000000", chavePix: "doce-quintal@exemplo.com", endereco: "Praça Central, 50, Centro", formasPagamento: ["pix", "dinheiro"], aceitaRetirada: true, aceitaEntrega: true, pausadaAte: null },
];

const pontoCarne: GrupoOpcoes = { id: "ponto", nome: "Ponto da carne", min: 1, max: 1, opcoes: [
  { id: "mal", nome: "Mal passada", preco: 0 }, { id: "ao-ponto", nome: "Ao ponto", preco: 0 }, { id: "bem", nome: "Bem passada", preco: 0 } ] };
const extras: GrupoOpcoes = { id: "extras", nome: "Adicionais", min: 0, max: 3, opcoes: [
  { id: "bacon", nome: "Bacon", preco: 400 }, { id: "ovo", nome: "Ovo", preco: 250 }, { id: "queijo", nome: "Queijo", preco: 300 } ] };
const borda: GrupoOpcoes = { id: "borda", nome: "Borda", min: 0, max: 1, opcoes: [
  { id: "catupiry", nome: "Catupiry", preco: 800 }, { id: "cheddar", nome: "Cheddar", preco: 800 } ] };
const acompanhamentos: GrupoOpcoes = { id: "acomp", nome: "Acompanhamentos", min: 0, max: 3, opcoes: [
  { id: "granola", nome: "Granola", preco: 0 }, { id: "banana", nome: "Banana", preco: 0 }, { id: "leite-po", nome: "Leite em pó", preco: 200 }, { id: "morango", nome: "Morango", preco: 350 } ] };

let n = 0;
const p = (lojaSlug: string, secao: string, nome: string, preco: number, descricao: string, extra: Partial<Produto> = {}): Produto =>
  ({ id: `p${++n}`, lojaSlug, secao, nome, preco, descricao, ...extra });

export const produtos: Produto[] = [
  p("lanche-da-praca", "Hambúrgueres", "X-Salada", 1800, "Pão, carne de 120 g, queijo, alface e tomate", { grupos: [pontoCarne, extras] }),
  p("lanche-da-praca", "Hambúrgueres", "X-Tudo", 2600, "Carne, queijo, presunto, bacon, ovo, milho e batata palha", { grupos: [pontoCarne, extras] }),
  p("lanche-da-praca", "Porções", "Batata frita", 2200, "500 g, serve duas pessoas"),
  p("lanche-da-praca", "Bebidas", "Refrigerante lata", 600, "350 ml"),
  p("forno-da-vila", "Pizzas grandes", "Mussarela", 4500, "Molho de tomate, mussarela e orégano", { grupos: [borda] }),
  p("forno-da-vila", "Pizzas grandes", "Calabresa", 4800, "Calabresa fatiada e cebola", { grupos: [borda] }),
  p("forno-da-vila", "Pizzas grandes", "Portuguesa", 5200, "Presunto, ovo, cebola, pimentão e azeitona", { grupos: [borda] }),
  p("forno-da-vila", "Bebidas", "Refrigerante 2 litros", 1400, "Garrafa"),
  p("cozinha-da-cida", "Marmitas", "Marmita pequena", 1600, "Arroz, feijão, salada e uma carne"),
  p("cozinha-da-cida", "Marmitas", "Marmita grande", 2200, "Arroz, feijão, macarrão, salada e duas carnes"),
  p("cozinha-da-cida", "Bebidas", "Suco natural", 700, "500 ml, sabor do dia"),
  p("acai-do-largo", "Açaí", "Copo 300 ml", 1200, "Açaí batido na hora", { grupos: [acompanhamentos] }),
  p("acai-do-largo", "Açaí", "Tigela 500 ml", 1900, "Açaí batido na hora", { grupos: [acompanhamentos] }),
  p("doce-quintal", "Bolos de pote", "Ninho com morango", 1200, "Pote de 250 ml"),
  p("doce-quintal", "Bolos de pote", "Chocolate", 1100, "Pote de 250 ml", { pausado: true }),
  p("doce-quintal", "Brigadeiros", "Caixa com 6", 1800, "Sabores sortidos"),
];
