# Ménagère Pro HQ · pilotage interne connecté en temps réel

HQ est la tour de contrôle interne de l'équipe : une PWA installable, séparée de l'application Ménagère Pro et connectée à elle en temps réel. Elle ne doit jamais être exposée au public.

La conformité est décrite dans [KYC-AML.md](KYC-AML.md) : vérification d'identité, règles anti-blanchiment, déclarations de soupçon et rôle « Conformité ».

## Lancer

```
node server.js --dev
```

- **Prérequis** : Node 22.5 ou plus récent (Node 24 recommandé). Aucune dépendance npm : SQLite est intégré à Node (`node:sqlite`).
- **Adresse** : http://localhost:5180
- **Premier démarrage** : la base `data/hq.sqlite` est créée, et les comptes opérateurs sont affichés une seule fois dans la console (voir `ADMIN_PASSWORD` et `DEMO_OPERATORS`).
- **Mode démo** : `?demo=1`, ou automatiquement si le serveur ne répond pas. Les données sont simulées et un bandeau l'indique clairement.

## Architecture

```
 Application Ménagère Pro (PWA / APK)          Back-end de l'app (à venir)
   js/sync.js                                      │
   ├─ POST /api/events      (X-App-Key) ──┐        │ POST /api/webhooks/app  (X-MP-Signature HMAC)
   ├─ POST /api/uploads     (X-App-Key) ──┤        │
   └─ SSE /api/stream?client=app ◀─┐      ▼        ▼
                                   │   ┌──────────────────────────────────────────────┐
                                   │   │ server.js (Node, sans dépendance)            │
                                   │   │  validation → déduplication (events.id)      │
                                   │   │  → journal « events » (seq) → projection SQL │
                                   └───┤  décisions : RBAC + périmètre → audit chaîné │──▶ webhook sortant APP_WEBHOOK_URL
                                       │  SQLite (node:sqlite) · fichiers data/uploads│    (signé, nouvelles tentatives)
                                       └──────────────┬───────────────────────────────┘
                                                      │ SSE /api/stream?ticket=…&after=seq  ou  WebSocket /api/ws
                                                      ▼
                                       HQ (PWA) : js/source.js → PL.loadState / feedServer / pushAudit → js/app.js
```

**Fiabilité du temps réel**
- **Déduplication** : chaque événement porte un `id` unique, inséré avec `INSERT OR IGNORE`. Un doublon (nouvel essai réseau, double canal) est ignoré ; la réponse indique `duplicates`.
- **Ordre et reprise** : le serveur numérote chaque événement reçu (`seq`). Le flux SSE envoie `id: <seq>` ; à la reconnexion, le navigateur renvoie `Last-Event-ID`, ou HQ passe `?after=<seq>`, et les événements manqués sont rejoués avant le direct.
- **Reconnexion** : délai croissant (1,5 s à 20 s). À chaque retour, HQ recharge `GET /api/state`, la source de vérité, puis reprend le flux.
- **Mise à jour sans rechargement** : chaque événement ajoute aussitôt une ligne au fil (libellé calculé par le serveur). L'état complet est rechargé, regroupé toutes les 350 ms : tableaux et indicateurs restent exacts.
- **Hors ligne** : la PWA détecte le hors ligne et affiche un bandeau. Les décisions attendent dans une file locale (`pl.outbox`) et partent seules au retour du réseau. Les refus du serveur sont signalés.
- **Service worker** : `sw.js` garde l'interface en cache et ne met jamais `/api/` en cache.
- **Transports** (`js/config.js`) : `sse` (défaut), `ws` (WebSocket RFC 6455 intégré) ou `poll` (`GET /api/events?after=`).

## Sécurité

**Opérateurs**
- E-mail et mot de passe, stockés en `scrypt`.
- Jeton porteur aléatoire, dont seule l'empreinte SHA-256 est en base ; durée `TOKEN_TTL_H`.
- Connexion limitée à 5 essais par minute et par adresse IP. Les échecs sont audités.

**Flux en direct** : `EventSource` et `WebSocket` ne pouvant pas envoyer d'en-tête, HQ obtient d'abord un ticket signé (`POST /api/auth/stream-ticket`), valable 60 s et utilisable une seule fois.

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
- Quotas : espace total `UPLOAD_QUOTA_MB` (507 au-delà), volume par IP sur 24 h `UPLOAD_IP_DAILY_MB` (429). Les pièces jamais rattachées à un dossier sont supprimées après `UPLOAD_ORPHAN_H` heures (au démarrage puis toutes les heures).
- Lecture par liens signés et expirants (`/api/files/<id>?exp=&sig=`, 6 h), avec prise en charge de `Range` pour la vidéo.

