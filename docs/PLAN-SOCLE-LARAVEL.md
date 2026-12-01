# Ménagère Pro · état des lieux et plan du socle Laravel

Document de travail établi le 1er décembre 2026, à partir de :
- le *Cahier des charges — Ménagère Pro, version PWA* (1er décembre 2026) ;
- l'état du dépôt `vidalbami-oss/menagere-pro` à la même date (dernier envoi : `24b0336`).

Il fait deux choses :
1. il classe chaque exigence du cahier (C-01 à N-13) selon ce qui existe aujourd'hui ;
2. il détaille l'étape 2 du planning, « Socle » : projet Laravel, piles Portainer test et production, déploiement automatique, connexion par SMS.

## 1. Où en est le code

| Brique | Aujourd'hui | Ce que prévoit le cahier |
|---|---|---|
| Application (PWA) | `menagere-pro/` : site sans build, 401 écrans, 6 espaces. Commandes, paniers, paiements, livraisons et chat sont **simulés dans le navigateur** (`localStorage`). | Le même code, branché sur l'API Laravel. |
| Centre de pilotage (HQ) | `pilotage/` : serveur **Node.js** et PostgreSQL (Neon), publié sur **Vercel**, pièces dans Vercel Blob. Il reçoit les événements de l'app et décide des dossiers. | Repris dans Laravel, puis l'ancien serveur est retiré. |
| Lien app → HQ | `menagere-pro/js/sync.js` envoie inscriptions, pièces, ruptures, listes, chat et accusés de sonnerie, et reçoit les décisions. | Remplacé par les appels directs à l'API Laravel. |
| Hébergement | Vercel : app et HQ, à chaque envoi sur `main`. | Portainer : piles test et production, GitHub Actions, sauvegardes croisées. |

**Ce qui est déjà réel côté serveur, dans le HQ Node** : c'est la base la plus solide à reprendre dans Laravel. Elle comprend :
- les codes de vérification (`backend/otp.js` : SMS Orange, ou WhatsApp par Twilio ou Meta ; validité 5 min, 5 essais) ;
- la validation des dossiers, avec contrôles et motif obligatoires (`backend/decisions.js`) ;
- les droits par rôle et périmètre ;
- le journal d'audit chaîné en ajout seul (`backend/audit.js`) ;
- le KYC et l'AML : 7 règles, plafonds, listes de sanctions (`backend/aml.js`, `KYC-AML.md`) ;
- le bouclier anti-intrusion (`backend/shield.js`, `alerts.js`) ;
- les pièces privées : morceaux, quotas, liens signés (`backend/files.js`) ;
- les webhooks signés.

**Ce qui n'existe nulle part** : paiement réel, registre de l'argent, remboursements, versements, commission, rapprochement, version anglaise, double vérification des opérateurs, sauvegardes, surveillance.

## 2. Les exigences, une par une

Légende :
- **Fait** : fonctionne, avec un vrai serveur quand l'exigence le demande ;
- **Partiel** : une partie réelle existe, le reste manque ;
- **Écrans seulement** : l'interface existe, le fonctionnement est simulé dans le navigateur ;
- **À faire** : rien n'existe.

Presque tout ce qui est en « Écrans seulement » demande le back-end Laravel, puis le branchement de l'écran existant.

### 2.1 Commun

| Réf. | État | Ce qui existe | Reste à faire |
|---|---|---|---|
| C-01 | Partiel | Envoi et vérification du code par le HQ (SMS Orange). Dans l'app, `otp.sendUrl` est vide : le code de démonstration est affiché à l'écran. | Code SMS et session côté Laravel ; brancher l'app. **Étape 2.** |
| C-02 | Partiel | Profil gardé sur le téléphone (`js/profil.js`). | Profil côté serveur, choix de la langue (voir N-05). |
| C-03 | Partiel | Pièces des dossiers réellement envoyées au HQ (stockage privé, liens qui expirent). Preuves du préparateur et du livreur gardées sur le téléphone. | Service de fichiers Laravel commun à tous les profils. **Étape 2.** |
| C-04 | Partiel | Web Push et `sw.js` prêts, serveur d'envoi de développement (`tools/push-server.js`). Liste des notifications sur le téléphone. | Envoi Web Push (clés VAPID) et notifications stockées côté serveur. |
| C-05 | Écrans seulement | Chat anonyme sur le téléphone, numéros masqués dans le navigateur. | Messagerie serveur (Reverb), masquage côté serveur. |
| C-06 | À faire | — | Suppression du compte, avec conservation légale des écritures d'argent. |

