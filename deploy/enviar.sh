#!/usr/bin/env bash
# Roda na sua máquina ou no GitHub Actions: monta a imagem, envia por SSH e sobe no servidor.
# Uso: deploy/enviar.sh usuario@servidor [versao]
set -euo pipefail
cd "$(dirname "$0")/.."

destino=${1:?informe usuario@servidor}
versao=${2:-$(git rev-parse --short HEAD)}
[[ $versao =~ ^[A-Za-z0-9_][A-Za-z0-9_.-]*$ ]] || { echo "Versão inválida: $versao" >&2; exit 1; }
pasta=${PASTA_REMOTA:-/opt/tapefoods}

docker build --platform "${PLATAFORMA:-linux/amd64}" -t "tapefoods-app:$versao" .
docker save "tapefoods-app:$versao" | gzip | ssh "$destino" 'gunzip | docker load'
# o .env e os backups do servidor não são tocados
scp deploy/docker-compose.yml deploy/Caddyfile deploy/env.producao.example deploy/subir.sh deploy/backup.sh deploy/restaurar.sh "$destino:$pasta/"
ssh "$destino" "cd '$pasta' && chmod +x *.sh && ./subir.sh '$versao'"
