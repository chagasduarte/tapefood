import type { Falha, Resultado } from "@/lib/types";

const PADRAO: Record<Falha["erro"], string> = {
  NAO_AUTENTICADO: "Sua sessão acabou. Entre de novo.",
  NAO_ENCONTRADO: "Esse item não existe mais. Recarregue a página.",
  DADOS_INVALIDOS: "Confira os dados e tente de novo.",
  MUITAS_TENTATIVAS: "Muitas tentativas seguidas. Espere alguns minutos.",
  CREDENCIAIS_INVALIDAS: "E-mail ou senha incorretos.",
  EMAIL_EM_USO: "Já existe uma conta com esse e-mail.",
  STATUS_MUDOU: "Esse pedido já tinha mudado. A lista foi atualizada.",
  TRANSICAO_INVALIDA: "Essa mudança de status não é permitida.",
};

export const mensagemDe = (f: Falha) => f.mensagem ?? PADRAO[f.erro];

/** Chama uma action. Falha de rede vira uma resposta com texto; sessão vencida leva ao login. */
export async function chamar<T extends object>(acao: () => Promise<Resultado<T>>): Promise<({ ok: true } & T) | { ok: false; erro: Falha["erro"] | "SEM_CONEXAO"; mensagem: string }> {
  try {
    const r = await acao();
    if (r.ok) return r;
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- recarga completa de propósito: a sessão mudou
    if (r.erro === "NAO_AUTENTICADO") window.location.assign("/painel/entrar");
    return { ...r, mensagem: mensagemDe(r) };
  } catch {
    return { ok: false, erro: "SEM_CONEXAO", mensagem: "Sem conexão com o servidor. Tente de novo." };
  }
}
