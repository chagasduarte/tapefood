#!/bin/sh
# Gera as páginas estáticas com o catálogo atual e só então atende.
set -e
node_modules/.bin/next build --experimental-build-mode generate
exec node_modules/.bin/next start -p 3000
