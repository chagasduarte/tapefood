#!/usr/bin/env bash
# Roda NO SERVIDOR: coloca no ar uma versão cuja imagem já foi carregada.
# Uso: ./subir.sh <versao>      (para voltar atrás, use a versão anterior)
set -euo pipefail
cd "$(dirname "$0")"

versao=${1:?informe a versão}
[ -f .env ] || { echo "Falta o arquivo .env (veja env.producao.example)." >&2; exit 1; }
docker image inspect "tapefoods-app:$versao" >/dev/null 2>&1 || { echo "Imagem tapefoods-app:$versao não encontrada." >&2; exit 1; }

anterior=$(sed -n 's/^VERSAO=//p' .env)
export VERSAO=$versao

# 1. banco no ar e, se já havia uma versão, backup antes de mexer no esquema
docker compose up -d --wait db
[ "$anterior" = local ] || [ -z "$anterior" ] || ./backup.sh
# 2. migrações antes de trocar o app; se falharem, a versão antiga segue no ar
docker compose run --rm migrar
# 3. troca e espera responder
if ! docker compose up -d --wait --wait-timeout 180 app caddy; then
  docker compose logs --tail 50 app >&2
  echo "A versão $versao não subiu. Para voltar: ./subir.sh ${anterior:-?}" >&2
  exit 1
fi

if grep -q '^VERSAO=' .env; then sed -i.bak "s/^VERSAO=.*/VERSAO=$versao/" .env && rm .env.bak; else echo "VERSAO=$versao" >> .env; fi
# guarda as 3 imagens mais novas, para dar para voltar
docker images tapefoods-app --format '{{.Tag}}' | tail -n +4 | while read -r t; do docker image rm "tapefoods-app:$t" >/dev/null || true; done
echo "No ar: $versao"
