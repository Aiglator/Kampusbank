# KampusBank : API Express (back/) qui sert aussi l'interface (maquette/)
FROM node:22-bookworm-slim

WORKDIR /app

# Dépendances (outils de build compris : TypeScript et Prisma)
COPY back/package.json back/package-lock.json back/
RUN cd back && npm ci

COPY prisma prisma
COPY back back
COPY maquette maquette
COPY database.sql database.sql
COPY deploy deploy

# Client Prisma (non versionné) puis compilation TypeScript -> back/dist.
# L'URL n'est lue que pour valider la config : aucune connexion pendant le build.
RUN cd back \
    && K_BACK_DATABASE_URL="mysql://build:build@localhost:3306/build" npx prisma generate \
    && npm run build

ENV K_BACK_NODE_ENV=prod
EXPOSE 3000

WORKDIR /app/back
CMD ["sh", "/app/deploy/entrypoint.sh"]
