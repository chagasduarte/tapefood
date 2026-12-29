export const campo = "mt-1 h-11 w-full rounded-xl border border-linha bg-white px-3 font-normal";
export const principal = "min-h-12 rounded-full bg-urucum px-6 font-semibold text-white";
export const secundario = "min-h-11 rounded-full border border-linha bg-white px-4 text-sm font-semibold";

/** Aceita "12,50", "R$ 12,50", "1.200,00" e "12.50". Texto inválido -> NaN. */
export function paraCentavos(v: string) {
  let t = v.replace(/R\$|\s/gi, "");
  // com vírgula, ou em grupos de três, o ponto é separador de milhar
  if (t.includes(",") || /^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "").replace(",", ".");
  return /^\d+(\.\d{1,2})?$/.test(t) ? Math.round(Number(t) * 100) : NaN;
}
export const deCentavos = (c: number) => (c / 100).toFixed(2).replace(".", ",");