**En-têtes HTTP** : `Content-Security-Policy` (`self`), `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, HSTS en production, et CORS piloté par `CORS_ORIGINS` (`*` refusé en production).

**Bouclier (blocage automatique et alertes)** — `backend/shield.js`, `backend/alerts.js`
- Adresse IP : `X-Forwarded-For` ignoré, sauf derrière `TRUST_PROXY` proxys de confiance.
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

## Points d'entrée

**Application**

| Méthode et route | Authentification | Rôle |
|---|---|---|
| `POST /api/events` | `X-App-Key` | Lot d'événements (200 maximum) → `{ received, duplicates, rejected }` |
| `POST /api/uploads?ref=&label=` | `X-App-Key` | Corps brut, `Content-Type` = type du fichier → `{ id }` |
| `POST /api/webhooks/app` | `X-MP-Signature` | Événements poussés par le back-end de l'app |
| `GET /api/stream?client=app&key=` | clé | Décisions en direct pour l'application |

**Opérateurs** (en-tête `Authorization: Bearer <jeton>`)

| Méthode et route | Rôle |
|---|---|
| `POST /api/auth/login` | `{ email, password }` → `{ token, expiresAt, me }` |
| `POST /api/auth/logout` · `GET /api/me` | Fin de session · profil courant |
| `POST /api/auth/stream-ticket` | Ticket de flux (60 s, usage unique) |
| `GET /api/stream?ticket=&after=` | Flux SSE |
| `GET /api/ws?ticket=&after=` | Flux WebSocket |
| `GET /api/state` | État complet filtré par périmètre (forme de l'interface) |
| `GET /api/events?after=seq` | Événements après `seq` (reprise, transport `poll`) |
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

Voir `.env.example` : `PORT`, `DATA_DIR`, `DB_FILE`, `MAX_UPLOAD_MB`, `SERVER_SECRET`, `CORS_ORIGINS`, `APP_KEY`, `WEBHOOK_SECRET`, `APP_WEBHOOK_URL`, `APP_WEBHOOK_SECRET`, `TOKEN_TTL_H`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `DEMO_OPERATORS`, quotas de pièces (`UPLOAD_*`) et bouclier (`TRUST_PROXY`, `LOGIN_MAX_FAILS`, `LOCK_MINUTES`, `BAN_STRIKES`, `BAN_MINUTES`, `API_RATE_PER_MIN`, `SECURITY_ALLOWLIST`, `SECURITY_ALERT_WEBHOOK_URL`, `SECURITY_ALERT_WEBHOOK_SECRET`, `SECURITY_ALERT_MIN`).

Le serveur est en mode production par défaut : sans `NODE_ENV=development` (ou `node server.js --dev`), il refuse de démarrer sans vraie `APP_KEY`. En local : `node server.js --dev` (clé `dev-app-key`, opérateurs de démonstration). En production, le serveur refuse aussi de démarrer avec `CORS_ORIGINS=*`, avec la clé `APP_KEY` par défaut, ou avec `APP_WEBHOOK_URL` sans `APP_WEBHOOK_SECRET` dédié. Sans ce secret, aucun webhook sortant n'est envoyé (les décisions restent en file).

Côté application, `menagere-pro/js/config.js` contient :
- `pilotage.endpoint` : adresse de HQ, automatique en local ;
- `pilotage.appKey` : doit être égal à `APP_KEY`.

## En ligne

- **Interface** : https://menagere-pro-hq.vercel.app (Vercel, reconstruite à chaque envoi sur `main`). `tools/build-front.js` n'y publie que l'interface (jamais `server.js`, `backend/`, `data/`, `.env`).
- **Sans serveur**, l'interface publiée affiche « Serveur indisponible » : aucune donnée fictive n'est jamais montrée en ligne (simulation et mode démo réservés au local).
- **Serveur** : pas encore hébergé. Il lui faut un hébergeur avec disque permanent (base SQLite et pièces) : le `Dockerfile` de ce dossier sert pour Fly.io, Railway, un VPS… Une fois en ligne :
  1. côté serveur : `PUBLIC_URL=<adresse du serveur>`, `CORS_ORIGINS=https://menagere-pro-hq.vercel.app,https://menagere-pro.vercel.app`, `TRUST_PROXY`, `APP_KEY` et les secrets (voir `.env.example`) ;
  2. côté Vercel, projet **menagere-pro-hq** : variable `HQ_API_URL=<adresse du serveur>` (https), puis redéployer ;
  3. côté application : `menagere-pro/js/config.js` → `pilotage.endpoint` et `pilotage.appKey`.

## Mise en production

1. Héberger derrière HTTPS : reverse proxy avec en-têtes SSE non mis en mémoire tampon (`X-Accel-Buffering: no` est déjà envoyé) et WebSocket autorisé.
2. Réserver l'accès HQ au réseau de l'équipe (VPN ou liste d'adresses IP), avec `CORS_ORIGINS` limité aux deux domaines.
3. Définir `APP_KEY`, `WEBHOOK_SECRET`, `APP_WEBHOOK_SECRET` et `ADMIN_PASSWORD` ; `DEMO_OPERATORS=0` ; `TRUST_PROXY` (nombre de proxys) et `SECURITY_ALERT_WEBHOOK_URL`.
4. Sauvegarder `DATA_DIR` (base et pièces). Une instance suffit : SQLite en WAL et la diffusion en mémoire supposent un seul processus.

**Passage à PostgreSQL ou Supabase** (plusieurs instances, volume élevé)
- **Base** : `schema.sql` se transpose directement (`BIGSERIAL`, `JSONB`, `TIMESTAMPTZ` si souhaité). La couche `backend/db.js` (fonctions `all`, `get`, `run`, `tx`) est la seule à réécrire, par exemple avec `pg`.
- **Diffusion entre instances** : `LISTEN/NOTIFY` PostgreSQL ou Redis pub/sub, derrière `realtime.broadcast`.
- **Supabase** :
  - *Realtime* peut remplacer SSE et WebSocket ;
  - les règles *Row Level Security* reprennent `can()` et `inScope()` ;
  - *Storage* (URL signées) remplace `data/uploads` ;
  - *Auth* gère les opérateurs.

  Le contrat des événements (`types.d.ts`) et des décisions reste identique ; l'application ne change que `pilotage.endpoint`.

## Tests réalisés

Ces tests ont été joués sur une base de test séparée (port 5191), en développement :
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
