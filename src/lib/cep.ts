/** Consulta de CEP no ViaCEP (gratuito, sem chave). Só o CEP é enviado. */
export type Cep = { rua: string; bairro: string; cidade: string; uf: string };

export const soDigitos = (v: string) => v.replace(/\D/g, "").slice(0, 8);
export const mascaraCep = (v: string) => soDigitos(v).replace(/^(\d{5})(\d)/, "$1-$2");

/** null = o CEP não existe. Falha de rede lança erro. */
export async function buscarCep(cep: string, sinal?: AbortSignal): Promise<Cep | null> {
  const resposta = await fetch(`https://viacep.com.br/ws/${soDigitos(cep)}/json/`, {
    signal: sinal ? AbortSignal.any([sinal, AbortSignal.timeout(8000)]) : AbortSignal.timeout(8000),
  });
  if (!resposta.ok) throw new Error("ViaCEP indisponível");
  const d = await resposta.json();
  if (d.erro) return null;
  // cidades com CEP único vêm sem rua e sem bairro
  return { rua: d.logradouro ?? "", bairro: d.bairro ?? "", cidade: d.localidade ?? "", uf: d.uf ?? "" };
}
