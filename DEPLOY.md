# Publicar o TapeFoods

Roda no servidor com Docker (`~/apps/tapefoods`): o app e um Postgres. O HTTPS e o domínio são do túnel da Cloudflare.

## Publicar uma versão nova

```bash
git tag v0.1.1 && git push origin v0.1.1      # ou: Actions → Deploy → Run workflow
```

O GitHub roda o CI, monta a imagem e a publica em `ghcr.io/chagasduarte/tapefood`. Em até 5 minutos o watchtower do servidor troca o contêiner. Ao subir, ele aplica as migrações. O site fica fora por alguns segundos, então evite o horário de pico.

Antes de publicar uma versão que muda o banco, rode `./backup.sh` no servidor.

## Instalar (uma vez)

```bash
mkdir -p ~/apps/tapefoods && cd ~/apps/tapefoods
base=https://raw.githubusercontent.com/chagasduarte/tapefood/main/deploy
for f in docker-compose.yml env.producao.example backup.sh restaurar.sh; do curl -fsSO "$base/$f"; done
chmod +x backup.sh restaurar.sh
(umask 077; sed -e "s/^POSTGRES_PASSWORD=.*/POSTGRES_PASSWORD=$(openssl rand -hex 24)/" \
  -e "s/^BACKUP_SENHA=.*/BACKUP_SENHA=$(openssl rand -hex 24)/" env.producao.example > .env)
docker compose up -d --wait
```

Se o download responder `denied`, há um login antigo do `ghcr.io` no servidor. A imagem é pública, então baixe sem ele e suba de novo:

```bash
d=$(mktemp -d) && DOCKER_CONFIG=$d docker pull ghcr.io/chagasduarte/tapefood:latest; rm -rf $d
docker compose up -d --wait
```

No painel da Cloudflare (Zero Trust → Networks → Tunnels → seu túnel → Public Hostname), adicione o endereço desejado com o serviço `HTTP` `localhost:8070`.

## Administrador

```bash
cd ~/apps/tapefoods
read -r -p "E-mail: " ADMIN_EMAIL; read -r -s -p "Senha (12+): " ADMIN_SENHA; echo
export ADMIN_EMAIL ADMIN_SENHA
docker compose exec -e ADMIN_EMAIL -e ADMIN_SENHA app node_modules/.bin/tsx src/server/db/criar-admin.ts
unset ADMIN_EMAIL ADMIN_SENHA
```

Depois acesse `/admin`. As lojas se cadastram em `/painel` e aparecem depois de aprovadas. Não há lojas de exemplo em produção.

## Backup

`crontab -e`:

```
30 4 * * * $HOME/apps/tapefoods/backup.sh >> $HOME/apps/tapefoods/backup.log 2>&1
```

Os arquivos ficam cifrados em `backups/`. Para copiar para fora do servidor, instale e configure o `rclone` e preencha `BACKUP_REMOTO`. **Guarde a `BACKUP_SENHA` fora do servidor.**

Restaurar (SUBSTITUI banco e fotos, pede confirmação): `./restaurar.sh 20270101-043000`.

## Acesso pela rede local

Para acessar sem passar pela Cloudflare, ponha `ENDERECO=0.0.0.0` no `.env` do servidor e rode `docker compose up -d`: o site fica em `http://IP_DO_SERVIDOR:8070`. Sem HTTPS não há instalação como app, e as senhas trafegam sem criptografia na rede.

## Dia a dia

```bash
docker compose ps
docker compose logs -f app
```

Voltar de versão: ponha `VERSAO=v0.1.0` no `.env` e rode `docker compose up -d`. Isso não desfaz migrações; se for o caso, restaure um backup. Para voltar a atualizar sozinho, use `VERSAO=latest`.

## Ainda falta antes de uma loja de verdade

Aviso de pedido com o celular bloqueado (Web Push), apagar dados de clientes após 90 dias, aviso de privacidade e backup fora do servidor.
