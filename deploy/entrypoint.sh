#!/bin/sh
# Démarrage en conteneur : variables de l'hébergeur -> variables de l'application,
# initialisation de la base si elle est vide, puis lancement de l'API.
set -e

export K_BACK_DATABASE_URL="${K_BACK_DATABASE_URL:-$DATABASE_URL}"
export K_BACK_PORT="${PORT:-${K_BACK_PORT:-3000}}"

# Journal MongoDB facultatif : on reprend l'URL fournie par l'hébergeur si elle existe
if [ -z "$K_BACK_MONGO_URL" ]; then
    K_BACK_MONGO_URL="${MONGO_URL:-${MONGODB_URI:-$MONGODB_URL}}"
    [ -n "$K_BACK_MONGO_URL" ] && export K_BACK_MONGO_URL
fi

node /app/deploy/init-db.mjs
exec node /app/back/dist/server.js
