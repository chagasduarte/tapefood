#!/bin/sh
# Aplica as migrações, gera as páginas com o catálogo atual e só então atende.
# Se a migração falhar, o contêiner não sobe.
set -e
node_modules/.bin/tsx src/server/db/migrar.ts
node_modules/.bin/next build --experimental-build-mode generate
exec node_modules/.bin/next start -p 3000
