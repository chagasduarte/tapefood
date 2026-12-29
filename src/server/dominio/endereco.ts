import type { EnderecoLoja } from "@/lib/types";

/** "Rua X, 10, ap 2 - Centro, Sobral - CE, 62000-000" */
export function textoDoEndereco({ cep, rua, numero, complemento, bairro, cidade, uf }: EnderecoLoja) {
  const local = [rua, numero, complemento].filter(Boolean).join(", ");
  return `${local} - ${bairro}, ${cidade} - ${uf}, ${cep.slice(0, 5)}-${cep.slice(5)}`;
}
