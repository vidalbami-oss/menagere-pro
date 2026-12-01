# Ménagère Pro HQ · pilotage interne connecté en temps réel

HQ est la tour de contrôle interne de l'équipe : une PWA installable, séparée de l'application Ménagère Pro et connectée à elle en temps réel. Elle ne doit jamais être exposée au public.

**Sessions de l'application (sécurité)** : la clé `APP_KEY` est publique (elle est lisible dans l'appli) et n'identifie que le canal. Chaque téléphone reçoit un jeton de session après un code vérifié (SMS, WhatsApp ou e-mail) ou une connexion Google (`/api/otp/verify`, `/api/auth/google`). Sans ce jeton, aucun événement ni aucune pièce n'est accepté. Chaque numéro cité dans un événement doit être celui de la session, et l'identité (KYC) exige un numéro vérifié par SMS. Le flux des décisions s'ouvre avec un ticket de 60 s (`POST /api/app/ticket`) et ne reçoit que les décisions de ce téléphone. Tests : `node tools/securite-test.js`, `node tools/e2e.js`.

La conformité est décrite dans [KYC-AML.md](KYC-AML.md) : vérification d'identité, règles anti-blanchiment, déclarations de soupçon et rôle « Conformité ».

## Lancer

```
npm ci
node server.js --dev
```

- **Prérequis** : Node 22 ou plus récent (Node 24 recommandé). Dépendances : `pg` (PostgreSQL), `@electric-sql/pglite` (PostgreSQL local, en WebAssembly), `@vercel/blob` et `@vercel/functions`.
- **Adresse** : http://localhost:5180
- **Base locale** : sans `DATABASE_URL`, la base est PGlite, dans `data/pglite/` (même dialecte SQL que la production). `DB_MEMORY=1` : base en mémoire, effacée à l'arrêt. L'ancienne base `data/hq.sqlite` n'est plus lue.
- **Premier démarrage** : en développement, les comptes opérateurs sont affichés une seule fois dans la console (voir `ADMIN_PASSWORD` et `DEMO_OPERATORS`). En production, aucun mot de passe n'est jamais affiché (voir « En ligne »).
- **Sans serveur** : l'interface affiche « Serveur indisponible » avec un bouton « Réessayer ». Aucune donnée fictive n'est jamais affichée.
- **Tests** : `node tools/e2e.js` (serveur local, base en mémoire) ; contre un déploiement, voir l'en-tête du fichier.

## Architecture

```
 Application Ménagère Pro (PWA / APK)          Back-end de l'app (à venir)
   js/sync.js                                      │
   ├─ POST /api/events      (X-App-Key) ──┐        │ POST /api/webhooks/app  (X-MP-Signature HMAC)
   ├─ POST /api/uploads     (X-App-Key) ──┤        │   (fichiers > 3,5 Mo : en morceaux)
   └─ SSE /api/stream?client=app ◀─┐      ▼        ▼
                                   │   ┌────────────────────────────────────────────────┐
                                   │   │ backend/http.js : api/index.js (Vercel)        │
                                   │   │                ou server.js (Node local)       │
                                   │   │  validation → déduplication (events.id)        │
                                   │   │  → journal « events » (seq) → projection SQL   │
                                   └───┤  décisions : RBAC + périmètre → audit chaîné   │──▶ webhook sortant APP_WEBHOOK_URL
                                       │  PostgreSQL (Neon ; PGlite en local)           │    (signé, nouvelles tentatives)
                                       │  pièces : Vercel Blob privé (disque en local)  │
                                       └──────────────┬─────────────────────────────────┘
                                                      │ sondage GET /api/events?after=&audit=&decision=&aml= (~3 s)
                                                      ▼
                                       HQ (PWA) : js/source.js → PL.loadState / feedServer / pushAudit → js/app.js
```

