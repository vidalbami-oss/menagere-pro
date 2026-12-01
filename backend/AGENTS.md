# Backend Ménagère Pro (Laravel 13)

Consignes pour travailler dans `backend/`. Le contexte complet est dans `docs/PLAN-SOCLE-LARAVEL.md`, à la racine du dépôt.

## Règles du projet

- **Langue** : code et identifiants métier en français (`SanteController`, `api.erreurs.introuvable`). Chaque message de l'API existe en français (`lang/fr`, on tutoie la ménagère) et en anglais (`lang/en`).
- **API** : toujours sous `/api/v1/…` (`routes/api.php`). Les erreurs sont en JSON `{ message }`, traduites, sans aucun détail technique (`bootstrap/app.php`).
- **Tests** : Pest, un test par comportement, dans `tests/Feature`. Chaque route qui lit des données doit avoir un test prouvant qu'un autre profil n'y a pas accès (cahier N-08).
- **Avant d'envoyer** : `vendor/bin/pint`, `vendor/bin/phpstan analyse`, `vendor/bin/pest`. La CI (`.github/workflows/backend.yml`) refait les trois et ajoute les tests sur PostgreSQL et Redis.
- **Configuration** : jamais `env()` hors de `config/` (la configuration est mise en cache en production).
- **Secrets** : jamais dans le dépôt. `.env` est ignoré ; les piles Portainer ont leurs propres secrets.

## Outils sur un poste Windows

Les extensions `pcntl` et `posix` (Horizon, Reverb) n'existent pas sous Windows. Elles sont déclarées dans `composer.json` (`config.platform`) et présentes dans l'image Docker Linux. Horizon et Reverb ne se lancent donc que dans le conteneur.
