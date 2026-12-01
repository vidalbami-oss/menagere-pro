# Guide d'intégration mobile — Ménagère Pro

À lire avec `API_MOBILE_DOCS.md` (routes) et `models.ts` (types). URL de production : `https://menagere-pro-hq.vercel.app`.

## 1. Authentification sur mobile

**Il n'y a ni JWT, ni jeton de rafraîchissement, ni compte utilisateur côté serveur.** C'est le point le plus important pour l'intégration.

- **Canal application** : chaque requête porte l'en-tête `X-App-Key`. Cette clé est la même pour toutes les installations. Elle **identifie l'application** mais ne protège rien : elle est lisible dans l'app (faille connue « C1 » de l'audit de sécurité).
- **Inscription / connexion d'un utilisateur** : `POST /api/otp/send { phone, lang }` puis `POST /api/otp/verify { phone, code }`. Un `200 { ok: true }` signifie seulement « ce numéro est vérifié ». **Aucun jeton n'est rendu.**
- **Où vit le compte ?** Sur le téléphone, comme dans l'app actuelle (profil en stockage local). L'app envoie ensuite ses données au HQ par `POST /api/events` (`profil_menage` avec `otp: true`, `inscription`, `kyc`…).
- **Conséquence** : le serveur ne peut pas savoir quel utilisateur envoie un événement. Une vraie session par appareil (jetons Sanctum) est prévue dans le futur back-end Laravel (`docs/PLAN-SOCLE-LARAVEL.md`, lot 3). L'app doit isoler ses appels réseau dans une seule couche pour pouvoir changer d'API facilement.
- **Opérateurs HQ** (outil interne seulement) : `POST /api/auth/login` renvoie un jeton opaque valable 12 h (`Authorization: Bearer …`), sans refresh : il faut se reconnecter à l'expiration (401). La session est révoquée si **l'adresse IP et le User-Agent changent en même temps**. Sur mobile, l'IP change souvent : **gardez un User-Agent constant**.

## 2. Conseils pratiques

1. **Événements** : générez un UUID par événement et conservez-le. En cas d'échec réseau, renvoyez le même lot : les doublons sont ignorés. Regroupez au plus 200 événements par requête, et lisez `rejected` (la réponse vaut 202 même en cas de refus).
2. **Pièces** : envoyez les octets bruts avec le bon `Content-Type`. Au-delà de 4,4 Mo, découpez en morceaux de 3,5 Mo (`size=` sur le premier, puis `/api/uploads/<id>?part=n`). Sur un `409`, reprenez au morceau `next`. Rattachez l'`id` dans l'événement sous 24 h, sinon la pièce est supprimée.
3. **Limites** : sur un 429, réessayez plus tard avec un délai croissant (2 s, 4 s, 8 s…). OTP : 1 code toutes les 30 s et 5 par heure et par numéro ; affichez un compte à rebours.
4. **Décisions en temps réel** : connectez-vous à `GET /api/stream?client=app&key=…` (SSE). Le serveur ferme la connexion après environ 50 s : reconnectez-vous avec `Last-Event-ID`. Le flux contient **les décisions de tout le monde** : ne gardez que celles dont `target` est votre id de dossier (`DOS-…`) ou votre sujet KYC (`<profil>|<téléphone à 10 chiffres>`). En arrière-plan, le flux SSE ne tient pas : il n'y a pas encore de push natif (FCM/APNs). Relancez le flux au retour au premier plan.
5. **Bouclier** : évitez les chemins ou contenus « suspects » (balises `<script>`, morceaux SQL dans les champs ou le User-Agent). Ils provoquent un 400, et trois alertes critiques en 10 min bannissent l'IP pendant 60 min.

## 3. CORS et sécurité

- Les origines autorisées en production, vérifiées le 1er décembre 2026, sont `https://menagere-pro.vercel.app` et `https://localhost`. `https://localhost` est l'origine de l'APK Capacitor Android.
- **Application native** (Kotlin, Swift, React Native, Flutter avec un client HTTP natif) : il n'y a pas d'en-tête `Origin` et **CORS ne s'applique pas**. Rien à faire.
- **Application dans une WebView** (Capacitor, Ionic, Cordova) : l'origine doit figurer dans `CORS_ORIGINS` sur Vercel.
  - Android avec Capacitor : `https://localhost` est déjà autorisée.
  - **iOS avec Capacitor (`capacitor://localhost`) : bloquée aujourd'hui**, ainsi que `http://localhost`. Il faut demander à l'équipe de l'ajouter. `*` est refusé en production.