**Fiabilité du temps réel**
- **Aucun état en mémoire** : sur Vercel, chaque requête peut tomber sur une autre instance. Sessions, compteurs du bouclier, bannissements, présence et décisions à diffuser sont en base.
- **Déduplication** : chaque événement porte un `id` unique (`ON CONFLICT DO NOTHING`). Un doublon (nouvel essai réseau, double canal) est ignoré ; la réponse indique `duplicates`.
- **Ordre et reprise** : chaque événement reçu est numéroté (`seq`), sous un verrou PostgreSQL : les numéros sont validés dans l'ordre, et un client qui lit « après n » ne saute rien. HQ sonde `GET /api/events?after=<seq>` environ toutes les 3 s.
- **Sondage** : la même requête rapporte les lignes d'audit (`audit=`), les décisions des autres opérateurs (`decision=`), les nouvelles alertes AML (`aml=`) et la présence. Les curseurs de départ viennent de `GET /api/state` (`cursors`).
- **Application** : `GET /api/stream?client=app` est un flux SSE qui lit la table `app_decisions` toutes les 3 s. Il se ferme de lui-même avant la durée maximale d'une fonction (50 s), et `EventSource` se reconnecte avec `Last-Event-ID`.
- **Reconnexion** : délai croissant (1,5 s à 20 s). À chaque retour, HQ recharge `GET /api/state`, la source de vérité, puis reprend le sondage.
- **Mise à jour sans rechargement** : chaque événement ajoute aussitôt une ligne au fil (libellé calculé par le serveur). L'état complet est rechargé, regroupé toutes les 350 ms : tableaux et indicateurs restent exacts.
- **Hors ligne** : la PWA détecte le hors ligne et affiche un bandeau. Les décisions attendent dans une file locale (`pl.outbox`) et partent seules au retour du réseau. Les refus du serveur sont signalés.
- **Service worker** : `sw.js` garde l'interface en cache et ne met jamais `/api/` en cache.
- **Transports** (`js/config.js`) : `poll` (défaut, seul possible sur Vercel), et pour le serveur Node local seulement : `sse` ou `ws` (WebSocket RFC 6455 intégré).

## Sécurité

**Opérateurs**
- E-mail et mot de passe, stockés en `scrypt`.
- Jeton porteur aléatoire, dont seule l'empreinte SHA-256 est en base ; durée `TOKEN_TTL_H`.
- Connexion limitée à 5 essais par minute et par adresse IP. Les échecs sont audités.

**Flux en direct (serveur local)** : `EventSource` et `WebSocket` ne pouvant pas envoyer d'en-tête, HQ obtient d'abord un ticket signé (`POST /api/auth/stream-ticket`), valable 60 s et utilisable une seule fois (usage vérifié en base). Sur Vercel, le sondage passe par l'en-tête `Authorization` habituel.

**RBAC**

| Rôle | Permissions |
|---|---|
| `superviseur` | toutes (`*`), dont la gestion des opérateurs |
| `validation` | lire, décider tous les dossiers, vérifier le registre du commerce, contrôler les articles, lire l'audit et le chat |
| `support` | lire, chat (lecture et intervention), relance des ruptures, audit |
| `logistique` | lire, décider les dossiers livreur et préparateur seulement, relances, chat |
| `lecture` | lecture seule |

**Périmètre** : chaque opérateur a des espaces (`*` ou profils : `grossiste`, `boutiquier`, `menage`, `preparateur`, `livreur`) et des zones (`*` ou communes). Le serveur filtre l'état, le flux et les décisions : un dossier hors périmètre est invisible, et toute décision sur lui renvoie 403. L'interface masque les espaces et désactive les boutons non permis.

**Règles des décisions, imposées par le serveur**

| Profil | Contrôles obligatoires pour valider |
|---|---|
| Grossiste | `rccm` si un registre du commerce est renseigné, sinon `loc` (localisation vérifiée) ; plus `id` |
| Boutiquier | `photo` + `prix` |
| Préparateur | `id` + `photo` + `entretien` |
| Livreur | `plaque` + `etat` + `papiers` |

- Refuser ou demander une pièce exige un motif, qui est envoyé à la personne.
- Un dossier déjà décidé renvoie 409.

**Audit**
- Table en ajout seul : des déclencheurs SQL bloquent toute modification ou suppression.
- Chaque ligne est chaînée : `hash = SHA-256(hash précédent + contenu)`. `GET /api/audit/verify` recalcule la chaîne et indique la première ligne altérée.
- On y trouve : connexions (réussies ou refusées), décisions, registre vérifié, articles, interventions dans le chat, relances, gestion des opérateurs, avec l'heure, l'opérateur, la cible, le détail et l'adresse IP.

