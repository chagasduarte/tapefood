#!/usr/bin/env bash
# Roda NO SERVIDOR (cron diário): banco e fotos, cifrados, em ./backups.
set -euo pipefail
cd "$(dirname "$0")"
umask 077

ler() { sed -n "s/^$1=//p" .env; }
senha=$(ler BACKUP_SENHA)
remoto=$(ler BACKUP_REMOTO)
dias=$(ler BACKUP_DIAS)
[ -n "$senha" ] || { echo "Defina BACKUP_SENHA no .env." >&2; exit 1; }
export SENHA=$senha

quando=$(date +%Y%m%d-%H%M%S)
mkdir -p backups
cifrar() { openssl enc -aes-256-cbc -pbkdf2 -salt -pass env:SENHA; }
# escreve num .parcial: um backup interrompido nunca parece completo
docker compose exec -T db pg_dump -U tapefoods -Fc tapefoods | cifrar > "backups/banco-$quando.dump.enc.parcial"
docker compose run --rm -T --no-deps app tar -C /dados -czf - fotos | cifrar > "backups/fotos-$quando.tar.gz.enc.parcial"
for f in backups/*-"$quando".*.parcial; do mv "$f" "${f%.parcial}"; done

if [ -n "$remoto" ]; then
  rclone copy backups "$remoto" --include "*-$quando.*"
  # o mesmo prazo vale lá fora: backup guarda dado pessoal
  rclone delete "$remoto" --min-age "${dias:-14}d"
fi
find backups -type f -mtime +"${dias:-14}" -delete
echo "Backup $quando pronto."
