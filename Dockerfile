FROM node:22-bookworm-slim AS deps
# python3/make/g++ : nécessaires UNE fois, pour compiler sqlite3 depuis les sources.
# Sans ça, npm télécharge un binaire tout prêt compilé avec une glibc plus récente que celle de
# cette image, ce qui provoque "GLIBC_2.38 not found" au démarrage. Recompiler ici l'évite, et
# cette étape ("deps") ne part pas dans l'image finale : elle ne l'alourdit pas.
RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev && npm rebuild sqlite3 --build-from-source

FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg git ca-certificates \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN mkdir -p auth downloads plugins && chown -R node:node /app
USER node
ENV NODE_ENV=production
EXPOSE 3000
HEALTHCHECK --interval=60s --timeout=5s --start-period=60s CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "index.js"]