**Canal application**
- En-tête `X-App-Key` (`APP_KEY`), limite de débit, types d'événements validés, taille limitée.
- Une clé présente dans l'APK n'est pas un secret. En production, faire passer les événements par le back-end de l'app, en webhook signé (`WEBHOOK_SECRET`).

**Fichiers**
- Types autorisés : jpeg, png, webp, heic, pdf, mp4, mov, webm. Taille par type (`UPLOAD_MAX_IMAGE_MB`, `UPLOAD_MAX_PDF_MB`, `MAX_UPLOAD_MB` pour la vidéo), empreinte SHA-256 enregistrée.
- Quotas : espace total `UPLOAD_QUOTA_MB` (507 au-delà), volume par IP sur 24 h `UPLOAD_IP_DAILY_MB` (429, compté en base). Les pièces jamais rattachées à un dossier, ou jamais terminées, sont supprimées après `UPLOAD_ORPHAN_H` heures (maintenance horaire).
- Stockage **privé** : Vercel Blob en accès `private` (magasin privé, `BLOB_READ_WRITE_TOKEN`), sinon `data/uploads` en local. Le chemin de stockage est aléatoire et jamais envoyé au navigateur.
- Envoi en morceaux : une requête vers une fonction Vercel est limitée à 4,5 Mo. Au-delà de 3,5 Mo, l'app envoie `POST /api/uploads?…&size=<total>` puis `POST /api/uploads/<id>?part=1, 2…`. La pièce n'est lisible qu'une fois complète.
- Lecture seulement par liens signés et expirants (`/api/files/<id>?exp=&sig=`, 6 h) : le serveur relit la pièce dans le stockage privé. `Range` est pris en charge pour la vidéo.

