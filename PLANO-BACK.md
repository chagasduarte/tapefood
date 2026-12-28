# TapeFoods: plano do back-end

Proposta para revisão. Nada foi implementado. Complementa o `PLANO-FRONT.md`.

## 1. Decisões principais

Monólito: um só projeto Next.js 16, um só processo Node, um banco.

| Tema | Proposta | Por quê |
|---|---|---|
| Banco | PostgreSQL no mesmo servidor | Escritas simultâneas sem sustos, `timestamptz`, relatórios em SQL. SQLite também aguentaria e é mais simples (ver seção 14) |
| Acesso ao banco | Drizzle ORM + drizzle-kit | Tipado, leve, migrações em SQL legível |
| Validação | Zod, esquemas compartilhados com o front | Uma regra só nos dois lados |
| Leitura | Server Components chamando serviços | Sem API para o que só a tela usa |
| Escrita | Server Actions | Já vêm com checagem de origem (CSRF) |
| Route Handlers | Só para atualização periódica, upload de foto, CSV e servir fotos | O que não cabe em action |
| Login | Sessão própria no banco + cookie `httpOnly` | Só lojistas e admin, poucas contas |
| Tempo quase real | Consulta periódica (polling) | Simples e tolera internet de celular ruim |
| Fotos | Disco do servidor, processadas com `sharp` | Sem serviço extra |
| Hospedagem | Um VPS com Docker Compose (app, Postgres, Caddy) | Custo fixo e baixo |

Dependências novas: `drizzle-orm`, `drizzle-kit`, `postgres`, `zod`, `@node-rs/argon2`, `sharp`, `server-only`.

## 2. Camadas

```
src/
  app/                  telas (front) e route handlers em app/api/
  lib/
    types.ts            contrato de dados (compartilhado)
    validacao/          esquemas Zod (compartilhado)
    horario.ts          aberta/fechada (compartilhado, fuso da cidade)
    services/           o que as telas importam para LER
    actions/            "use server": o que as telas chamam para ESCREVER
  server/               "server-only": nunca vai para o navegador
    db/                 esquema, conexão, migrações, seed (dados do mock)
    dominio/            regras puras: calcular pedido, transição de status
    dados/              consultas; toda consulta do painel filtra pela loja da sessão
    auth/               sessão, senha, exigirLojista(), exigirAdmin()
    fotos/              processar e guardar
```

Regras:
- Action e route handler só fazem: autenticar, validar com Zod, chamar o domínio, devolver um objeto enxuto.
- Toda action é tratada como endpoint público: autentica e autoriza dentro dela. `proxy.ts` só redireciona quem não tem cookie, não é a segurança.
- Erros esperados voltam como valor (`{ ok: false, erro: "LOJA_FECHADA" }`), não como exceção.
- `lib/services/catalogo.ts` mantém as assinaturas atuais; só o conteúdo passa a consultar o banco, devolvendo apenas lojas aprovadas e campos públicos.

## 3. Modelo de dados

Dinheiro em centavos (`integer`, com `CHECK >= 0`). Datas em `timestamptz`.

| Tabela | Campos principais |
|---|---|
| `usuario` | id, email (único), senha_hash, papel (`lojista` \| `admin`), criado_em |
| `sessao` | hash do token, usuario_id, expira_em |
| `loja` | id, dono_id, slug (único), nome, descricao, categoria, cor, whatsapp, endereco, chave_pix, formas_pagamento, aceita_retirada, aceita_entrega, tempo_min, tempo_max, foto_capa, situacao_cadastro (`pendente` \| `aprovada` \| `bloqueada`), pausada_ate |
| `turno` | loja_id, dia (0 = domingo), abre, fecha (minutos); no máximo um por dia, como hoje |
| `taxa_bairro` | loja_id, bairro, taxa; único por loja e bairro |
| `secao` | id, loja_id, nome, ordem |
| `produto` | id, loja_id, secao_id, nome, descricao, preco, foto, pausado, arquivado_em, ordem |
| `grupo_opcoes` | id, produto_id, nome, min, max, ordem |
| `opcao` | id, grupo_id, nome, preco, ordem |
| `pedido` | id (aleatório, difícil de adivinhar), numero (curto, por loja), loja_id, loja_nome, cliente_nome, cliente_telefone, tipo de entrega, endereço, forma de pagamento, troco_para, subtotal, taxa_entrega, total, status, motivo_cancelamento, chave_idempotencia (única), criado_em, atualizado_em, anonimizado_em |
| `pedido_item` | pedido_id, produto_id, nome, preco_unitario, quantidade, adicionais (json com nome e preço), observacao |
| `pedido_evento` | pedido_id, status, quando, quem |

