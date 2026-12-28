#!/usr/bin/env bash
# Roda NO SERVIDOR. SUBSTITUI o banco e as fotos atuais pelo conteúdo de um backup.
# Uso: ./restaurar.sh 20270101-030000
set -euo pipefail
cd "$(dirname "$0")"

quando=${1:?informe o carimbo do backup, ex.: 20270101-030000}
banco="backups/banco-$quando.dump.enc"
fotos="backups/fotos-$quando.tar.gz.enc"
[ -f "$banco" ] && [ -f "$fotos" ] || { echo "Não achei $banco e $fotos." >&2; exit 1; }
SENHA=$(sed -n 's/^BACKUP_SENHA=//p' .env); export SENHA
decifrar() { openssl enc -d -aes-256-cbc -pbkdf2 -pass env:SENHA -in "$1"; }
# confere a senha e os arquivos antes de apagar qualquer coisa
integro() { decifrar "$banco" 2>/dev/null | { head -c 5; cat >/dev/null; } | grep -q PGDMP && decifrar "$fotos" 2>/dev/null | gzip -t 2>/dev/null; }
integro || { echo "Senha errada ou backup corrompido. Nada foi alterado." >&2; exit 1; }

if [ "${CONFIRMAR:-}" != sim ]; then
  read -r -p "Isto APAGA os dados atuais. Digite sim para continuar: " r
  [ "$r" = sim ] || exit 1
fi

docker compose stop app
docker compose up -d --wait db
docker compose exec -T db psql -U tapefoods -d postgres -qc "drop database tapefoods with (force)" -c "create database tapefoods"
decifrar "$banco" | docker compose exec -T db pg_restore -U tapefoods -d tapefoods --exit-on-error
decifrar "$fotos" | docker compose run --rm -T --no-deps app sh -c 'find /dados/fotos -mindepth 1 -delete && tar -C /dados -xzf -'
docker compose up -d --wait app
echo "Restaurado: $quando"
