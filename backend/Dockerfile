# syntax=docker/dockerfile:1.7
# Image unique du backend Ménagère Pro (PHP 8.3, Laravel 13, FrankenPHP).
# Le même image joue 4 rôles selon CONTAINER_ROLE : app (HTTP), worker (Horizon), scheduler, reverb (temps réel).
# Construite par .github/workflows/backend.yml et publiée sur ghcr.io ; utilisée par les piles Portainer (lot 2).

ARG PHP_VERSION=8.3

# ---------- Dépendances PHP (sans outils de développement) ----------
FROM composer:2 AS vendor
WORKDIR /app
COPY composer.json composer.lock ./
RUN composer install --no-dev --no-scripts --no-autoloader --prefer-dist --no-interaction --no-progress
COPY . .
RUN composer dump-autoload --no-dev --optimize --classmap-authoritative --no-scripts

# ---------- Image d'exécution ----------
FROM dunglas/frankenphp:1-php${PHP_VERSION} AS app

ARG APP_VERSION=dev
ENV APP_VERSION=${APP_VERSION} \
    APP_ENV=production \
    APP_DEBUG=false \
    LOG_CHANNEL=stderr \
    SERVER_NAME=":8080" \
    CONTAINER_ROLE=app

# extensions : PostgreSQL, Redis, signaux (Horizon, Reverb), langues, archives (exports), cache d'opcodes
RUN install-php-extensions pdo_pgsql redis pcntl posix intl zip bcmath opcache \
    && cp "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini" \
    && apt-get update && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/*

COPY docker/php.ini "$PHP_INI_DIR/conf.d/zz-menagere-pro.ini"
COPY docker/Caddyfile /etc/frankenphp/Caddyfile
COPY docker/entrypoint.sh /usr/local/bin/menagere-pro-entrypoint

WORKDIR /app
COPY --from=vendor /app /app

# utilisateur sans privilèges : écrit seulement dans storage/, bootstrap/cache/ et les dossiers de Caddy
RUN chmod +x /usr/local/bin/menagere-pro-entrypoint \
    && mkdir -p storage/framework/cache storage/framework/sessions storage/framework/views storage/logs bootstrap/cache /data/caddy /config/caddy \
    && chown -R www-data:www-data storage bootstrap/cache /data /config \
    && rm -f .env
USER www-data

EXPOSE 8080 8081
HEALTHCHECK --interval=15s --timeout=5s --start-period=30s --retries=3 \
    CMD [ "sh", "-c", "[ \"$CONTAINER_ROLE\" != app ] || curl -fsS http://127.0.0.1:8080/up >/dev/null" ]

ENTRYPOINT ["menagere-pro-entrypoint"]
