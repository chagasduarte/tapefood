# A imagem é compilada SEM banco. As páginas são geradas quando o contêiner sobe (deploy/iniciar.sh),
# já com o banco de verdade migrado.
FROM node:24-bookworm-slim AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

FROM base AS dependencias
COPY package.json package-lock.json ./
RUN npm ci

FROM dependencias AS build
COPY . .
RUN npx next build --experimental-build-mode compile && rm -rf .next/cache && npm prune --omit=dev

FROM base
ENV NODE_ENV=production FOTOS_DIR=/dados/fotos
# o volume de fotos herda o dono desta pasta
RUN mkdir -p /dados/fotos && chown node:node /dados/fotos
COPY --from=build --chown=node:node /app/package.json /app/next.config.ts /app/tsconfig.json ./
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/.next ./.next
COPY --from=build --chown=node:node /app/public ./public
COPY --from=build --chown=node:node /app/drizzle ./drizzle
# usados pela migração e pelo admin:criar, e o next precisa de src/app para gerar as páginas
COPY --from=build --chown=node:node /app/src ./src
COPY --chmod=755 deploy/iniciar.sh /usr/local/bin/iniciar
USER node
EXPOSE 3000
CMD ["iniciar"]
