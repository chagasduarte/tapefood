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

Catálogo e pedidos dos clientes usam o banco. Login e painel ainda ficam no navegador: pedidos novos não aparecem no painel e o que se altera nele não chega à vitrine (fase B2). Lojas e produtos são fictícios.

Depois de mudar o formato dos dados, limpe o armazenamento do site no navegador.
