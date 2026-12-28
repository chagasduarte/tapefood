/** Fotos em disco, uma pasta por loja. Trocar por armazenamento externo mexe só aqui. */
import "server-only";
import { randomBytes } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const PASTA = process.env.FOTOS_DIR || path.join(process.cwd(), ".dados", "fotos");
export const MAX_BYTES = 5 * 1024 * 1024;

const PASTA_DA_LOJA = /^[a-f0-9-]{36}$/;
const ARQUIVO = /^[a-f0-9]{32}\.webp$/;

export const urlDaFoto = (lojaId: string, arquivo: string) => `/api/fotos/${lojaId}/${arquivo}`;

export function fotoEhDaLoja(url: string, lojaId: string) {
  const prefixo = urlDaFoto(lojaId, "");
  return url.startsWith(prefixo) && ARQUIVO.test(url.slice(prefixo.length));
}

/** Regrava a imagem (o que descarta os metadados, inclusive o GPS). null se não for uma imagem aceita. */
export async function guardarFoto(lojaId: string, original: Buffer): Promise<string | null> {
  let webp: Buffer;
  try {
    const imagem = sharp(original, { limitInputPixels: 40_000_000 });
    const { format } = await imagem.metadata();
    if (!["jpeg", "png", "webp"].includes(format ?? "")) return null;
    webp = await imagem.rotate().resize({ width: 1200, height: 1200, fit: "inside", withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
  } catch {
    return null;
  }
  const arquivo = `${randomBytes(16).toString("hex")}.webp`;
  const pasta = path.join(/*turbopackIgnore: true*/ PASTA, lojaId);
  await mkdir(pasta, { recursive: true });
  await writeFile(path.join(pasta, arquivo), webp);
  return urlDaFoto(lojaId, arquivo);
}

export async function lerFoto(lojaId: string, arquivo: string) {
  if (!PASTA_DA_LOJA.test(lojaId) || !ARQUIVO.test(arquivo)) return null;
  try {
    return await readFile(path.join(/*turbopackIgnore: true*/ PASTA, lojaId, arquivo));
  } catch {
    return null;
  }
}
