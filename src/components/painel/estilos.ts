export const campo = "mt-1 h-11 w-full rounded-xl border border-linha bg-white px-3 font-normal";
export const principal = "min-h-12 rounded-full bg-azul px-6 font-semibold text-white";
export const secundario = "min-h-11 rounded-full border border-linha bg-white px-4 text-sm font-semibold";

export const paraCentavos = (v: string) => (/^\d+([.,]\d{1,2})?$/.test(v.trim()) ? Math.round(Number(v.trim().replace(",", ".")) * 100) : NaN);
export const deCentavos = (c: number) => (c / 100).toFixed(2).replace(".", ",");