- En-têtes autorisés : `Content-Type`, `Authorization`, `X-App-Key`, `X-MP-Signature`, `Last-Event-ID`. Méthodes : `GET`, `POST`, `PATCH`, `OPTIONS`.
- Appelez toujours l'API en HTTPS (HSTS est actif). Ne journalisez jamais les codes OTP.

## 4. Variables publiques côté client

| Nom (côté app) | Valeur | Où la trouver |
|---|---|---|
| `API_BASE_URL` | `https://menagere-pro-hq.vercel.app` | `menagere-pro/js/config.js` → `pilotage.endpoint` |
| `APP_KEY` (en-tête `X-App-Key`) | à demander à l'équipe | `pilotage.appKey` dans `menagere-pro/js/config.js`. Elle doit être égale à la variable `APP_KEY` du projet Vercel `menagere-pro-hq`. Je ne la recopie pas ici |
| `APP_KEY` en local | `dev-app-key` | serveur lancé avec `npm run dev` |
| `OTP_CANAL` | `SMS` (Orange) ou `WhatsApp` | renvoyé aussi par `/api/otp/send` (`canal`) |
| `ANDROID_APP_ID` | `com.menagerepro.app` | `menagere-pro-android/capacitor.config.json` |

Aucun service tiers n'a de clé côté client : **pas de Supabase, Firebase ni Stripe**. Les entrées `diddisend`, `ocr` et `push` (`vapidPublicKey`) de `config.js` sont vides (mode démo). Les secrets (`SERVER_SECRET`, `WEBHOOK_SECRET`, Orange, Twilio, Meta, Neon, Blob) restent sur le serveur et ne doivent jamais être livrés dans l'app.

## 5. Comptes de test

**Utilisateurs de l'app** : il n'existe pas de compte à créer côté serveur.
- **En production**, il faut un vrai numéro ivoirien qui reçoit le code par SMS ou WhatsApp. Limites : 5 codes par heure. Si `/api/otp/send` répond 503, le fournisseur n'est pas configuré : prévenez l'équipe.
- **En local** :
  1. Lancez `cd pilotage && npm install && npm run dev`. L'API est alors sur `http://localhost:5180` et la clé est `dev-app-key`.
  2. Sans fournisseur OTP configuré dans `pilotage/.env`, l'envoi de code répond 503. Testez alors le reste du parcours en sautant l'étape du code, comme le fait l'app web en mode démo.

**Opérateurs HQ** :
- **En local** : au premier démarrage, `npm run dev` crée un compte superviseur (`admin@menagerepro.ci`) et 4 comptes de démonstration : `didier@`, `grace@`, `hamed@` et `lecture@menagerepro.ci`. Leurs mots de passe sont **affichés une seule fois dans la console**.
- **En production** : demandez à la supervision de créer un compte en rôle `lecture` (`POST /api/operateurs`, voir la doc § B10). Aucun mot de passe de test n'est publié.

## 6. Points ouverts à signaler à l'équipe

- L'événement `consentement` (acceptation des CGU) est refusé par le serveur : le type est à ajouter.
- Le flux des décisions n'est pas filtré par utilisateur.
- `/api/otp/verify` ne rend aucune preuve, et il n'y a pas de session par appareil : c'est à faire dans le back-end Laravel.
- iOS (`capacitor://localhost`) n'est pas dans `CORS_ORIGINS`.
- Une route inconnue appelée sans jeton répond 401 (`connexion requise`) au lieu de 404 : en cas de 401 inattendu, vérifier d'abord le chemin.

## 7. Tester dans Postman ou Insomnia

Importer `openapi.json` (OpenAPI 3.0.3, validé avec swagger-parser). Choisir le serveur « Production ». Renseigner la clé `X-App-Key` dans l'authentification `appKey`. Les routes du tag « Opérateurs » demandent un jeton obtenu par `POST /api/auth/login`.