- O pedido é uma foto do momento: nomes e preços são copiados.
- Produto não é apagado, é arquivado, para o histórico continuar íntegro.
- Não há tabela de cliente: ele não tem conta.

## 4. O que cada tela usa

| Tela | Leitura | Escrita / endpoint |
|---|---|---|
| `/` | `listarLojas()`, `listarProdutos()` | — |
| `/loja/[slug]` e modal | `buscarLoja(slug)`, `listarProdutos(slug)` | — |
| `/carrinho` | navegador (como hoje) | — |
| `/checkout` | `buscarLoja(slug)` (bairros, formas, chave Pix) | `criarPedido(entrada)` |
| `/pedido/[id]` | `buscarPedidoPublico(id)` | `GET /api/pedidos/[id]` (polling) |
| `/meus-pedidos` | `listarPedidosPorIds(ids)` (action; ids salvos no aparelho) | "pedir de novo": `conferirItens(itens)` devolve preços atuais e o que saiu do cardápio |
| `/painel/entrar` | — | `entrar`, `sair`, `cadastrarLoja` |
| `/painel/pedidos` | `listarPedidosDaLoja()` | `GET /api/painel/pedidos?desde=`, `mudarStatus(id, de, para, motivo?)` |
| `/painel/catalogo` | `catalogoDaLoja()` | `salvarSecao`, `salvarProduto` (com grupos e opções), `pausarProduto`, `arquivarProduto`, `reordenar`, `POST /api/painel/fotos` |
| `/painel/loja` | `minhaLoja()` | `salvarLoja`, `salvarHorarios`, `salvarTaxas`, `pausarLoja(ate)`, `reabrirLoja` |
| `/painel/vendas` | `resumoVendas(periodo)` | `GET /api/painel/vendas.csv` |
| `/admin` | `listarCadastros()`, `volumeGeral()` | `aprovarLoja`, `bloquearLoja`, `redefinirSenha` |

A loja do lojista vem sempre da sessão, nunca de um parâmetro enviado pelo navegador.

## 5. Criar pedido: nada de preço vem do cliente

Entrada:

```ts
{
  chaveIdempotencia: string;
  lojaSlug: string;
  cliente: { nome: string; telefone: string };
  entrega: { tipo: "retirada" } | { tipo: "entrega"; endereco: Endereco };
  pagamento: { forma: FormaPagamento; trocoPara: number | null };
  itens: { produtoId: string; opcaoIds: string[]; quantidade: number; observacao: string }[];
  totalEsperado: number; // só para comparar, nunca para cobrar
}
// Resposta: { ok: true, pedidoId } | { ok: false, erro, ... }
```

No servidor, em uma transação:
1. Loja aprovada, não pausada e aberta agora, no fuso da cidade.
2. Cada produto é da loja, não está pausado nem arquivado.
3. Cada opção é do produto; `min`/`max` de cada grupo respeitados.
4. Limites: quantidade por item, número de itens, tamanho dos textos, formato do telefone.
5. Bairro atendido; forma de pagamento e tipo de entrega aceitos pela loja.
6. Preços, taxa e total recalculados a partir do banco.
7. `trocoPara`, se houver, é em dinheiro e maior ou igual ao total.
8. Total diferente de `totalEsperado`: responde `PRECO_MUDOU` com os valores novos para o cliente confirmar.
9. Mesma `chaveIdempotencia`: devolve o pedido já criado (toque duplo ou rede caindo).

Erros: `LOJA_FECHADA`, `ITEM_INDISPONIVEL`, `OPCAO_INVALIDA`, `BAIRRO_NAO_ATENDIDO`, `PRECO_MUDOU`, `DADOS_INVALIDOS`, `MUITAS_TENTATIVAS`.

**Pedido falso.** Sem conta e sem pagamento antecipado, alguém pode pedir de brincadeira. Proteção inicial: limite por IP e por telefone, máximo de pedidos em aberto por telefone, e a loja confirma por WhatsApp quando desconfiar. Verificação por código fica para depois, se acontecer.

**Status:** `recebido → em_preparo → saiu_para_entrega` (ou `pronto_para_retirada`) `→ concluido`; `cancelado` a partir de qualquer estado não final, com motivo. `mudarStatus` só grava se o status atual ainda for o esperado, para dois aparelhos não se atropelarem.

## 6. Pedidos chegando no painel

- O painel consulta a cada 8 s; a tela do cliente, a cada 15 s, parando quando o pedido termina. Consulta só o que mudou.
- Consulta imediata ao voltar para a aba. Aviso "sem conexão" se falhar várias vezes, para a loja não achar que está tudo calmo.
- Carga estimada: 100 pessoas geram cerca de 10 requisições por segundo no pior caso. Folga grande.
- Som: o navegador exige um toque antes; o painel precisa de um botão "Ativar avisos sonoros".
- **Limitação importante:** com o celular bloqueado ou o navegador em segundo plano, o polling para ou atrasa. Para usar com lojas de verdade, a fase B5 inclui notificação push (Web Push, via PWA). Até lá, o painel fica aberto com a tela ligada.
- SSE (conexão contínua) pode substituir o polling depois sem mudar o modelo.