### 2.2 Ménagère

| Réf. | État | Ce qui existe | Reste à faire |
|---|---|---|---|
| M-01 | Écrans seulement | Écrans « quartier », « on arrive bientôt ». | Quartiers ouverts et liste d'attente côté serveur (lié à H-07). |
| M-02 | Écrans seulement | Adresses, repère et position GPS dans le profil. | Adresses côté serveur. |
| M-03 | Écrans seulement | Catalogue fixe (165 articles), recherche, favoris sur le téléphone. | Catalogue des boutiques côté serveur. |
| M-04 | Écrans seulement | Panier, créneau, estimation. | Panier et créneaux serveur, prix figé à la commande (N-09). |
| M-05 | Partiel | Texte, photo, scan : la lecture utilise le navigateur ou une lecture de démonstration. | Lecture par Google Cloud Vision, appelée par le serveur. |
| M-06 | Fait (navigateur) | Dictée par la reconnaissance vocale du navigateur, avec repli. | Rien côté serveur, hormis l'enregistrement de la liste. |
| M-07 | Écrans seulement | Écran de validation sur le téléphone (compte à rebours). | Paiement PawaPay : Orange, MTN, Moov, Wave. |
| M-08 | Écrans seulement | Écrans de suivi. | Statuts de commande serveur et temps réel (Reverb). |
| M-09 | Écrans seulement | Notifications « remplacer ou retirer » sur le téléphone. | Remplacement serveur et remboursement automatique (A-03). |
| M-10 | Écrans seulement | Écran du code PIN. | PIN généré et vérifié par le serveur. |
| M-11 | Écrans seulement | Écrans de reprogrammation. | Reprogrammation serveur. |
| M-12 | Écrans seulement | Historique, avis, réclamation. | Données serveur, reçu PDF. |
| M-13 | Écrans seulement | — | Solde et remboursements tirés du registre de l'argent (A-04). |

### 2.3 Boutique

| Réf. | État | Ce qui existe | Reste à faire |
|---|---|---|---|
| B-01 | Partiel | Dossier envoyé au HQ, validation réelle, déblocage par décision. | Reprise dans Laravel. |
| B-02 | Écrans seulement | Tableau de bord. | Données serveur. |
| B-03 | Partiel | Sonnerie jusqu'à acceptation, accusés de réception envoyés au HQ. | Arrivée réelle du panier en moins de 10 s (Reverb et Web Push). |
| B-04 | Écrans seulement | Signalement d'un article fini, proposition de remplacement. | Côté serveur (avec M-09). |
| B-05 | Écrans seulement | Panier prêt, remise par code. | Code de remise serveur. |
| B-06 | Écrans seulement | Produits, prix, disponibilité, horaires. | Catalogue serveur, prix contrôlés par HQ. |
| B-07 | Écrans seulement | Approvisionnement complet. | Commandes aux grossistes, paiement, réception avec écarts. |
| B-08 | Écrans seulement | Ventes, solde, versement. | Registre et versements PawaPay. |
| B-09 | Écrans seulement | Équipe. | Comptes des employés et droits. |

### 2.4 Grossiste, préparateur, livreur

