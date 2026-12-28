/** Manda um e-mail de teste com a configuração atual. */
import { loadEnvConfig } from "@next/env";
import { configuracao, enviarEmail, motivoDaFalha } from "./enviar";

async function main() {
  loadEnvConfig(process.cwd());
  if (!configuracao()) throw new Error("Faltam variáveis: SMTP_HOST, AVISO_EMAIL_PARA e SMTP_USUARIO (ou SMTP_REMETENTE).");
  await enviarEmail({ assunto: "TapeFoods: teste de e-mail", texto: "Se você recebeu esta mensagem, os avisos estão configurados." });
  console.log("E-mail de teste aceito pelo servidor SMTP.");
}

main().catch((erro) => {
  console.error(erro.code ? `Não enviou: ${motivoDaFalha(erro)}` : erro.message);
  process.exit(1);
});
