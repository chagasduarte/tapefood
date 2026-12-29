# Estilo do TapeFoods

Restaurante de cidade pequena do sertão. As cores vêm da foto da Pedra da Andorinha, em Taperuaba.

| Token | Cor | Uso |
|---|---|---|
| `ceu` | #1d4a7a | faixa do topo |
| `urucum` | #a3461c | botões e links de ação (o ocre da pedra) |
| `rapadura` | #f2b441 | destaque e nome do app sobre o azul |
| `pedra` / `pedra-luz` | #cb9459 / #f8dfa6 | sombra e luz do símbolo da pedra, só nele |
| `aberta` | #2d6a39 | loja aberta (mandacaru) |
| `erro` | #b3261e | só erros |
| `tinta` / `suave` | #2a211c / #665a50 | texto |
| `fundo` / `linha` | #f4f2ee / #e4ddd3 | página e divisórias |

- Letra: `font-placa` (Alfa Slab One) só no nome do app, das lojas e das seções do cardápio. Texto em Figtree.
- Marcas de restaurante: toldo da loja, toalha xadrez sob a faixa do céu, pontilhado entre prato e preço.
- O símbolo é a Pedra da Andorinha (`components/ui/Pedra.tsx`), sem outra pedra ou foto dela por perto. `Pedra` colorida ao lado do nome do app e em pé sobre a toalha na capa; `PedraContorno`, na cor do texto, em rodapé e telas vazias.
- Não esticar, girar, trocar as cores nem pôr sombra no símbolo. As fissuras são sempre `ceu`: sobre a faixa azul elas viram recorte.
- Loja sem foto mostra o prato com o desenho da categoria (`components/ui/Prato.tsx`).
- Só tema claro.

Este estilo nunca: usa degradê de enfeite, põe texto sobre a foto, usa `font-placa` em parágrafos ou botões.
