/** argon2id (padrão da biblioteca). Sem "server-only": o seed e o script de admin também usam. */
import { hash, verify } from "@node-rs/argon2";

export const gerarHash = (senha: string) => hash(senha);
export const conferirSenha = (senhaHash: string, senha: string) => verify(senhaHash, senha);
