/** Todos os valores em dinheiro são inteiros em centavos. */

export type Categoria = "Lanches" | "Pizza" | "Marmita" | "Açaí e sorvete" | "Doces" | "Bebidas";

/** Minutos desde 00:00. Se fecha <= abre, o turno termina no dia seguinte. */
export type Turno = { abre: number; fecha: number };

export type Loja = {
  slug: string;
  nome: string;
  descricao: string;
  categoria: Categoria;
  /** Cor do toldo. Precisa contrastar com branco. */
  cor: string;
  /** Índice 0 = domingo. null = não abre no dia. */
  horarios: (Turno | null)[];
  taxasPorBairro: { bairro: string; taxa: number }[];
  tempoMin: number;
  tempoMax: number;
  /** Só dígitos, com DDI e DDD. */
  whatsapp: string;
  chavePix: string;
  /** Onde o cliente retira o pedido. Texto pronto, montado pelo servidor. */
  endereco: string;
  /** Ausente nas lojas cadastradas antes do endereço por CEP. */
  enderecoDetalhado?: EnderecoLoja;
  formasPagamento: FormaPagamento[];
  aceitaRetirada: boolean;
  aceitaEntrega: boolean;
  /** ISO 8601. Loja pausada até esse instante. */
  pausadaAte: string | null;
  fotoUrl?: string;
};

export type Opcao = { id: string; nome: string; preco: number };

export type GrupoOpcoes = {
  id: string;
  nome: string;
  /** min 1 e max 1 = escolha obrigatória de um item. */
  min: number;
  max: number;
  opcoes: Opcao[];
};

export type Produto = {
  id: string;
  lojaSlug: string;
  secao: string;
  nome: string;
  descricao: string;
  preco: number;
  pausado?: boolean;
  /**
   * Unidades em estoque, visível só para o dono; a vitrine nunca recebe.
   * Ao salvar: ausente mantém o valor, null desliga o controle, número define.
   */
  estoque?: number | null;
  grupos?: GrupoOpcoes[];
  fotoUrl?: string;
};

export type ItemCarrinho = {
  id: string;
  produtoId: string;
  nome: string;
  /** Preço unitário com adicionais, congelado no momento em que entrou na sacola. */
  precoUnitario: number;
  quantidade: number;
  opcaoIds: string[];
  /** Nomes das opções, só para exibição. */
  adicionais: string[];
  observacao: string;
};

export type Carrinho = {
  lojaSlug: string;
  lojaNome: string;
  itens: ItemCarrinho[];
};

export type StatusPedido = "recebido" | "em_preparo" | "saiu_para_entrega" | "pronto_para_retirada" | "concluido" | "cancelado";

export type FormaPagamento = "pix" | "cartao" | "dinheiro";

export type Endereco = { rua: string; numero: string; bairro: string; referencia: string };

export type Pedido = {
  /** Aleatório e difícil de adivinhar: vai no link. */
  id: string;
  /** Curto, sequencial por loja: é o que se fala no balcão. */
  numero: number;
  motivoCancelamento?: string;
  /** ISO 8601. */
  criadoEm: string;
  lojaSlug: string;
  lojaNome: string;
  cliente: { nome: string; telefone: string };
  entrega: { tipo: "retirada" } | { tipo: "entrega"; endereco: Endereco };
  pagamento: { forma: FormaPagamento; /** só em dinheiro; null = não precisa de troco */ trocoPara: number | null };
  itens: ItemCarrinho[];
  subtotal: number;
  taxaEntrega: number;
  total: number;
  status: StatusPedido;
};

/** O que quem tem o link pode ver: sem telefone nem endereço completo. */
export type PedidoPublico = Omit<Pedido, "cliente" | "entrega"> & {
  primeiroNome: string;
  entrega: { tipo: "retirada" } | { tipo: "entrega"; bairro: string };
};

export type EntradaPedido = {
  chaveIdempotencia: string;
  lojaSlug: string;
  cliente: Pedido["cliente"];
  entrega: Pedido["entrega"];
  pagamento: Pedido["pagamento"];
  itens: { produtoId: string; opcaoIds: string[]; quantidade: number; observacao: string }[];
  /** Só para comparar: quem calcula o valor é o servidor. */
  totalEsperado: number;
};

export type ErroPedido =
  | "LOJA_FECHADA"
  | "ITEM_INDISPONIVEL"
  | "OPCAO_INVALIDA"
  | "BAIRRO_NAO_ATENDIDO"
  | "PRECO_MUDOU"
  | "DADOS_INVALIDOS"
  | "MUITAS_TENTATIVAS";

export type ResultadoPedido =
  | { ok: true; pedidoId: string }
  | { ok: false; erro: Exclude<ErroPedido, "PRECO_MUDOU"> }
  | { ok: false; erro: "PRECO_MUDOU"; itens: ItemCarrinho[]; taxaEntrega: number; total: number };

export type SituacaoCadastro = "pendente" | "aprovada" | "bloqueada";

export type ErroPainel =
  | "NAO_AUTENTICADO"
  | "NAO_ENCONTRADO"
  | "DADOS_INVALIDOS"
  | "MUITAS_TENTATIVAS"
  | "CREDENCIAIS_INVALIDAS"
  | "EMAIL_EM_USO"
  | "STATUS_MUDOU"
  | "TRANSICAO_INVALIDA";

/** `mensagem`, quando vem, é um texto pronto para mostrar. */
export type Falha = { ok: false; erro: ErroPainel; mensagem?: string };
export type Resultado<T extends object = object> = ({ ok: true } & T) | Falha;

export type Sessao = {
  email: string;
  papel: "lojista" | "admin";
  loja: { slug: string; nome: string; situacaoCadastro: SituacaoCadastro } | null;
};

export type EnderecoLoja = {
  /** 8 dígitos. */
  cep: string;
  rua: string;
  /** "S/N" quando não houver. */
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  /** Sigla com 2 letras. */
  uf: string;
};

export type EntradaCadastro = {
  email: string;
  senha: string;
  loja: { nome: string; descricao: string; categoria: Categoria; whatsapp: string; endereco: EnderecoLoja };
};

export type CadastroAdmin = {
  slug: string;
  nome: string;
  categoria: Categoria;
  whatsapp: string;
  email: string | null;
  situacaoCadastro: SituacaoCadastro;
  criadoEm: string;
};
