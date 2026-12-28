# Publicar o TapeFoods

Um VPS rodando Docker Compose com três serviços: o app (Next.js), o Postgres e o Caddy (HTTPS automático).

A imagem é montada **fora do servidor** (no GitHub Actions ou na sua máquina) e enviada por SSH. Ela é compilada sem banco; as páginas são geradas quando o contêiner sobe, com o catálogo de produção.

Em produção não existem lojas de exemplo nem contas de teste: o seed nem entra na imagem. O site começa vazio.

## 1. O que você precisa contratar

- **VPS** com Ubuntu 24.04, arquitetura x86 (amd64), 2 GB de memória ou mais. O app usou cerca de 520 MB ao subir nos testes.
- **Domínio**, com um registro `A` apontando para o IP do VPS. Sem registro `AAAA`, a menos que você configure IPv6.
- Um lugar **fora do servidor** para os backups (por exemplo, um bucket no Cloudflare R2 ou Backblaze B2).

## 2. Preparar o servidor (uma vez)

Como `root`:

```bash
apt update && apt upgrade -y
curl -fsSL https://get.docker.com | sh
apt install -y rclone ufw

adduser --disabled-password --gecos "" deploy
usermod -aG docker deploy          # quem está no grupo docker manda no servidor inteiro
mkdir -p /opt/tapefoods && chown deploy:deploy /opt/tapefoods && chmod 700 /opt/tapefoods

ufw allow OpenSSH && ufw allow 80 && ufw allow 443 && ufw --force enable
```

## 3. Chave SSH do deploy

Na sua máquina:

```bash
ssh-keygen -t ed25519 -f ~/.ssh/tapefoods_deploy -N "" -C deploy-tapefoods
cat ~/.ssh/tapefoods_deploy.pub     # copie
```

No servidor, cole a chave pública em `/home/deploy/.ssh/authorized_keys` (pasta com permissão 700, arquivo 600, dono `deploy`).

Depois, desligue o login por senha no SSH (`PasswordAuthentication no`), **só depois** de confirmar que entra com a chave.

## 4. Configuração

No servidor, como `deploy`, crie `/opt/tapefoods/.env` com o conteúdo de [`deploy/env.producao.example`](deploy/env.producao.example) preenchido:

```bash
chmod 600 /opt/tapefoods/.env
```

| Variável | O que é |
|---|---|
| `DOMINIO` | Ex.: `tapefoods.com.br` (sem `https://`) |
| `POSTGRES_PASSWORD` | `openssl rand -hex 24`. Não mude depois: o banco guarda a primeira |
| `BACKUP_SENHA` | Cifra os backups. **Guarde uma cópia fora do servidor** |
| `BACKUP_REMOTO` | Destino do rclone. Configure antes com `rclone config` |
| `BACKUP_DIAS` | Por quantos dias os backups ficam (padrão 14) |

## 5. Primeiro deploy

Na sua máquina, com o Docker ligado e a chave carregada (`ssh-add ~/.ssh/tapefoods_deploy`):

```bash
deploy/enviar.sh deploy@IP_DO_SERVIDOR v1.0.0
```

O envio leva alguns minutos, porque a imagem inteira vai por SSH. Depois, no servidor, crie o administrador (senha de 12 caracteres ou mais):

```bash
cd /opt/tapefoods
read -r -p "E-mail: " ADMIN_EMAIL; read -r -s -p "Senha: " ADMIN_SENHA; echo
export ADMIN_EMAIL ADMIN_SENHA
docker compose run --rm -e ADMIN_EMAIL -e ADMIN_SENHA app node_modules/.bin/tsx src/server/db/criar-admin.ts
unset ADMIN_EMAIL ADMIN_SENHA
```

Acesse `https://SEU_DOMINIO/admin`. As lojas se cadastram em `/painel` e aparecem depois que você aprova.

## 6. Deploy pelo GitHub (opcional)

Quando o repositório estiver no GitHub, em *Settings → Secrets and variables → Actions* crie:

| Segredo | Valor |
|---|---|
| `VPS_HOST` | IP ou nome do servidor |
| `VPS_USUARIO` | `deploy` |
| `VPS_CHAVE_SSH` | conteúdo de `~/.ssh/tapefoods_deploy` (a chave privada) |
| `VPS_KNOWN_HOSTS` | saída de `ssh-keyscan IP_DO_SERVIDOR` |

Use em `VPS_KNOWN_HOSTS` o mesmo endereço de `VPS_HOST`, e confira a impressão digital com a do servidor (`ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub`, rodado lá).

O deploy roda **só** quando você manda: *Actions → Deploy → Run workflow*, ou criando uma tag:

```bash
git tag v1.0.1 && git push origin v1.0.1
```

Ele executa o CI antes. Sem os quatro segredos, não faz nada. Para exigir uma aprovação manual, configure revisores no ambiente `producao`.

## 7. Backup

No servidor, como `deploy`, `crontab -e`:

```
30 4 * * * /opt/tapefoods/backup.sh >> /opt/tapefoods/backup.log 2>&1
```

Rode `./backup.sh` uma vez à mão e confira que os arquivos chegaram ao destino externo. O deploy também faz um backup antes de cada atualização.

Sem `BACKUP_REMOTO`, os arquivos ficam só no servidor e se perdem junto com ele.

### Restaurar

```bash
cd /opt/tapefoods
ls backups/                          # ou: rclone copy "r2:tapefoods-backup" backups
./restaurar.sh 20270101-043000       # pede confirmação e SUBSTITUI banco e fotos
```

Num servidor novo: faça os passos 2 a 5 (com a **mesma** `BACKUP_SENHA`), copie os arquivos para `backups/` e restaure. **Ensaie uma restauração antes de abrir ao público.**

## 8. Dia a dia

```bash
cd /opt/tapefoods
docker compose ps
docker compose logs -f app
./subir.sh v1.0.0      # volta para uma versão anterior (as 3 últimas ficam guardadas)
```

- Voltar a versão **não desfaz migrações**. Se uma migração foi o problema, restaure o backup feito antes do deploy.
- Durante a troca de versão o site fica fora por alguns segundos. Evite o horário de pico.
- Cadastre `https://SEU_DOMINIO/api/saude` num monitor de disponibilidade (UptimeRobot ou parecido).
- Atualize o sistema e as imagens de tempos em tempos: `apt upgrade` e `docker compose pull db caddy && docker compose up -d`.
- Não coloque CDN ou outro proxy na frente do Caddy sem configurar `trusted_proxies`: o limite de tentativas por IP depende do endereço real.

## Ainda falta antes de uma loja de verdade

Aviso de pedido com o celular bloqueado (Web Push), apagar dados de clientes após 90 dias e a página de aviso de privacidade.