**En-têtes HTTP** : `Content-Security-Policy` (`self`), `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, HSTS en production, et CORS piloté par `CORS_ORIGINS` (`*` refusé en production).

**Bouclier (blocage automatique et alertes)** — `backend/shield.js`, `backend/alerts.js`
- Compteurs (débit, échecs, alertes) en base (`security_hits`), partagés par toutes les instances, comme la liste noire (`security_bans`).
- Adresse IP : sur Vercel, `X-Real-IP` posé par Vercel ; ailleurs `X-Forwarded-For` ignoré, sauf derrière `TRUST_PROXY` proxys de confiance.
- Verrouillage `LOCK_MINUTES` après `LOGIN_MAX_FAILS` échecs : connexion (par IP **et** par compte, même réponse que l'e-mail existe ou non, scrypt factice pour les e-mails inconnus), clé application, ticket de flux, lien de fichier signé.
- Requêtes suspectes bloquées avant la logique métier : scan (`.env`, `wp-admin`, `.git`, `*.php`…), injection SQL, XSS, remontée de dossiers, commandes système, dans l'adresse, les en-têtes et les corps JSON. Un événement de l'app piégé est refusé seul (sans bannissement : les IP mobiles sont partagées).
- Bannissement : `BAN_STRIKES` alertes critiques en 10 min → IP bannie `BAN_MINUTES` (403 partout, gardé en base dans `security_bans`, survit au redémarrage). `SECURITY_ALLOWLIST` n'est jamais banni.
- Opérateur : 5 refus d'accès en 10 min → sessions révoquées et compte suspendu `LOCK_MINUTES` ; jeton réutilisé avec une autre IP **et** un autre navigateur → session révoquée.
- Débit : `API_RATE_PER_MIN` par IP sur `/api/`, plus des limites par route (connexion, événements, téléversements).
- Alertes : chaque incident va dans `security_logs` (ajout seul), dans la console (`[SECURITY_ALERT] {json}`), vers `SECURITY_ALERT_WEBHOOK_URL` (Slack `text`, Discord `content`, ou `alert` structuré ; signé `X-MP-Signature` si `SECURITY_ALERT_WEBHOOK_SECRET`), et en direct aux superviseurs (canal `securite`).
- Supervision : `GET /api/security` (incidents et bannissements), `POST /api/security/unban { cle: "ip:…" | "op:…", motif }` (inscrit au journal d'audit).

## Données

Le schéma complet est dans `backend/schema.sql`, et les types dans `backend/types.d.ts`.

| Domaine | Tables |
|---|---|
| Journal | `events` (id unique, seq, type, source, données JSON) |
| Dossiers | `dossiers` (statut, contrôles, décision), avec une table par profil : `grossistes` (GPS, `rccm` facultatif, `rccm_verifie`, par qui, quand), `boutiques` + `articles` (photo, prix, prix de référence, contrôle), `menages` (téléphone unique, `otp_valide`, photo, zone, dernier mode de Liste Magique), `preparateurs`, `livreurs` (vidéo de la moto, durée) |
| Activité | `lots`, `disponibilites`, `prix_modifies`, `ruptures` (prévenus, acceptés, retirés), `listes_magiques` (texte, photo JPEG, scan, dictée), `commandes`, `notifications`, `chat_messages` (rôles seulement, numéros masqués), `accuses_reception` (sonnerie des commandes) |
| Équipe | `operateurs`, `sessions`, `audit`, `sortie_webhooks` |
| Pièces | `fichiers`, `fichier_parts` (morceaux et chemin privé dans le stockage) |
| Temps réel | `app_decisions` (décisions lues par le flux de l'app), `presence` |
| Bouclier | `security_logs`, `security_bans`, `security_hits` |
| Technique | `hq_meta` (version du schéma, dernières maintenances) |

## Points d'entrée

**Application**

| Méthode et route | Authentification | Rôle |
|---|---|---|
| `POST /api/events` | `X-App-Key` | Lot d'événements (200 maximum) → `{ received, duplicates, rejected }` |
| `POST /api/uploads?ref=&label=[&size=]` | `X-App-Key` | Corps brut (fichier ou 1er morceau), `Content-Type` = type du fichier → `{ id, complete, next }` |
| `POST /api/uploads/<id>?part=n` | `X-App-Key` | Morceau suivant (4,4 Mo au plus sur Vercel) |
| `POST /api/webhooks/app` | `X-MP-Signature` | Événements poussés par le back-end de l'app |
| `GET /api/stream?client=app&key=` | clé | Décisions en direct pour l'application |

**Opérateurs** (en-tête `Authorization: Bearer <jeton>`)

| Méthode et route | Rôle |
|---|---|
| `POST /api/auth/login` | `{ email, password }` → `{ token, expiresAt, me }` |
| `POST /api/auth/logout` · `GET /api/me` | Fin de session · profil courant |
| `POST /api/auth/stream-ticket` | Ticket de flux (60 s, usage unique) |
| `GET /api/stream?ticket=&after=` | Flux SSE (serveur local seulement) |
| `GET /api/ws?ticket=&after=` | Flux WebSocket (serveur local seulement) |
| `GET /api/state` | État complet filtré par périmètre (forme de l'interface), avec `cursors` |
| `GET /api/events?after=&audit=&decision=&aml=` | Sondage : événements, audit, décisions, alertes AML, présence |
| `GET /api/cron/maintenance` | Tâche planifiée Vercel (`Authorization: Bearer CRON_SECRET`) |
| `POST /api/decisions` | `{ target, action, checks?, reason?, articleId?, ok? }` ; actions `valider`, `demander`, `refuser`, `rccm`, `article`, `alerte` |
| `GET /api/audit?operateur=&action=&since=&limit=` | Journal d'audit |
| `GET /api/audit/verify` | Intégrité de la chaîne |
| `POST /api/operateurs` · `PATCH /api/operateurs/:id` | Gestion des opérateurs (superviseur) |
| `GET /api/health` | État du serveur, sans authentification |

**Exemples**

```bash
# Événement de l'application
curl -X POST http://localhost:5180/api/events -H "Content-Type: application/json" -H "X-App-Key: $APP_KEY" \
  -d '[{"id":"evt-001","type":"sonnerie","role":"livreur","data":{"role":"livreur","commande":"042","statut":"acceptee","delaiS":12}}]'

