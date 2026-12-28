const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export const reais = (centavos: number) => moeda.format(centavos / 100);

export const semAcento = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
