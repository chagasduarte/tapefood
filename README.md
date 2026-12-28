# TapeFoods

Delivery para o comércio da cidade. Planos em `PLANO-FRONT.md` e `PLANO-BACK.md`.

## Rodar (com o Docker ligado)

```
npm install
cp -n .env.example .env.local
npm run db:subir
npm run db:migrar
npm run db:seed
npm run dev
```

Vitrine em http://localhost:3000 e painel em http://localhost:3000/painel. O build também precisa do banco no ar.

## O que ainda é demonstração

O catálogo vem do banco, mas pedidos, login e alterações do painel ficam no navegador. Lojas e produtos são fictícios.

Depois de mudar o formato dos dados, limpe o armazenamento do site no navegador.
