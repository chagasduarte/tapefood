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

## Contas

Lojistas de teste (só em banco local): `<slug-da-loja>@exemplo.com`, por exemplo `lanche-da-praca@exemplo.com`, com a senha de `SEED_SENHA` do `.env.example`. Se o seu `.env.local` é antigo, copie essa linha para ele e rode `npm run db:seed`.

Admin: `ADMIN_EMAIL=... ADMIN_SENHA=... npm run admin:criar`.

## Telas

Vitrine em `/`, painel do lojista em `/painel` e aprovação de lojas em `/admin`.

## O que ainda falta

Publicação com HTTPS, backup, aviso de pedido com o celular bloqueado e aviso de privacidade (fase B5). Lojas e produtos são fictícios.

## Publicar

Passo a passo do servidor, deploy e backup em [`DEPLOY.md`](DEPLOY.md). O CI roda em `.github/workflows/ci.yml`.
