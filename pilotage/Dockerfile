# Centre de pilotage HQ · image de production (Fly.io, Railway, VPS… : tout hébergeur Docker avec disque permanent)
# Construire depuis le dossier pilotage :  docker build -t menagere-pro-hq .
# Lancer :  docker run -d -p 5180:5180 -v hq-data:/data --env-file .env menagere-pro-hq
# Le serveur refuse de démarrer sans APP_KEY (et sans les secrets requis) : voir .env.example.
FROM node:24-alpine

ENV NODE_ENV=production \
    PORT=5180 \
    HOST=0.0.0.0 \
    DATA_DIR=/data \
    DEMO_OPERATORS=0

# su-exec : le disque monté par l'hébergeur appartient souvent à root ; on corrige ses droits
# au démarrage, puis le serveur tourne sous l'utilisateur « node » (jamais en root)
RUN apk add --no-cache su-exec

WORKDIR /app
# aucune dépendance npm (SQLite intégré à Node) : on copie seulement le code
COPY --chown=node:node . .
RUN mkdir -p /data && chown node:node /data && rm -f .env

VOLUME ["/data"]
EXPOSE 5180

# PORT peut être imposé par l’hébergeur
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:${PORT}/api/health" || exit 1

CMD ["sh", "-c", "chown -R node:node \"$DATA_DIR\" && exec su-exec node node server.js"]
