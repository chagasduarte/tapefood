/** Esquemas do painel. As mensagens podem ir direto para a tela. */
import { z } from "zod";

const texto = (max: number, falta?: string) => z.string().trim().max(max).min(falta ? 1 : 0, falta);
const categoria = z.enum(["Lanches", "Pizza", "Marmita", "Açaí e sorvete", "Doces", "Bebidas"]);
const whatsapp = z.string().transform((v) => v.replace(/\D/g, "")).pipe(z.string().regex(/^\d{12,13}$/, "WhatsApp com 55, DDD e número."));
const centavos = z.number().int().min(0).max(1_000_000, "Valor alto demais.");
const minuto = z.number().int().min(0).max(1439);
const forma = z.enum(["pix", "cartao", "dinheiro"]);

export const esquemaEmail = z.string().trim().toLowerCase().pipe(z.email("Informe um e-mail válido.").max(160));
export const esquemaSenha = z.string().min(8, "A senha precisa de ao menos 8 caracteres.").max(128);

const UFS = "AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split(" ");
/** `falta` sem texto torna o campo opcional. */
const campo = (max: number, longo: string, falta?: string) =>
  z.string({ error: falta }).trim().max(max, longo).min(falta ? 1 : 0, falta);

export const esquemaEnderecoLoja = z.object(
  {
    cep: z.string({ error: "Informe o CEP." }).transform((v) => v.replace(/\D/g, "")).pipe(z.string().length(8, "O CEP precisa ter 8 números.")),
    rua: campo(120, "A rua está longa demais.", "Informe a rua."),
    numero: campo(20, "O número está longo demais.", "Informe o número, ou S/N."),
    complemento: campo(60, "O complemento está longo demais.").default(""),
    bairro: campo(80, "O bairro está longo demais.", "Informe o bairro."),
    cidade: campo(80, "A cidade está longa demais.", "Informe a cidade."),
    uf: z.string({ error: "Informe o estado." }).trim().toUpperCase().refine((v) => UFS.includes(v), "Informe o estado com 2 letras, como CE."),
  },
  { error: "Informe o endereço." },
);

export const esquemaCadastro = z.object({
  email: esquemaEmail,
  senha: esquemaSenha,
  loja: z.object({
    nome: texto(60, "Informe o nome da loja."),
    descricao: texto(120),
    categoria,
    whatsapp,
    endereco: esquemaEnderecoLoja,
  }),
});

/** Aceita um `Loja` inteiro: slug, pausa e o que mais não estiver aqui é ignorado. */
export const esquemaLoja = z
  .object({
    nome: texto(60, "Informe o nome da loja."),
    descricao: texto(120),
    categoria,
    cor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    whatsapp,
    /** Só vale para loja sem endereço detalhado; comporta o texto montado pelo servidor. */
    endereco: texto(400),
    enderecoDetalhado: esquemaEnderecoLoja.optional(),
    chavePix: texto(120),
    formasPagamento: z.array(forma).min(1, "Marque ao menos uma forma de pagamento.").transform((f) => [...new Set(f)]),
    aceitaEntrega: z.boolean(),
    aceitaRetirada: z.boolean(),
    tempoMin: z.number().int().min(1).max(600),
    tempoMax: z.number().int().min(1).max(600),
    horarios: z.array(z.object({ abre: minuto, fecha: minuto }).nullable()).length(7),
    taxasPorBairro: z.array(z.object({ bairro: texto(80, "Preencha o nome do bairro."), taxa: centavos })).max(100),
    /** Omitido mantém a foto; "" remove. */
    fotoUrl: z.string().max(200).optional(),
  })
  .refine((l) => l.tempoMax >= l.tempoMin, "O tempo máximo precisa ser maior que o mínimo.")
  .refine((l) => l.aceitaEntrega || l.aceitaRetirada, "Marque entrega, retirada ou os dois.")
  .refine((l) => !l.formasPagamento.includes("pix") || l.chavePix, "Informe a chave Pix.")
  .refine((l) => !l.aceitaEntrega || l.taxasPorBairro.length, "Adicione ao menos um bairro atendido.")
  .refine((l) => new Set(l.taxasPorBairro.map((t) => t.bairro.toLowerCase())).size === l.taxasPorBairro.length, "Há bairro repetido.");

/** Aceita um `Produto`. Ids que não são deste produto viram ids novos. */
export const esquemaProduto = z.object({
  id: z.string().max(100).optional(),
  secao: texto(40, "Informe a seção."),
  nome: texto(80, "Informe o nome."),
  descricao: texto(200),
  preco: centavos.min(1, "Informe o preço."),
  pausado: z.boolean().optional(),
  /** Ausente mantém, null desliga o controle. */
  estoque: z.number({ error: "O estoque é um número inteiro, como 20." })
    .int("O estoque é um número inteiro, como 20.")
    .min(0, "O estoque não pode ser negativo.")
    .max(99_999, "O estoque vai até 99999.")
    .nullable()
    .optional(),
  fotoUrl: z.string().max(200).optional(),
  grupos: z.array(z
    .object({
      id: z.string().max(200),
      nome: texto(60, "Cada grupo precisa de nome."),
      min: z.number().int().min(0).max(30),
      max: z.number().int().min(1).max(30),
      opcoes: z.array(z.object({ id: z.string().max(200), nome: texto(60, "Informe o nome de cada opção."), preco: centavos })).min(1, "Cada grupo precisa de ao menos uma opção.").max(30),
    })
    .refine((g) => g.min <= g.max && g.min <= g.opcoes.length, "Confira o mínimo e o máximo de escolhas."))
    .max(10)
    .optional(),
});

export const esquemaPausa = z.iso.datetime({ offset: true }).nullable();
export const esquemaDias = z.number().int().min(1).max(92);
