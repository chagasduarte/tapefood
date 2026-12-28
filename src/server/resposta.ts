import "server-only";
import type { z } from "zod";
import type { ErroPainel, Falha } from "@/lib/types";

export const falha = (erro: ErroPainel, mensagem?: string): Falha => ({ ok: false, erro, ...(mensagem && { mensagem }) });

export const invalido = (erro: z.ZodError): Falha => {
  const primeira = erro.issues[0];
  // as mensagens padrão do Zod são em inglês: só repassa as escritas nos esquemas
  return falha("DADOS_INVALIDOS", /^(Invalid|Too )/.test(primeira?.message ?? "Invalid") ? "Confira os dados." : primeira.message);
};
