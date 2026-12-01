#!/bin/sh
# Démarrage du conteneur selon CONTAINER_ROLE : app | worker | scheduler | reverb | migrate
set -e

cd /app

# caches de configuration, routes et événements (les variables d'environnement sont lues ici)
php artisan config:cache --no-interaction >/dev/null
php artisan route:cache --no-interaction >/dev/null
php artisan event:cache --no-interaction >/dev/null

case "${CONTAINER_ROLE:-app}" in
  app)
    # migrations au démarrage seulement si RUN_MIGRATIONS=1 (une seule instance, ou service « migrate » dédié)
    if [ "${RUN_MIGRATIONS:-0}" = "1" ]; then php artisan migrate --force --no-interaction; fi
    exec frankenphp run --config /etc/frankenphp/Caddyfile
    ;;
  migrate)
    exec php artisan migrate --force --no-interaction
    ;;
  worker)
    exec php artisan horizon
    ;;
  scheduler)
    exec php artisan schedule:work
    ;;
  reverb)
    exec php artisan reverb:start --host=0.0.0.0 --port="${REVERB_SERVER_PORT:-8081}"
    ;;
  *)
    exec "$@"
    ;;
esac
