# API Ménagère Pro — documentation pour l'application mobile

État au 1er décembre 2026, établi à partir du code (`pilotage/backend/http.js` et modules voisins) et vérifié sur le serveur de production.

## En bref

| | |
|---|---|
| **URL de base (production)** | `https://menagere-pro-hq.vercel.app` |
| **URL locale** | `http://localhost:5180` (`cd pilotage && npm run dev`) |
| **Format** | JSON UTF-8, sauf les téléversements (fichier brut) et les flux (Server-Sent Events) |
| **Dates** | horodatages en **millisecondes** depuis 1970 (`Date.now()`) |
| **Montants** | **francs CFA entiers** (pas de décimales) |
| **Langue des messages d'erreur** | français uniquement |

L'API publiée sur Vercel est celle du **centre de pilotage interne (HQ)**. Elle a deux parties bien séparées :

1. **Le canal application** (section A) : c'est ce que l'application mobile utilise. Il est protégé par une **clé d'application** (`X-App-Key`). Il n'y a **pas de compte utilisateur côté serveur** (voir le guide d'intégration, § 1).
2. **Les routes des opérateurs** (section B) : elles servent l'interface interne de l'équipe (validation des dossiers, conformité, sécurité). Elles demandent un jeton `Bearer` d'opérateur. **L'application grand public ne doit pas les appeler** ; elles sont documentées pour être complet.

> Le futur back-end Laravel (`backend/`, routes `/api/v1/…`) n'est pas encore en ligne. Il remplacera cette API ; une seule route y existe aujourd'hui (`GET /api/v1/sante`). Ne pas l'utiliser pour le moment.

## Format commun des réponses

Succès : `{ "ok": true, … }` (sauf `GET /api/state`, `GET /api/events` côté opérateur et `GET /api/audit`, qui renvoient directement l'objet).

Erreur :

```json
{ "ok": false, "error": "message lisible, en français" }
```

| Code | Quand |
|---|---|
| 400 | JSON invalide, corps vide, ou requête jugée suspecte par le bouclier (injection, script) → `"requête refusée"` |
| 401 | clé d'application absente ou fausse, jeton d'opérateur absent ou expiré, code OTP faux |
| 403 | droits insuffisants, IP bannie (`"accès refusé"`), lien de fichier expiré |
| 404 | ressource absente ; route inconnue pour un opérateur connecté (`"route inconnue"`). **Sans jeton d'opérateur, une route inconnue répond `401 "connexion requise"`** : une faute de frappe dans un chemin de l'app se voit donc comme un 401, pas comme un 404 |
| 409 | conflit (morceau déjà reçu, e-mail déjà utilisé, dossier déjà traité) |
| 410 | code OTP expiré ou épuisé, envoi de fichier expiré |
| 413 | corps ou fichier trop lourd |
| 415 | type de fichier refusé |
| 422 | champ obligatoire manquant ou invalide |
| 429 | trop de requêtes ou trop d'essais (`"trop de requêtes"`, `"trop d’essais, réessaie plus tard"`) |
| 500 | `{ "ok": false, "error": "erreur serveur" }` |
| 502 | le fournisseur SMS / WhatsApp a refusé l'envoi du code |
| 503 | serveur mal configuré, ou envoi des codes non configuré |
| 507 | stockage des pièces plein |

Exemples génériques :

```json
// 401
{ "ok": false, "error": "clé application manquante ou invalide" }
// 401 (route inconnue appelée sans jeton d'opérateur)
{ "ok": false, "error": "connexion requise" }
// 404 (route inconnue, opérateur connecté)
{ "ok": false, "error": "route inconnue" }
// 429
{ "ok": false, "error": "trop de requêtes" }
// 500
{ "ok": false, "error": "erreur serveur" }
```

## Limites de débit (par adresse IP)

| Portée | Limite |
|---|---|
| Toutes les routes `/api/` | 600 requêtes / minute |
| `POST /api/events` | 240 / minute |
| `POST /api/uploads…` | 60 / minute, 500 Mo / 24 h |
| `POST /api/otp/send` | 30 / 10 min par IP ; **5 codes / heure et 1 toutes les 30 s par numéro** |
| `POST /api/otp/verify` | 90 / 10 min par IP ; 5 essais par code |
| `POST /api/auth/login` | 10 / minute ; verrouillage 15 min après 5 échecs (par IP et par compte) |
| Clé d'application fausse | 5 échecs → canal verrouillé 15 min pour l'IP |

Des téléphones derrière la même IP d'opérateur mobile partagent ces compteurs : prévoir un nouvel essai différé sur 429.

---

# A. Canal application (à utiliser par l'app mobile)

En-tête commun à toutes les routes de cette section :

```
X-App-Key: <clé de l'application>
```

La valeur est fournie par l'équipe (voir le guide, § 3). Sans elle, ou fausse : `401 { "ok": false, "error": "clé application manquante ou invalide" }`.

## A1. `GET /api/health` — santé du service

Aucun en-tête requis.

**200**
```json
{ "ok": true }
```

Avec un jeton d'opérateur valide, la réponse ajoute des compteurs internes (`uptime`, `base`, `pieces`, `events`, `presence`, `webhooksEnAttente`).

## A2. `POST /api/otp/send` — envoyer un code de vérification

Envoie un code à 6 chiffres par **SMS (Orange)** ou **WhatsApp (Twilio ou Meta)**, selon la configuration du serveur. Sert à l'inscription et à la connexion.

En-têtes : `Content-Type: application/json`, `X-App-Key`.

Corps (4 Ko au plus) :

| Champ | Type | Obligatoire | Détail |
|---|---|---|---|
| `phone` | string | oui | numéro ivoirien. Formats acceptés : `0712345678`, `07 12 34 56 78`, `+2250712345678`, `002250712345678`, `2250712345678`. Préfixes valides : `01`, `05`, `07`, `21`, `25`, `27` |
| `lang` | string | non | `fr` (défaut) ou `en` (tout ce qui commence par `en`) |

```json
{ "phone": "07 12 34 56 78", "lang": "fr" }
```

**200**
```json
{ "ok": true, "canal": "sms", "expiresIn": 300 }
```
`canal` vaut `sms` (Orange) ou `whatsapp` (Twilio, Meta) ; `expiresIn` est en secondes.

**Erreurs**
```json
// 422
{ "ok": false, "error": "numéro de téléphone invalide" }
// 429 (moins de 30 s depuis le dernier code)
{ "ok": false, "error": "un code vient d’être envoyé, patiente 30 secondes" }
// 429 (plus de 5 codes en une heure pour ce numéro)
{ "ok": false, "error": "trop de codes demandés pour ce numéro, réessaie dans une heure" }
// 502
{ "ok": false, "error": "envoi du code impossible, réessaie" }
// 503 (aucun fournisseur configuré sur le serveur)
{ "ok": false, "error": "envoi des codes indisponible (service non configuré)" }
```

## A3. `POST /api/otp/verify` — vérifier le code saisi

En-têtes : `Content-Type: application/json`, `X-App-Key`.

| Champ | Type | Obligatoire | Détail |
|---|---|---|---|
| `phone` | string | oui | même numéro qu'à l'envoi (mêmes formats) |
| `code` | string | oui | exactement 6 chiffres |

```json
{ "phone": "0712345678", "code": "482913" }
```

**200** (le code est alors consommé : usage unique)
```json
{ "ok": true }
```

> La réponse ne contient **aucun jeton ni identifiant**. Le serveur confirme seulement que le numéro est vérifié (voir le guide, § 1).

**Erreurs**
```json
// 401 (code faux)
{ "ok": false, "error": "code incorrect", "restants": 3 }
// 410 (code expiré, essais épuisés, ou déjà utilisé)
{ "ok": false, "error": "code expiré ou trop d’essais, demande un nouveau code" }
// 422
{ "ok": false, "error": "code à 6 chiffres attendu" }
```

## A4. `POST /api/events` — envoyer des événements

Toute l'activité de l'application (inscriptions, commandes, profil, listes, chat, accusés de sonnerie…) est transmise au HQ sous forme d'**événements**.

En-têtes : `Content-Type: application/json`, `X-App-Key`.

Corps : **un événement** ou **un tableau** d'événements (200 au plus par requête, 4 Mo au plus, 600 Ko au plus par événement).

Enveloppe d'un événement :

| Champ | Type | Obligatoire | Détail |
|---|---|---|---|
| `id` | string | conseillé | identifiant **unique** côté app (≤ 80 caractères, UUID conseillé). Un événement déjà reçu avec le même `id` est ignoré : on peut renvoyer un lot sans créer de doublon. Sans `id`, le serveur en génère un (pas de déduplication) |
| `type` | string | oui | un des types du tableau ci-dessous |
| `role` | string | non | profil actif dans l'app : `menagere`, `boutique`, `grossiste`, `preparateur`, `livreur` |
| `at` | number | non | horodatage de l'appareil en ms (défaut : réception) |
| `data` | object | oui | contenu propre au type |

Types acceptés et champs **obligatoires** de `data` (le détail complet est dans `models.ts`) :

| `type` | Obligatoire dans `data` | Usage |
|---|---|---|
| `inscription` | `profil` (`menage`, `boutiquier`, `grossiste`, `preparateur`, `livreur`), `data` (objet) | dossier d'inscription ; `fichiersIds` relie les pièces téléversées |
| `kyc` | `profil`, `tel` (8 chiffres au moins) | vérification d'identité |
| `profil_menage` | `tel` (8 chiffres au moins) | profil d'une ménagère |
| `commande` | `id` | nouvelle commande |
| `commande_statut` | `id`, `status` | changement de statut |
| `rupture` | `item` ou `title` | article en rupture |
| `notification` | `title` | notification envoyée à un rôle |
| `chat` | `thread`, `from`, `text` | message de conversation (`thread` du type `042.menagere-preparateur`) |
| `liste_magique` | `mode` (`write`, `photo`, `scan`, `voice`) | liste de courses |
| `liste_photo` | — | photo de liste (data URL JPEG ≤ 600 Ko) |
| `prix` | `boutique`, `article`, `apres` | prix modifié |
| `dispo` | `boutique`, `article`, `statut` (`rayon`, `faible`, `epuise`) | disponibilité d'un article |
| `lot` | `grossiste`, `nom` | lot d'un grossiste |
| `session` | — | ouverture de l'app |
| `sonnerie` | `role` (`grossiste`, `boutique`, `preparateur`, `livreur`), `commande`, `statut` (`sonne`, `acceptee`, `coupee`, `sans_reponse`) | accusé de réception d'une commande |

Exemple (lot de deux événements) :

```json
[
  {
    "id": "7f9c2e1a-5b3d-4c8e-9a10-2b6f4d8e1c33",
    "type": "profil_menage",
    "role": "menagere",
    "at": 1764600000000,
    "data": { "prenom": "Awa", "nom": "Koné", "tel": "0712345678", "otp": true, "zone": { "commune": "Cocody", "quartier": "Angré" } }
  },
  {
    "id": "c1d2e3f4-0000-4a4a-9b9b-123456789abc",
    "type": "commande",
    "role": "menagere",
    "data": { "id": "CMD-042", "client": "Awa K.", "quartier": "Angré", "total": 18500, "items": [{ "nom": "Riz 5 kg", "qte": 1, "prix": 6500 }] }
  }
]
```

**202** — le lot est accepté ; chaque événement refusé est listé, les autres passent :
```json
{ "ok": true, "received": 1, "duplicates": 0, "rejected": [{ "id": "c1d2…", "error": "données incomplètes pour commande" }] }
```

Motifs de refus possibles dans `rejected` : `événement invalide`, `type inconnu : <type>`, `données incomplètes pour <type>`, `événement trop volumineux`, `contenu refusé` (script ou injection détectés), `erreur de traitement`.

> **Attention** : la réponse est **202 même si tous les événements sont refusés**. Contrôler `rejected` et ne pas réessayer un événement refusé tel quel.

**Erreurs** : 400 (`JSON invalide`), 401, 413 (lot de plus de 4 Mo), 429.

## A5. `POST /api/uploads` — téléverser une pièce (photo, PDF, vidéo)

Pièces des dossiers : pièce d'identité, selfie, photo de la boutique, photos d'articles, vidéo de la moto.

En-têtes : `X-App-Key`, `Content-Type` = type exact du fichier. Corps = **octets bruts du fichier** (pas de multipart, pas de base64).

Types acceptés et tailles maximales :

| `Content-Type` | Taille max |
|---|---|
| `image/jpeg`, `image/png`, `image/webp`, `image/heic` | 15 Mo |
| `application/pdf` | 15 Mo |
| `video/mp4`, `video/quicktime`, `video/webm` | 60 Mo |

Paramètres de l'URL :

| Paramètre | Obligatoire | Détail |
|---|---|---|
| `label` | non | libellé lisible (≤ 80 caractères), ex. `Pièce d’identité (KYC)` |
| `ref` | non | référence du dossier (≤ 80 caractères) |
| `size` | **oui si le fichier dépasse 4,4 Mo** | taille totale en octets |

**Une requête vers Vercel est limitée à 4,5 Mo.** Au-delà, découper le fichier en morceaux de **3,5 Mo** (valeur de l'app actuelle) :

1. `POST /api/uploads?label=…&size=<taille totale>` avec le **premier morceau** → renvoie `id` et `next: 1`.
2. `POST /api/uploads/<id>?part=1`, puis `part=2`, … dans l'ordre, chacun avec le même `Content-Type`.
3. La pièce n'est utilisable qu'une fois `complete: true`.

**201** (fichier entier en une fois)
```json
{ "ok": true, "id": "F-3f2a9c0b1d4e5f60718a", "size": 482113, "mime": "image/jpeg", "received": 482113, "complete": true, "next": null }
```

**200** (morceau reçu, la suite est attendue)
```json
{ "ok": true, "id": "F-3f2a9c0b1d4e5f60718a", "size": 25165824, "mime": "video/mp4", "received": 3670016, "complete": false, "next": 1 }
```

Ensuite, envoyer l'`id` obtenu dans l'événement qui cite la pièce (`inscription.data.fichiersIds` ou `kyc.fichiersIds`). **Une pièce jamais rattachée à un dossier est supprimée après 24 h.**

**Erreurs**
```json
// 400
{ "ok": false, "error": "fichier vide" }
// 404
{ "ok": false, "error": "pièce introuvable ou déjà complète" }
// 409 (morceau hors ordre : renvoyer le morceau « next »)
{ "ok": false, "error": "morceau 2 attendu", "next": 2, "received": 7340032 }
// 410 (envoi commencé il y a plus de 6 h)
{ "ok": false, "error": "envoi expiré, recommence" }
// 413
{ "ok": false, "error": "morceau trop lourd (4.4 Mo au plus par envoi)" }
// 415
{ "ok": false, "error": "type de fichier refusé" }
// 429
{ "ok": false, "error": "trop de fichiers envoyés aujourd’hui" }
// 507
{ "ok": false, "error": "stockage plein, réessaie plus tard" }
```

## A6. `GET /api/stream?client=app&key=<clé>` — recevoir les décisions de l'équipe (SSE)

Flux **Server-Sent Events** des décisions prises au HQ : dossier validé, refusé, pièce demandée, message de l'équipe, identité vérifiée ou refusée, compte suspendu ou réactivé.

La clé passe dans l'URL (`key`), car `EventSource` ne permet pas d'envoyer d'en-tête. En-tête facultatif : `Last-Event-ID: <dernier id reçu>` pour reprendre sans rien perdre (les décisions sont gardées 7 jours).

Réponse `200`, `Content-Type: text/event-stream` :

```
retry: 3000

event: hello
data: {"at":1764600000000}

id: 1284
event: decision
data: {"target":"DOS-4F1A2B3C4D","role":"livreur","action":"valider","operator":"Didier Kouamé","at":1764600012345}

: ping
```

Contenu de `data` pour `event: decision` (type `DecisionApp` dans `models.ts`) :

| `action` | Sens | Champs utiles |
|---|---|---|
| `valider` | dossier validé, compte actif | `target` (id du dossier), `role` (profil) |
| `refuser` | dossier refusé | `reason` (motif à afficher) |
| `demander` | une pièce manque | `reason` |
| `alerte` | message de l'équipe | `target` (fil de chat ou rupture), `reason` |
| `kyc` | identité vérifiée | `target` = `<profil>|<téléphone>`, `niveau` |
| `kyc_refus` | identité à refaire | `reason` |
| `suspendre` | compte suspendu | `reason` (message neutre) |
| `reactiver` | compte réactivé | `niveau`, `statut` |

Sur Vercel, **le serveur ferme le flux au bout d'environ 50 s** ; le client se reconnecte (après 3 s, `retry`) en envoyant `Last-Event-ID`. Un client SSE natif doit faire de même.

> **Important** : ce flux envoie **toutes** les décisions à **tous** les appareils connectés ; il n'est pas filtré par utilisateur. L'app doit ne retenir que les décisions dont `target` correspond à son dossier ou à son sujet KYC (voir le guide, § 2.4).

Erreurs : `401` (clé fausse), `429` (canal verrouillé).

## A7. `GET /api/files/{id}?exp=…&sig=…` — lire une pièce (lien signé)

Lit une pièce par un **lien signé** valable 6 h. Ces liens sont produits par le HQ pour ses opérateurs ; l'application mobile n'en reçoit pas aujourd'hui. Gère `Range` (lecture partielle, utile pour la vidéo).

Réponses : `200` ou `206` (contenu du fichier), `403 { "ok": false, "error": "lien expiré" }`, `404`, `416`.

## A8. `POST /api/webhooks/app` — événements signés de serveur à serveur

Pour un **back-end** de l'application (pas pour le téléphone) : même contenu que `POST /api/events`, signé par HMAC au lieu de la clé d'application.

En-tête : `X-MP-Signature: t=<ms>,v1=<hex HMAC-SHA256(WEBHOOK_SECRET, t + "." + corps brut)>` (tolérance 5 min).

Corps : `{ "events": [ … ] }` ou directement un tableau ou un événement.

**202** : même réponse que `POST /api/events`. **401** : `{ "ok": false, "error": "signature invalide ou expirée" }`.

Dans l'autre sens, si `APP_WEBHOOK_URL` est configuré, chaque décision est envoyée par `POST` à ce back-end avec la même signature (`APP_WEBHOOK_SECRET`) et l'en-tête `X-MP-Delivery`. Le corps est `DecisionApp` plus `type: "decision"` et `profil`. En cas d'échec, l'envoi est retenté jusqu'à 12 fois sur environ 1 h.

---

# B. Routes des opérateurs du HQ (interne, hors application grand public)

Authentification : `Authorization: Bearer <token>`, jeton obtenu par `POST /api/auth/login`.

Sans jeton valide : `401 { "ok": false, "error": "connexion requise" }`. Compte suspendu par la sécurité : `403 { "ok": false, "error": "compte suspendu par la sécurité, contacte la supervision" }`. **Cinq refus 403 en 10 minutes** révoquent les sessions et suspendent le compte.

Rôles (`RoleOperateur`) et permissions : voir `models.ts` (`PERMISSIONS_PAR_ROLE`). Le périmètre d'un opérateur est limité en plus par ses `espaces` (profils) et ses `zones` (communes).

## B1. `POST /api/auth/login` — connexion d'un opérateur

```json
{ "email": "didier@menagerepro.ci", "password": "••••••••••" }
```

**200**
```json
{
  "ok": true,
  "token": "q8V3…base64url…",
  "expiresAt": 1764643200000,
  "me": { "id": "OP-2", "nom": "Didier Kouamé", "email": "didier@menagerepro.ci", "role": "validation", "roleLabel": "Validation des dossiers", "espaces": ["*"], "zones": ["Cocody", "Plateau", "Marcory"], "actif": true, "permissions": ["etat.lire", "dossier.decider", "…"] }
}
```
Le jeton est opaque (pas un JWT) et vaut 12 h. **Il n'existe pas de jeton de rafraîchissement** : après expiration, il faut se reconnecter.

**401** `{ "ok": false, "error": "e-mail ou mot de passe incorrect" }` (même réponse que le compte existe ou non). **429** après trop d'essais.

## B2. `POST /api/auth/logout`
**200** `{ "ok": true }` — la session est supprimée.

## B3. `GET /api/me`
**200** `{ "ok": true, "me": { …Operateur public… } }`

## B4. `POST /api/auth/stream-ticket`
**200** `{ "ok": true, "ticket": "OP-2.1764600060000.a1b2c3d4e5f60718.9f…" }` — ticket à usage unique, valable 60 s, pour ouvrir `GET /api/stream?ticket=…` ou `/api/ws?ticket=…`. **Serveur Node local seulement** ; sur Vercel ces flux répondent `410 { "ok": false, "error": "flux indisponible ici : transport « poll »" }`.

## B5. `GET /api/state` — état complet (permission `etat.lire`)

**200** : un objet contenant `seq`, `dossiers`, `commandes`, `ruptures`, `dispo`, `majCatalogue`, `lots`, `listes`, `notifs`, `chats`, `accuses`, `feed`, `operateurs`, `audit`, `presence`, `conformite`, `cursors`. Ces listes sont limitées au périmètre de l'opérateur. **403** `{ "ok": false, "error": "accès refusé" }`.

## B6. `GET /api/events?after=<seq>&audit=<seq>&decision=<seq>&aml=<ms>` — sondage (toutes les ~3 s)

**200**
```json
{
  "events": [{ "seq": 1290, "id": "…", "type": "commande", "role": "menagere", "source": "app", "at": 1764600000000, "data": {}, "feed": { "title": "…", "text": "…", "role": "menagere" } }],
  "presence": {},
  "cursors": { "events": 1290, "audit": 311, "decision": 1284, "aml": 1764599000000 },
  "audit": [],
  "decisions": [],
  "aml": []
}
```
`audit`, `decisions` et `aml` n'apparaissent que si le paramètre correspondant est fourni et que l'opérateur y a droit.

## B7. `POST /api/decisions` — décider (dossier, article, message, conformité)

Corps : voir `Decision` et `DecisionConformite` dans `models.ts`. Exemples :

```json
{ "action": "valider", "target": "DOS-4F1A2B3C4D", "checks": { "plaque": true, "etat": true, "papiers": true } }
{ "action": "refuser", "target": "DOS-4F1A2B3C4D", "reason": "Photo du permis illisible." }
{ "action": "kyc_valider", "target": "livreur|0712345678", "reason": "" }
```

**200** `{ "ok": true, "statut": "valide", "audit": { … } }`. Erreurs : `400 action inconnue`, `403`, `404`, `409 alerte déjà traitée` ou `compte suspendu…`, `422 motif obligatoire : il est envoyé à la personne`.

## B8. `GET /api/audit?operateur=&action=&since=&limit=` (permission `audit.lire`)
**200** `{ "audit": [{ "seq": 311, "at": 1764600000000, "operateur": "Didier Kouamé", "action": "Dossier validé", "cible": "…", "detail": "…", "hash": "…" }] }`

## B9. `GET /api/audit/verify` (permission `audit.lire`)
**200** `{ "ok": true, "checked": 311, "head": "…" }` ou, si la chaîne a été altérée, `{ "ok": false, "brokenAt": 120, "checked": 119 }`.

## B10. `POST /api/operateurs` — créer un opérateur (permission `operateurs.gerer`)

```json
{ "nom": "Compte de test mobile", "email": "test-mobile@menagerepro.ci", "role": "lecture", "password": "au-moins-10-caracteres", "espaces": ["*"], "zones": ["*"] }
```
**201** `{ "ok": true, "id": "OP-M4K2Z9AB12" }` · **409** `e-mail déjà utilisé` · **422** `nom, e-mail, rôle et mot de passe (10 caractères minimum) requis`.

## B11. `PATCH /api/operateurs/{id}` — modifier un opérateur (permission `operateurs.gerer`)

Champs facultatifs : `role`, `espaces`, `zones`, `actif` (booléen), `password` (10 caractères au moins). Changer le mot de passe ou désactiver le compte ferme ses sessions.

**200** `{ "ok": true }` · **404** `{ "ok": false }` · **422** `tu ne peux pas te désactiver toi-même` / `mot de passe trop court`.

## B12. `GET /api/security?limit=&ip=` (permission `securite.lire`)
**200** `{ "ok": true, "bans": [ … ], "logs": [ … ] }`

## B13. `POST /api/security/unban` (permission `securite.gerer`)
`{ "cle": "ip:203.0.113.7", "motif": "faux positif" }` → **200** `{ "ok": true }` · **422** `clé « ip:… » ou « op:… » attendue`.

## B14. `GET /api/cron/maintenance` — tâche planifiée Vercel
`Authorization: Bearer <CRON_SECRET>`. Réservée à Vercel Cron.

---

## Anomalies relevées pendant l'analyse

1. **L'événement `consentement` est refusé.** L'application web l'envoie quand on accepte les CGU (`menagere-pro/js/legal.js`), mais le serveur ne connaît pas ce type et le place dans `rejected` (`type inconnu : consentement`). La preuve d'acceptation n'est donc pas conservée au HQ. Le type est à ajouter côté serveur ; en attendant, l'app mobile peut l'envoyer (il sera ignoré).
2. **Le flux des décisions n'est pas filtré par utilisateur** (§ A6) : chaque appareil reçoit les décisions de tout le monde, motifs compris.
3. **`/api/otp/verify` ne délivre aucune preuve** réutilisable : le serveur ne peut pas lier ensuite un événement au numéro vérifié.
