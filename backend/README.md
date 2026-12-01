# Backend Ménagère Pro

API Laravel 13 (PHP 8.3) de Ménagère Pro. Elle sert la PWA (`../menagere-pro`) et le centre de pilotage HQ (`../pilotage`).

Le cahier des charges et le plan sont dans `../docs/PLAN-SOCLE-LARAVEL.md`.

## État : lot 1 du socle

| Fait | Détail |
|---|---|
| Squelette Laravel 13.44 | Sanctum, Horizon, Reverb installés ; Pest 4 et Larastan 3 pour la qualité |
| API versionnée | `GET /api/v1/sante` : base et cache vérifiés, version déployée, 503 sans détail technique en cas de panne |
| Langues | Français par défaut, anglais par `?lang=en` ou `Accept-Language` ; en-tête `Content-Language` |
| Erreurs | JSON `{ message }` traduit (401, 403, 404, 429, 500) |
| En-têtes de sécurité | `nosniff`, `DENY`, CSP stricte, `no-store`, HSTS en HTTPS |
| Image Docker | FrankenPHP, utilisateur `www-data`, rôles `app`, `worker`, `scheduler`, `reverb`, `migrate` |
| CI | `.github/workflows/backend.yml` : Pint, Larastan, `composer audit`, Pest sur PostgreSQL 16 et Redis 7, image construite et testée, publiée sur `ghcr.io` depuis `main` |

La suite (piles Portainer, connexion par SMS, profils, pièces, HQ) correspond aux lots 2 à 8 du plan.

## Travailler en local

Il faut PHP 8.3 et Composer. SQLite et le cache en base suffisent en local.

```bash
cp .env.example .env
composer install
php artisan key:generate
php artisan migrate
php artisan serve                     # http://localhost:8000/api/v1/sante
vendor/bin/pint && vendor/bin/phpstan analyse && vendor/bin/pest
```

Sous Windows, `pcntl` et `posix` sont déclarées dans `composer.json` (`config.platform`) : Composer installe Horizon et Reverb, qui ne tournent ensuite que dans le conteneur Linux.

## Image Docker

```bash
docker build -t menagere-pro-backend --build-arg APP_VERSION=$(git rev-parse HEAD) .
docker run -p 8080:8080 -e APP_KEY=base64:… -e DB_CONNECTION=pgsql -e DB_HOST=… menagere-pro-backend
```

| `CONTAINER_ROLE` | Lance |
|---|---|
| `app` (défaut) | FrankenPHP sur `:8080` ; migrations au démarrage si `RUN_MIGRATIONS=1` |
| `migrate` | `php artisan migrate --force`, puis s'arrête |
| `worker` | Horizon (files Redis) |
| `scheduler` | `schedule:work` |
| `reverb` | Reverb sur `:8081` |

Au démarrage, l'image met en cache la configuration, les routes et les événements. Le contrôle de santé du conteneur interroge `/up`.
