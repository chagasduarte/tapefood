# TapeFoods: plano do front-end

Marketplace de delivery para os pequenos comércios da cidade, sem as taxas abusivas.
Meta de escala: até 100 pessoas simultâneas.

## 1. Decisões técnicas

| Tema | Escolha | Por quê |
|---|---|---|
| Framework | Next.js (App Router) + TypeScript | Link de loja compartilhado no WhatsApp aparece com nome e foto; dá para começar o back no mesmo projeto |
| Estilo | Tailwind CSS, componentes próprios | Rápido de montar, visual consistente |
| Instalação | PWA | Cliente e lojista instalam no celular, sem loja de aplicativos |
| Dados agora | Mock atrás de uma camada de serviços, salvo no navegador | O front funciona sem back; depois troca só essa camada |
| Formulários | React Hook Form + Zod | Validação reaproveitável no back |
| Gráficos | Barras em HTML e CSS | Só há gráficos simples; dispensa biblioteca |

Um único projeto com três áreas separadas por rota. Celular em primeiro lugar.

## 2. Telas

### Cliente
| Rota | Conteúdo |
|---|---|
| `/` | Busca, categorias, lojas abertas e fechadas |
| `/loja/[slug]` | Capa, horário, taxa de entrega, cardápio por seção |
| Modal de produto | Foto, adicionais, observação, quantidade |
| `/carrinho` | Itens e subtotal (uma loja por pedido) |
| `/checkout` | Nome, telefone, endereço com bairro, entrega ou retirada, pagamento |
| `/pedido/[id]` | Status do pedido e botão de WhatsApp da loja |
| `/meus-pedidos` | Histórico e "pedir de novo" |

### Lojista: catálogo e operação
| Rota | Conteúdo |
|---|---|
| `/painel/entrar` | Login (simulado nesta fase) e cadastro da loja |
| `/painel/pedidos` | Novos, em preparo, saiu para entrega, concluídos; aviso sonoro |
| `/painel/catalogo` | Seções, produtos, fotos, preços, adicionais, pausar item |
| `/painel/loja` | Dados, horários, taxa por bairro, formas de pagamento, abrir ou fechar |

### Lojista: resultados
| Rota | Conteúdo |
|---|---|
| `/painel/vendas` | Faturamento, número de pedidos, ticket médio, por dia, semana e mês |
| | Produtos mais vendidos, horários de pico, formas de pagamento, cancelamentos |
| | Exportar CSV |

### Administrador da plataforma (última fase)
`/admin`: aprovar e bloquear lojas, ver volume geral.

## 3. Regras de negócio que afetam o front
- Carrinho aceita itens de uma loja só.
- Loja fechada mostra o cardápio, mas não aceita pedido.
- Pagamento na entrega (dinheiro com troco, cartão na maquininha) ou Pix direto para a loja. Sem gateway no início.
- Taxa de entrega definida por bairro; a entrega é por conta da loja.
- Status: recebido → em preparo → saiu para entrega → concluído, ou cancelado.
- Valores guardados em centavos.
- O pedido guarda o preço do momento da compra.

## 4. Estrutura de pastas

```
src/
  app/
    (cliente)/        # home, loja, carrinho, checkout, pedidos
    painel/           # pedidos, catalogo, loja, vendas
    admin/
  components/         # ui, cliente, painel
  lib/
    types.ts          # Loja, Produto, Adicional, Pedido, Cliente
    services/         # interfaces usadas pelas telas
    mock/             # dados de exemplo
```

## 5. Fases

| Fase | Entrega | Pronto quando |
|---|---|---|
| 0. Base | Projeto, tema, tipos, dados de exemplo | Roda localmente |
| 1. Vitrine | Home, loja, produto | Dá para navegar pelos cardápios no celular |
| 2. Pedido | Carrinho, checkout, acompanhamento | Um pedido é feito do início ao fim |
| 3. Painel | Pedidos, catálogo, configurações da loja | O pedido do cliente aparece no painel e muda de status |
| 4. Vendas | Indicadores e gráficos | Números batem com os pedidos |
| 5. Acabamento | PWA, estados vazios e de erro, acessibilidade, admin | Pronto para mostrar a um comerciante |

Depois da fase 3, vale mostrar a dois ou três comerciantes antes de continuar.

Limite desta fase: sem back, os dados ficam só no aparelho. Serve para demonstrar, não para vender de verdade.

## 6. Fora do escopo por enquanto
Back-end, banco, pagamento online, rastreio do entregador no mapa, cupons, avaliações, aplicativo nativo.

## 7. Em aberto
1. O nome é TapeFoods? Já há logo ou cores?
2. Quem entrega: cada loja ou entregadores da plataforma? (plano assume a loja)
3. Como a plataforma se sustenta: mensalidade, taxa pequena ou nada?
4. Só comida, ou também mercado, farmácia e outros?
5. Cliente precisa de conta? (plano assume que não: nome e telefone bastam)