# Pièce (vidéo de la moto)
curl -X POST "http://localhost:5180/api/uploads?ref=liv-1&label=Vid%C3%A9o%20de%20la%20moto" \
  -H "X-App-Key: $APP_KEY" -H "Content-Type: video/mp4" --data-binary @moto.mp4

# Webhook signé (Node) : signature = HMAC-SHA256(WEBHOOK_SECRET, t + "." + corps)
#   const t = Date.now(), sig = crypto.createHmac('sha256', SECRET).update(`${t}.${body}`).digest('hex');
#   headers: { 'X-MP-Signature': `t=${t},v1=${sig}` }   (tolérance : 5 minutes, contre le rejeu)

# Connexion d'un opérateur, puis décision
TOKEN=$(curl -s -X POST http://localhost:5180/api/auth/login -H "Content-Type: application/json" \
  -d '{"email":"admin@menagerepro.ci","password":"…"}' | node -pe 'JSON.parse(require("fs").readFileSync(0)).token')
curl -X POST http://localhost:5180/api/decisions -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"target":"DOS-…","action":"valider","checks":{"photo":true,"prix":true}}'
```

**Webhook sortant** : `POST APP_WEBHOOK_URL` avec `{ type: "decision", target, role, profil, action, reason, operator, at }`, et les en-têtes `X-MP-Signature` (signé avec `APP_WEBHOOK_SECRET`) et `X-MP-Delivery` (identifiant, pour ignorer les doublons côté app). Les nouvelles tentatives ont lieu toutes les 5 s, avec un délai qui double jusqu'à 1 h, 12 essais au maximum. Les livraisons en attente sont visibles dans `/api/health`.

## Variables d'environnement

Voir `.env.example` : `DATABASE_URL`, `BLOB_READ_WRITE_TOKEN`, `CRON_SECRET`, `PORT`, `DATA_DIR`, `MAX_UPLOAD_MB`, `SERVER_SECRET`, `CORS_ORIGINS`, `APP_KEY`, `WEBHOOK_SECRET`, `APP_WEBHOOK_URL`, `APP_WEBHOOK_SECRET`, `TOKEN_TTL_H`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `DEMO_OPERATORS`, quotas de pièces (`UPLOAD_*`) et bouclier (`TRUST_PROXY`, `LOGIN_MAX_FAILS`, `LOCK_MINUTES`, `BAN_STRIKES`, `BAN_MINUTES`, `API_RATE_PER_MIN`, `SECURITY_ALLOWLIST`, `SECURITY_ALERT_WEBHOOK_URL`, `SECURITY_ALERT_WEBHOOK_SECRET`, `SECURITY_ALERT_MIN`).

Le serveur est en mode production par défaut : sans `NODE_ENV=development` (ou `node server.js --dev`), il refuse de démarrer sans vraie `APP_KEY`. En local : `node server.js --dev` (clé `dev-app-key`). En production, il refuse aussi `CORS_ORIGINS=*`, la clé `APP_KEY` par défaut, et `APP_WEBHOOK_URL` sans `APP_WEBHOOK_SECRET` dédié. Sans ce secret, aucun webhook sortant n'est envoyé (les décisions restent en file). Sur Vercel s'ajoutent `SERVER_SECRET` (32 caractères minimum, le même pour toutes les instances), `DATABASE_URL` et `BLOB_READ_WRITE_TOKEN` : s'il en manque un, l'API répond 503 et la raison est écrite dans les journaux.

Côté application, `menagere-pro/js/config.js` contient :
- `pilotage.endpoint` : `https://menagere-pro-hq.vercel.app` (en local, `js/sync.js` utilise `http://localhost:5180` et `dev-app-key`) ;
- `pilotage.appKey` : égal à `APP_KEY`. Cette clé est publique par nature, puisqu'elle est livrée dans l'app (faille C1 connue) ; elle n'est pas un secret.

## En ligne (Vercel, projet menagere-pro-hq)