| Réf. | État | Ce qui existe | Reste à faire |
|---|---|---|---|
| G-01 | Partiel | Comme B-01. | Reprise dans Laravel. |
| G-02 | Écrans seulement | Commandes, ajustement, bon de chargement. | Côté serveur, bon de chargement PDF. |
| G-03 | Écrans seulement | Écrans d'import Excel avec erreurs. | Import Excel serveur avec contrôle. |
| G-04 à G-07 | Écrans seulement | Boutiques clientes, relevés, horaires, équipe. | Côté serveur ; exports Excel et PDF. |
| P-01 à P-05 | Écrans seulement | Créneaux, achats avec photo, article introuvable, paniers, bilan. | Côté serveur. Les comptes sont créés par HQ (pas d'inscription publique). |
| L-01 | Partiel | Pièce, permis et vidéo de la moto réellement envoyés au HQ. | Reprise dans Laravel. |
| L-02 à L-04 | Écrans seulement | Disponibilité, offres de course, tournée, PIN, échec avec photo. | Côté serveur, position pendant les courses. |
| L-05 | À faire | — | Liens vers Google Maps et Waze (côté app, simple). |
| L-06 | Écrans seulement | Gains, historique, versement. | Registre et versements. |

### 2.5 Opérations (HQ)

| Réf. | État | Ce qui existe | Reste à faire |
|---|---|---|---|
| H-01 | Partiel | Connexion des opérateurs, 5 rôles, périmètres, sessions révocables. | **Double vérification** (code TOTP). |
| H-02 | Partiel | Tableau de bord en direct, sur les événements remontés par l'app. | Sur les vraies commandes. |
| H-03 | Fait | Contrôles et motif obligatoires, imposés par le serveur. | Reprise dans Laravel. |
| H-04 | À faire | — | Annulation, remboursement (A-03). |
| H-05 | À faire | Écrans dans l'espace Opérations de l'app. | Réaffectation d'un livreur. |
| H-06 | Partiel | Ruptures, sonneries sans réponse. | Retards, écarts de paiement (A-05). |
| H-07 | À faire | — | Quartiers et créneaux réglables. |
| H-08 | Partiel | Suspension et réactivation par décision. | Notification à un groupe. |
| H-09 | Partiel | Niveaux KYC, plafonds, 7 règles AML, sanctions, sur les données remontées. | Plafonds vérifiés sur les vrais paiements (N-09), déclarations. |
| H-10 | Fait | Chaînage des empreintes, ajout seul, vérification d'intégrité. | Reprise dans Laravel, sans casser la chaîne existante. |
| H-11 | À faire | Réglages par variables d'environnement seulement. | Écran de réglages : commissions, frais, plafonds. |

### 2.6 Argent

| Réf. | État | Reste à faire |
|---|---|---|
| A-01 à A-05 | À faire | Registre en partie double, crédit de la boutique et du livreur après livraison, remboursements automatiques, rapprochement nocturne avec PawaPay. |
| A-06 | Plus tard | Wave en direct. |

### 2.7 Non fonctionnel

| Réf. | État | Constat |
|---|---|---|
| N-01 | Partiel | Développé pour Chrome Android et Safari, pas encore testé sur un téléphone d'entrée de gamme. |
| N-02 | Fait | PWA installable, notifications après installation. |
| N-03 | Partiel | L'interface s'ouvre hors ligne. Pas de file d'envoi pour le panier, la tournée et les preuves : à faire avec l'API. |
| N-04 | À mesurer | Aucune mesure en 3G. Photos de profil réduites ; les photos des pièces ne sont pas compressées partout. |
| N-05 | Partiel | Français tutoyé partout. **Aucune version anglaise.** |
| N-06 | À faire | Pas de surveillance. |
| N-07 | Partiel | Code 5 min et 5 essais côté HQ. Pas encore de jeton par appareil côté app. |
| N-08 | Partiel | Pièces privées lues par liens qui expirent, mais pas chiffrées par l'app. Le cloisonnement des profils est fait dans le navigateur. |
| N-09 | À faire | Pas de paiement réel. Le HQ déduplique déjà ses événements, à reprendre pour les avis de paiement. |
| N-10 | Fait | Audit des actions des opérateurs HQ. |
| N-11 | À faire | Pas de sauvegarde planifiée hors de celles de Neon. |
| N-12 | Partiel | Pages légales en ligne, avec des zones « à compléter » (raison sociale, RCCM, ARTCI). Démarches ARTCI non commencées. |
| N-13 | Partiel | Vercel garde chaque version, mais le retour arrière n'est pas automatique. À refaire sur Portainer. |

**Bilan sur les 76 exigences** :

| État | Nombre | Exigences |
|---|---|---|
| Fait | 5 | M-06 (dans le navigateur), H-03, H-10, N-02, N-10 |
| Partiel | 21 | Surtout les dossiers, les pièces, le code SMS et le HQ |
| Écrans seulement | 34 | L'essentiel des parcours ménagère, boutique, grossiste, préparateur et livreur |
| À faire | 14 | Dont tout le volet argent (A-01 à A-05) |
| À mesurer | 1 | N-04 |
| Plus tard | 1 | A-06 |

## 3. Points à trancher avant l'étape 2

1. **Vercel ou Portainer.** Le dépôt publie aujourd'hui l'app et le HQ sur Vercel (Neon, Vercel Blob). Le cahier prévoit Portainer et Laravel. Proposition :
   - garder Vercel pour la démonstration pendant le développement ;
   - basculer quand la pile de test Portainer passe les critères ;
   - puis arrêter le projet Vercel du HQ.
2. **SMS ou WhatsApp.** Le HQ envoie le code par SMS Orange, ou par WhatsApp si on le configure. Le cahier prévoit SMS Orange, avec Infobip ou Twilio en secours. Proposition : SMS Orange en principal, Twilio SMS en secours. WhatsApp reste une option, hors du périmètre du cahier.
3. **Dépôt public.** Le dépôt est public aujourd'hui. Il faut le passer en privé avant d'y mettre le code Laravel. Il contient notamment la clé de l'application et l'adresse du HQ ; `AUDIT-SECURITE.md` est déjà exclu.
4. **Outillage.** Le poste de développement actuel n'a ni PHP, ni Composer, ni Docker. Le développement Laravel se fera soit avec Docker sur un poste de développeur, soit sur la pile de test. La CI (GitHub Actions) exécute les tests dans tous les cas.
5. **Décisions de la direction**, qui ne bloquent pas l'étape 2 : commission et frais de livraison, lieu du serveur de production (impact ARTCI), quartier pilote.

## 4. Plan de l'étape 2 : le socle

**But** : un backend Laravel déployé automatiquement sur deux piles Portainer (test et production). On s'y connecte par code SMS. L'app et le HQ l'appellent pour la connexion, le profil et les pièces. Il est surveillé et sauvegardé.

**Exigences couvertes ou préparées** : C-01, C-02 (profil), C-03, C-06, H-01, H-10 (reprise), N-06, N-07, N-08, N-10, N-11, N-13.

### 4.1 Organisation du dépôt

```
menagere-pro/            PWA (existante)
pilotage/                interface HQ (existante) ; backend Node retiré à l'étape 7
backend/                 NOUVEAU : projet Laravel 13 (lot 1 fait)
  app/Domain/…           un dossier par domaine : Comptes, Fichiers, Audit, puis Commandes, Argent…
  routes/api.php         API versionnée : /api/v1/…
  database/migrations/
  tests/                 Pest
  Dockerfile, docker/    image unique FrankenPHP (rôles app, worker, scheduler, reverb, migrate)
infra/
  stacks/test.yml        pile Portainer de test (lot 2)
  stacks/production.yml  pile Portainer de production
  backup/                scripts pg_dump, rotation 30 jours, copie vers l'autre serveur
.github/workflows/       ci.yml existant, plus backend.yml et deploy.yml
```

Un seul dépôt : le contrat de l'API et le code qui l'appelle évoluent ensemble.

### 4.2 Les services d'une pile

| Service | Image | Rôle |
|---|---|---|
| `app` | Laravel (HTTP) | API, sert aussi la PWA et l'interface HQ en fichiers statiques |
| `worker` | Laravel + Horizon | Files d'attente : SMS, push, webhooks, OCR, puis argent |
| `scheduler` | Laravel | `schedule:run` chaque minute : purges, sauvegardes, puis rapprochement |
| `reverb` | Laravel Reverb | Temps réel (WebSocket) |
| `postgres` | PostgreSQL 16 | Base de la pile |
| `redis` | Redis 7 | Cache, files, verrous |
| `caddy` | Caddy | HTTPS (derrière Cloudflare), en-têtes de sécurité, compression |

Chaque pile a son réseau Docker, ses volumes et ses secrets (fichier d'environnement Portainer). Rien n'est partagé avec DiddiFree ni entre test et production.

Le HQ est servi sur un nom distinct (`hq.…`), protégé par Cloudflare Access. Portainer n'est jamais ouvert au public.

### 4.3 Contenu fonctionnel du socle

**Comptes et connexion** (C-01, N-07)
- `POST /api/v1/auth/otp` : envoie un code par SMS Orange, ou par le secours. Le code est stocké haché, valable 5 minutes, avec 5 essais au plus. La fréquence est limitée par numéro et par adresse IP.
- `POST /api/v1/auth/verify` : crée ou retrouve le compte et renvoie un **jeton Sanctum par appareil** (nom de l'appareil, dernière utilisation).
- `GET /api/v1/auth/devices` et `DELETE /api/v1/auth/devices/{id}` : voir et révoquer ses appareils.
- `POST /api/v1/auth/logout`.
- **Modèle** :
  - un `User` (téléphone unique, langue) ;
  - des `Profile` (ménagère, boutique, grossiste, préparateur, livreur), chacun avec un statut : `actif`, `en_attente`, `pieces`, `refuse` ou `suspendu` ;
  - un même téléphone peut avoir plusieurs profils.
- **Cloisonnement** (N-08) : des *policies* Laravel. Chaque requête ne voit que les données de ses propres profils. Des tests le vérifient pour chaque route.

**Profil et compte** (C-02, C-06)
- `GET` et `PATCH /api/v1/me` : nom, e-mail, langue (`fr` ou `en`).
- `DELETE /api/v1/me` : suppression du compte. Les données personnelles sont effacées ou anonymisées ; les écritures d'argent sont gardées sous forme anonymisée, comme l'exige la loi.

**Pièces** (C-03, N-08)
- `POST /api/v1/files` : envoi en morceaux. On reprend le fonctionnement de `pilotage/backend/files.js` : types autorisés, taille par type, quotas.
- **Stockage** : chiffré au repos par un volume chiffré ou par chiffrement applicatif. Les pièces d'identité sont lues par **liens signés qui expirent**.
- **Photos** : compressées par l'app avant envoi (N-04), au moins 1600 px, en JPEG de qualité 0,8.

**HQ : connexion des opérateurs et audit** (H-01, H-10, N-10)
- Opérateurs : e-mail, mot de passe et **code TOTP** (double vérification). Les 5 rôles et les périmètres actuels deviennent des *Gates* Laravel.
- Journal d'audit : même chaînage que le HQ actuel, `hash = SHA-256(hash précédent + contenu)`.
- Les lignes existantes sont importées de Neon dans l'ordre : la chaîne reste vérifiable de bout en bout.
- `GET /api/v1/hq/audit/verify`.

**Langues** (N-05) : les messages de l'API sont en français et en anglais (`lang/fr`, `lang/en`). L'anglais de la PWA se fait à l'étape 3.

### 4.4 Déploiement, sauvegardes et surveillance

- **CI** (`backend.yml`) à chaque envoi :
  - Pint (style), analyse statique (Larastan) ;
  - tests Pest sur PostgreSQL et Redis en conteneurs ;
  - `composer audit` ;
  - en plus des contrôles actuels (`tools/check.js`).
- **Déploiement** (`deploy.yml`) :
  1. l'image est construite et publiée sur GHCR, marquée par le commit ;
  2. sur `main`, la pile de test est déployée par le webhook Portainer ;
  3. la production est déployée sur une étiquette de version, après une approbation manuelle.
- **Sans coupure visible** (N-13) : les migrations doivent rester compatibles avec la version précédente. On démarre la nouvelle image, on attend que `/up` réponde, puis on bascule. Si `/up` ne répond pas, on garde l'ancienne image, ce qui fait le retour automatique.
- **Sauvegardes** (N-11) :
  - `pg_dump` chaque nuit et avant chaque déploiement ;
  - 30 jours de conservation ;
  - copie chiffrée vers l'autre serveur ;
  - une **restauration testée chaque mois** par une tâche planifiée sur une base jetable, avec un rapport d'état.
- **Surveillance** (N-06) :
  - Uptime Kuma dans Portainer vérifie chaque minute l'app (`/up`), l'API, Reverb et HQ, et alerte immédiatement ;
  - Sentry suit les erreurs du serveur et des téléphones ;
  - Horizon tableau de bord, réservé aux opérateurs.

### 4.5 Ordre de réalisation

| N° | Lot | Fin du lot |
|---|---|---|
| 1 | Dépôt privé, squelette Laravel, Docker, CI verte | Tests Pest verts en CI ; image publiée sur GHCR |
| 2 | Pile de test Portainer, déploiement automatique, Cloudflare | `https://test…/up` répond ; un envoi sur `main` déploie seul |
| 3 | Comptes : code SMS, jetons par appareil, profils, cloisonnement | Connexion avec un vrai SMS depuis un téléphone ; un profil ne lit pas les données d'un autre (tests) |
| 4 | Pièces et profil, suppression du compte | Envoi d'une vidéo en morceaux, lien expirant, compte supprimé |
| 5 | HQ : opérateurs avec TOTP, audit, import de l'audit Neon | Connexion avec un code TOTP ; `audit/verify` vrai après import |
| 6 | Branchement de la PWA (connexion, profil, pièces) et de l'interface HQ | Inscription réelle depuis la PWA ; dossier visible et validable dans HQ |
| 7 | Sauvegardes, restauration testée, surveillance, Sentry | Restauration réussie ; alerte reçue quand on arrête l'API |
| 8 | Pile de production (sans ouverture au public) | Production déployée sur une étiquette ; même contrôle `/up` |

Les lots 1 à 3 passent avant tout le reste : sans eux, aucune autre étape du planning ne peut être testée de bout en bout.

### 4.6 Ce qui est repris du HQ Node, et comment

| Module Node | Devient dans Laravel | Remarque |
|---|---|---|
| `backend/otp.js` | Service `Otp`, pilotes Orange, Twilio et Infobip | Mêmes règles : 5 min, 5 essais, numéros ivoiriens |
| `backend/security.js` (rôles, périmètres) | *Gates* et *policies* | Mêmes 5 rôles |
| `backend/audit.js` | Modèle `AuditEntry` en ajout seul (déclencheurs PostgreSQL) | Même formule d'empreinte, pour importer la chaîne |
| `backend/files.js` | Service `Fichiers` | Même découpage, mêmes quotas |
| `backend/decisions.js` | Actions de validation des dossiers (étape 7 du planning) | Mêmes contrôles obligatoires |
| `backend/aml.js` | Règles KYC et AML, branchées sur les vrais paiements (étape 5) | Même seuils, variables `AML_…` |
| `backend/shield.js`, `alerts.js` | Limitation de débit Laravel, journal de sécurité, Cloudflare | Le blocage d'IP se fait surtout chez Cloudflare |
| `backend/events.js` (événements de l'app) | Remplacé : l'app appelle directement l'API | `js/sync.js` est retiré au branchement |

Le HQ Node reste en service jusqu'à la fin de l'étape 7 du planning. On l'arrête une fois ses données importées et l'interface HQ branchée sur Laravel.

### 4.7 Critères de réception du socle

- [ ] Un envoi sur `main` déploie la pile de test sans intervention, et un échec de démarrage garde l'ancienne version.
- [ ] Inscription avec un **vrai SMS** sur un Android d'entrée de gamme et sur un iPhone.
- [ ] Un jeton révoqué depuis un autre appareil coupe l'accès immédiatement.
- [ ] Des tests automatiques prouvent que chaque route refuse les données d'un autre profil.
- [ ] Un opérateur se connecte avec son code TOTP, et chacune de ses actions apparaît dans l'audit.
- [ ] La vérification de l'audit est vraie après l'import des lignes du HQ actuel.
- [ ] Une sauvegarde de la nuit est restaurée avec succès.
- [ ] L'arrêt de l'API déclenche une alerte en moins de 2 minutes.

## 5. Risques

| Risque | Effet | Parade |
|---|---|---|
| Nom d'expéditeur SMS pas encore validé par Orange | Pas de vrai SMS au lot 3 | Lancer la demande dès maintenant ; Twilio SMS en secours pour les tests |
| Serveur sur site sans onduleur ni connexion de secours | Coupures pendant les paiements | Achat avant la production (cahier, 7.1) ; sinon production sur le VPS, avec l'autorisation ARTCI de transfert |
| Serveur Portainer non joignable depuis Internet | Le webhook de déploiement ne passe pas | Portainer vérifie lui-même le dépôt (mode prévu par le cahier) |
| Deux back-ends en parallèle pendant la transition | Données en double, confusion | Le HQ Node ne reçoit plus de nouveaux profils dès le lot 6 ; ses données sont importées une seule fois |
