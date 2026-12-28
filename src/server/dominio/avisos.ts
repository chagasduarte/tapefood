/**
 * Texto dos avisos por e-mail ao dono da plataforma. Só texto puro, sem HTML.
 * LGPD: nada do cliente entra aqui (nome, telefone, endereço, observação).
 */
import { reais } from "@/lib/formato";

export type Mensagem = { assunto: string; texto: string };

/** O que vem de usuário fica numa linha só, para não forjar linhas nem cabeçalhos. */
const limpo = (s: string) => s.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]+/gu, " ").trim().slice(0, 120);

const link = (urlPublica: string | undefined, caminho: string) =>
  urlPublica ? `${urlPublica.replace(/\/+$/, "")}${caminho}` : `${caminho} (no endereço do site)`;

export function avisoDeCadastro(loja: { nome: string; categoria: string }, urlPublica?: string): Mensagem {
  return {
    assunto: `TapeFoods: loja nova aguardando aprovação (${limpo(loja.nome)})`,
    texto: [
      "Uma loja se cadastrou.",
      "",
      `Nome: ${limpo(loja.nome)}`,
      `Categoria: ${limpo(loja.categoria)}`,
      "",
      `Aprovar ou bloquear: ${link(urlPublica, "/admin")}`,
    ].join("\n"),
  };
}

export type ResumoDoPedido = {
  loja: string;
  numero: number;
  total: number;
  itens: { quantidade: number; nome: string; adicionais: string[] }[];
};

export function avisoDePedido({ loja, numero, total, itens }: ResumoDoPedido): Mensagem {
  return {
    assunto: `TapeFoods: pedido nº ${numero} em ${limpo(loja)} (${reais(total)})`,
    texto: [
      `Pedido novo em ${limpo(loja)}.`,
      "",
      `Número: ${numero}`,
      ...itens.map((i) => `${i.quantidade}x ${limpo(i.nome)}${i.adicionais.length ? ` (${i.adicionais.map(limpo).join(", ")})` : ""}`),
      "",
      `Total: ${reais(total)}`,
    ].join("\n"),
  };
}