## 7. Autenticação

- E-mail e senha; senha com argon2id.
- Token aleatório no cookie `httpOnly`, `secure`, `sameSite=lax`; no banco, só o hash. Sessão longa (30 dias) com renovação, para a loja não ser deslogada no meio do movimento.
- Limite de tentativas de login.
- Cadastro cria usuário e loja `pendente`: dá para montar o cardápio, mas ela só aparece depois de aprovada.
- Admin criado por script, sem cadastro público.
- Sem envio de e-mail no início: senha esquecida é redefinida pelo admin.
- Uma loja por conta, um login por loja no início.

## 8. Fotos

- `POST /api/painel/fotos`: exige sessão, confere a origem (route handler não faz isso sozinho), aceita JPEG, PNG ou WebP até 5 MB.
- `sharp` confere que é imagem mesmo, reduz (máx. 1200 px), converte para WebP e **remove os metadados** (inclusive localização GPS).
- Gravadas em volume do servidor, com nome aleatório, e servidas por um route handler com cache longo (arquivos novos em `public/` não são servidos depois do build).
- Guardar atrás de uma interface, para migrar a armazenamento externo (ex.: Cloudflare R2) se o disco apertar.

## 9. Cache (Cache Components já está ligado)

- Catálogo público com `use cache` e `cacheTag("lojas")`, `cacheTag("loja:<slug>")`; as actions do painel chamam `updateTag`.
- "Aberta/fechada" nunca é cacheado: o front calcula a partir dos horários e o servidor confere de novo no pedido.
- Pedidos, painel e sessão nunca são cacheados; ficam dentro de `<Suspense>`.
- `generateStaticParams` em `/loja/[slug]` exigiria o banco durante o build (ver seção 13).

## 10. Fuso horário

- Banco em UTC. Fuso da cidade em configuração única (`America/Sao_Paulo` até confirmar a cidade).
- Hoje `situacao()` usa `getDay()`/`getHours()`, ou seja, o fuso de quem executa. No servidor (UTC) daria errado, e num celular com fuso errado também. A função precisa converter para o fuso da cidade antes de comparar.
- Relatórios agrupam no fuso da cidade. Proposta: o "dia de vendas" vira às 5h, para o pedido de 1h contar na noite anterior.
- Testes para: virada de meia-noite, turno que atravessa o dia, loja que não abre no dia.

## 11. Vendas

Consultas SQL direto sobre `pedido`, sem tabelas de resumo nesta escala. Faturamento = soma do total dos pedidos `concluido`, com a taxa de entrega mostrada à parte. Cancelados contam só no índice de cancelamento. CSV protegido contra fórmulas (células começando com `=`, `+`, `-`, `@`) e sem telefone nem endereço.

## 12. Privacidade (LGPD)

Não substitui orientação jurídica.

- Coletar só o necessário: nome, telefone e, na entrega, endereço.
- Página de aviso de privacidade, com link no checkout: o que coleta, que a loja recebe os dados para entregar, por quanto tempo e como pedir exclusão.
- Cada loja vê só os próprios pedidos. O admin vê volumes, não dados de clientes.
- Quem tem o link do pedido vê só o primeiro nome, itens, valores e status; sem telefone nem endereço completo.
- Depois de 90 dias, apagar nome, telefone e endereço dos pedidos (rotina diária), mantendo valores e itens para os relatórios.
- Logs sem dados pessoais nem corpo de requisição; registros de acesso guardados por 6 meses (Marco Civil).
- HTTPS, backup cifrado, banco sem porta exposta.
- No aparelho do cliente: botão "esquecer meus dados".

## 13. O que preciso que o front mude

Urgentes, porque afetam o checkout em andamento:
1. `ItemCarrinho` guardar `opcaoIds: string[]` (hoje só os nomes dos adicionais; o servidor precisa dos ids). Os nomes continuam para exibição.
2. No checkout, bairro escolhido de uma lista (`loja.taxasPorBairro`), não digitado.
3. Checkout gerar `chaveIdempotencia`, enviar a entrada da seção 5 e tratar os erros listados; criar pedido atrás de um serviço, sem montar o `Pedido` espalhado pela tela.
4. `/pedido/[id]` usar um tipo público, sem telefone nem endereço completo.

Contrato (`types.ts`):