- **Adresse** : https://menagere-pro-hq.vercel.app sert l'interface (statique, `public-hq/`, construite par `tools/build-front.js`) **et** l'API (`api/index.js`, une seule fonction, toutes les routes `/api/*`, région `fra1`). L'interface appelle l'API sur sa propre origine : pas de CORS pour elle.
- **Base** : Neon (Marketplace Vercel), variable `DATABASE_URL`. Le schéma est appliqué par le serveur au premier appel (puis à chaque nouvelle version de `SCHEMA_VERSION`).
- **Pièces** : magasin Vercel Blob **privé**, variable `BLOB_READ_WRITE_TOKEN`.
- **Maintenance** : au fil des requêtes (webhooks en attente chaque minute, purges toutes les 10 min, pièces orphelines chaque heure), plus une tâche planifiée quotidienne (`crons` dans `vercel.json`, `CRON_SECRET`).
- **Premier opérateur** : aucun mot de passe n'est généré ni écrit dans les journaux en production. Le serveur crée le superviseur sur une base vide à partir de deux variables du projet (le mot de passe se saisit masqué, 12 caractères minimum), puis on retire le mot de passe :
  ```
  vercel env add ADMIN_EMAIL --environment production
  vercel env add ADMIN_PASSWORD --environment production --sensitive
  vercel redeploy https://menagere-pro-hq.vercel.app --target production
  ```
  Se connecter une première fois, puis `vercel env rm ADMIN_PASSWORD --environment production`. La variable n'est lue que si la base ne contient aucun opérateur.
  Les variables de Neon étant « sensibles », `vercel env pull` ne les récupère pas : `backend/admin.js` ne s'utilise sur la production qu'avec la chaîne de connexion copiée depuis la console Neon (`DATABASE_URL=… node backend/admin.js super <email>`).
- **Sans base ou sans configuration**, l'interface affiche « Serveur indisponible » : aucune donnée fictive n'est jamais montrée.
- **Docker** : le `Dockerfile` reste valable pour un autre hébergeur (PGlite sur disque si `DATABASE_URL` est vide).

## Mise en production

1. Réserver l'accès HQ à l'équipe (protection Vercel, VPN ou liste d'adresses IP) ; `CORS_ORIGINS` limité aux origines de l'app (`https://menagere-pro.vercel.app`, `https://localhost` pour l'APK).
2. Définir `APP_KEY`, `SERVER_SECRET`, `CRON_SECRET` ; si besoin `WEBHOOK_SECRET`, `APP_WEBHOOK_URL` + `APP_WEBHOOK_SECRET`, `SECURITY_ALERT_WEBHOOK_URL`. `DEMO_OPERATORS=0`.
3. Sauvegardes : celles de Neon (restauration à un instant donné) ; les pièces restent dans Vercel Blob.
4. Le contrat des événements (`types.d.ts`) et des décisions est inchangé ; l'application ne connaît que `pilotage.endpoint` et `pilotage.appKey`.

## Tests réalisés

`node tools/e2e.js` (aussi lancé par la CI) rejoue le parcours complet sur PostgreSQL (PGlite) : événements de l'app et déduplication, événement piégé refusé, photo et vidéo de 9 Mo envoyée en morceaux, relecture signée à l'identique, lecture partielle à cheval sur deux morceaux, lien falsifié (403), connexion, état, décisions (422, 200, 409), sondage (décisions, audit, présence), flux SSE de l'app, chaîne d'audit, déconnexion, verrouillage puis bannissement enregistrés en base.

Tests plus anciens, joués avec la version SQLite sur une base de test séparée (port 5191), en développement :
- connexion (refus d'un mauvais mot de passe), ticket de flux à usage unique ;
- clé application invalide (401), type de fichier interdit (415) ;
- déduplication, type d'événement inconnu rejeté ;
- photo téléversée et lien signé (falsifié : 403), vidéo lue par plages (206) ;
- contrôles manquants (422), motif absent (422), rôle lecture (403) ;
- logistique sur une boutique (403), validation hors zone (403), double décision (409) ;
- diffusion SSE et WebSocket, reprise `Last-Event-ID` et `?after=` ;
- webhook signé accepté, mal signé ou rejoué refusé ;
- audit : modification bloquée, falsification détectée.

Un parcours complet a aussi été joué sur la preview (port 5180) : inscription Boutiquier dans l'app avec sa photo, affichage dans HQ, validation, notification reçue dans l'app.
