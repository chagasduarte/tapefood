/** Agenda os avisos para depois da resposta: nunca atrasam nem derrubam cadastro ou pedido. */
import "server-only";
import { after } from "next/server";
import { avisoDeCadastro, avisoDePedido, type Mensagem, type ResumoDoPedido } from "../dominio/avisos";
import { dentroDoLimite } from "../limite";
import { configuracao, enviarEmail, motivoDaFalha } from "./enviar";

const HORA = 60 * 60_000;
/** Tetos por tipo, para um abuso de cadastros não calar os pedidos. O Gmail aceita cerca de 500 por dia. */
const TETOS = { cadastro: { hora: 10, dia: 40 }, pedido: { hora: 60, dia: 300 } };

function agendar(tipo: keyof typeof TETOS, montar: () => Mensagem) {
  if (!configuracao()) return;
  const { hora, dia } = TETOS[tipo];
  if (!dentroDoLimite(`email-hora:${tipo}`, hora, HORA) || !dentroDoLimite(`email-dia:${tipo}`, dia, 24 * HORA)) {
    console.warn(`Aviso por e-mail não enviado: limite de avisos de ${tipo} atingido.`);
    return;
  }
  try {
    after(async () => {
      try {
        await enviarEmail(montar());
      } catch (erro) {
        console.error(`Falha ao enviar aviso de ${tipo}: ${motivoDaFalha(erro)}`);
      }
    });
  } catch (erro) {
    console.error(`Falha ao agendar aviso de ${tipo}: ${motivoDaFalha(erro)}`);
  }
}

export const avisarCadastro = (loja: { nome: string; categoria: string }) =>
  agendar("cadastro", () => avisoDeCadastro(loja, process.env.URL_PUBLICA));

export const avisarPedido = (pedido: ResumoDoPedido) => agendar("pedido", () => avisoDePedido(pedido));