5. `Loja`: `whatsapp`, `endereco`, `chavePix`, `formasPagamento`, `aceitaRetirada`, `aceitaEntrega`, `pausadaAte`, `fotoUrl?`.
6. `Produto`: `fotoUrl?`. `Pedido`: `numero`, `motivoCancelamento?`.

Ao ligar o back:

7. `situacao()` usar o fuso da cidade e considerar `pausadaAte`.
8. Remover `generateStaticParams` de `/loja/[slug]` e ler `params` dentro de `<Suspense>`.
9. `/meus-pedidos` guardar no aparelho só os ids dos pedidos (e o que for preciso para pré-preencher o checkout).
10. Painel: botão para ativar som, aviso de sem conexão, tela de "loja aguardando aprovação".

## 14. Hospedagem e custo

Um VPS (2 vCPU, 2 a 4 GB), Docker Compose com app (`next start`), Postgres e Caddy (HTTPS automático). Backup diário do banco e das fotos para fora do servidor, com teste de restauração antes de abrir ao público. Monitor de disponibilidade gratuito.

| Item | Estimativa |
|---|---|
| VPS | R$ 30 a 90 por mês |
| Domínio `.com.br` | cerca de R$ 40 por ano |
| Backup externo e monitor | R$ 0 nos planos gratuitos |

Valores de memória, não conferidos; verificar antes de contratar. Alternativa gerenciada (Vercel + Postgres hospedado) dá menos trabalho e custa mais, na faixa de US$ 20 ou mais por mês; exigiria mover as fotos para armazenamento externo. O plano gratuito da Vercel não permite uso comercial.

## 15. Fases

| Fase | Entrega | Pronto quando |
|---|---|---|
| B0. Base | Postgres local, esquema, migrações, seed com o mock | Vitrine lê do banco sem mudar de cara |
| B1. Pedido | `criarPedido`, regras de domínio com testes, acompanhamento | Pedido feito no celular fica salvo; preço adulterado é recusado |
| B2. Painel | Login, cadastro, pedidos com polling, status | Pedido aparece em outro aparelho em até 10 s |
| B3. Catálogo e loja | CRUD, fotos, horários, taxas, pausa, aprovação mínima no admin | Um comerciante cadastra o cardápio sozinho |
| B4. Vendas | Indicadores e CSV | Números batem com os pedidos |
| B5. Para valer | Deploy, backup, limites, anonimização, privacidade, Web Push, admin completo | Primeira loja real vendendo |

O deploy pode ser adiantado para logo depois da B2, para mostrar aos comerciantes.

## 16. Decisões

Aprovado pelo usuário:
- PostgreSQL, em um VPS.
- Web Push antes da primeira loja real.
- A loja não abre fora do horário; o botão só pausa.
- Retenção de 90 dias.
- Mensalidade fixa por loja.

Em aberto: a cidade. Até lá, `America/Sao_Paulo` e bairros de exemplo. A mensalidade ainda não tem tabela no banco; o desenho da cobrança fica para quando for preciso.

## 17. Como rodar (fase B0)

Com o Docker ligado:

```
cp .env.example .env.local   # uma vez
npm run db:subir             # Postgres na porta 5433
npm run db:migrar
npm run db:seed
npm run dev
```

Mudou o esquema: `npm run db:gerar` e depois `npm run db:migrar`. O `npm run build` também precisa do banco no ar.

## 18. Situação da fase B1

Pronta: pedido conferido e gravado no servidor, acompanhamento pelo link e "meus pedidos". `npm test` cobre as regras.

Até a B2, o painel não recebe os pedidos dos clientes, e as alterações feitas nele (salvas no navegador) não valem na conferência do servidor. Para a B5: o limite por IP depende de o proxy preencher `x-forwarded-for`.

## 19. Situação das fases B2 e B3

Servidor pronto: login, cadastro, pedidos do lojista com polling e status, vendas, loja, cardápio, fotos e aprovação pelo admin. Falta ligar as telas do painel (front).

Ficaram de fora: `reordenar`, o CSV no servidor (o painel gera com `lib/vendas.ts`), limpeza de fotos que deixaram de ser usadas e Web Push (B5). Em produção, `FOTOS_DIR` precisa ser um volume com backup.

## 20. Publicação (parte da B5)

Docker, Caddy, backup e deploy prontos e testados localmente; passo a passo em `DEPLOY.md`. A imagem é montada fora do servidor, sem banco, e as páginas são geradas na subida (`--experimental-build-mode`, opção experimental do Next: conferir ao atualizar a versão).

## 21. Avisos por e-mail

E-mail ao dono da plataforma a cada loja cadastrada e pedido novo, por SMTP configurado no ambiente, sem dados do cliente. Envio depois da resposta, com teto por hora e por dia. Configuração em `DEPLOY.md`.
