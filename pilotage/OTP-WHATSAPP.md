# Codes de vérification (OTP) : mise en service

Le service est déjà en place dans l'API du HQ (`backend/otp.js`). L'app web et l'APK l'appellent :

| Route | Corps (JSON, en-tête `X-App-Key`) | Réponses |
|---|---|---|
| `POST /api/otp/send` | `{ "phone": "07 12 34 56 78", "lang": "fr" \| "en" }` | 200 code envoyé (`canal` : `sms` ou `whatsapp`) · 422 numéro invalide · 429 trop tôt (30 s) ou plus de 5 envois par heure · 502 refus du fournisseur · 503 fournisseur non configuré |
| `POST /api/otp/verify` | `{ "phone": "…", "code": "123456" }` | 200 code bon (usage unique) · 401 code faux (`restants`) · 410 expiré, épuisé ou déjà utilisé · 422 format |

Règles : 6 chiffres tirés par `crypto.randomInt`, valables 5 minutes, 5 essais. Le code et le numéro sont stockés hachés (HMAC-SHA256), dans la table `otp_codes`. Tests : `node tools/otp-test.js` (Orange, Twilio et Meta simulés) et `node tools/e2e.js`.

Fournisseur, au choix avec `OTP_PROVIDER` (aucun repli de l'un sur l'autre) :

| `OTP_PROVIDER` | Canal | Ce qu'il faut |
|---|---|---|
| `orange` (**retenu**) | SMS | un compte Orange Developer, une application abonnée à l'API SMS pour la Côte d'Ivoire et un forfait de SMS (section A) |
| `twilio` | WhatsApp | un compte Twilio, un expéditeur WhatsApp et des modèles Content d'authentification (section B) |
| `meta` | WhatsApp | un compte Meta for Developers vérifié (sections 1 à 5) |

## A. Orange : SMS (OTP_PROVIDER=orange)

1. Créez un compte sur https://developer.orange.com (e-mail et mot de passe : c'est à vous de le faire), puis confirmez l'e-mail.
2. Allez dans **MyApps**, puis **Create a new app**, et nommez-la `Ménagère Pro OTP`. Ajoutez l'API **SMS Côte d'Ivoire** (« SMS CI »).
3. Achetez un forfait de SMS pour **CIV**. Le forfait de départ est d'environ 20 SMS pour 320 FCFA et dure 7 jours ; les forfaits suivants coûtent par exemple 100 SMS pour 1 600 FCFA. Vous pouvez payer avec le crédit d'une SIM Orange ou avec Orange Money. Un forfait expiré ou épuisé fait échouer les envois, qui reçoivent alors une erreur 502 avec le code Orange dans les journaux.
4. Facultatif mais recommandé : demandez un **nom d'expéditeur** `MenagerePro` (11 caractères au maximum) avec le formulaire https://developer.orange.com/sms-api-queries/ . Il faut un justificatif. Sans ce nom, le SMS porte le nom généré par Orange (« SMS 123456 »). Depuis 2026, ce nom par défaut est refusé dans certains pays : demandez à l'équipe Orange s'il est encore accepté en Côte d'Ivoire avant d'acheter le forfait.
5. Dans l'application (**MyApps**), relevez le **Client ID** et le **Client Secret**.
6. Sur Vercel, dans le projet `menagere-pro-hq`, ajoutez les variables suivantes, puis redéployez :

| Variable | Valeur |
|---|---|
| `OTP_PROVIDER` | `orange` |
| `ORANGE_CLIENT_ID` | le Client ID |
| `ORANGE_CLIENT_SECRET` | le Client Secret (secret : marquez-le « Sensitive ») |
| `ORANGE_SMS_SENDER` | `2250000` (expéditeur Orange de la Côte d'Ivoire) |
| `ORANGE_SMS_SENDER_NAME` | `MenagerePro` une fois approuvé, sinon vide |

7. Activez l'envoi dans l'app (section 6 ci-dessous), avec `canal: 'SMS'`.

Pour vérifier le jeton et le solde du forfait, sans envoyer de SMS : `node tools/orange-check.js`. Il lit `ORANGE_CLIENT_ID` et `ORANGE_CLIENT_SECRET` dans `pilotage/.env` et appelle `GET https://api.orange.com/sms/admin/v1/contracts?country=CIV`. Un forfait non acheté apparaît avec `availableUnits: 0` et `status: PENDING`, et l'envoi d'un SMS répond alors `403 POL0001 Expired contract`.

État au 1er décembre 2026 : l'application `Menagere Pro OTP` (ID `OZ506yAvNvljsmD7`) est abonnée et son jeton fonctionne, mais la page d'achat de forfait d'Orange répond `HTTP_METHOD_NOT_SUPPORTED`. Une demande a été faite à l'équipe Orange locale.

## B. Twilio : WhatsApp (OTP_PROVIDER=twilio)

1. Créez un compte sur https://www.twilio.com et relevez l'**Account SID** et l'**Auth Token** dans la console.
2. Allez dans *Messaging*, puis *Senders*, puis *WhatsApp senders*, et enregistrez le numéro dédié +225 05 66 54 43 43. Twilio vous fait vous connecter à Facebook et choisir votre portefeuille Meta Business. Cette étape ne demande pas de compte Meta for Developers.
3. Ouvrez *Content Template Builder* et créez deux modèles de type **Authentication** (bouton « Copier le code », expiration de 5 minutes) : un en français, un en anglais. Relevez leurs SID, qui commencent par `HX…`.
4. Ajoutez ces variables : `OTP_PROVIDER=twilio`, `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN` (secret), `TWILIO_WHATSAPP_FROM=+2250566544343`, `TWILIO_OTP_CONTENT_SID_FR`, `TWILIO_OTP_CONTENT_SID_EN`.

## Meta : WhatsApp Cloud API (OTP_PROVIDER=meta)

Ce qui reste à faire, et que vous seul pouvez faire : les étapes 1 à 5 ci-dessous. Elles demandent votre compte Meta, l'acceptation des conditions de Meta et un moyen de paiement. Notez que la vérification du compte développeur a échoué le 1er décembre 2026 : aucun SMS de Meta n'est arrivé sur les numéros +225.

## 1. Application Meta de type « Business » avec WhatsApp

1. Ouvrez https://developers.facebook.com/ et connectez-vous avec le compte Facebook qui administre le portefeuille Meta Business de Ménagère Pro. Si ce n'est pas encore fait, acceptez les conditions développeur.
2. Ouvrez **Mes applications**, puis **Créer une application**.
3. Choisissez le cas d'usage **Autre**, puis le type **Business**. Donnez-lui le nom `Ménagère Pro OTP` et rattachez-la au portefeuille d'entreprise Ménagère Pro.
4. Dans le tableau de bord de l'application, ajoutez le produit **WhatsApp** (bouton **Configurer**). Meta crée alors un compte WhatsApp Business (WABA) et un numéro de test.

## 2. Numéro dédié

Contrainte : un numéro enregistré sur l'API Cloud ne peut pas rester en même temps sur l'application mobile WhatsApp ou WhatsApp Business. La « coexistence » proposée par Meta passe par l'inscription intégrée d'un fournisseur et comporte des limites. Le numéro dédié choisi évite ce problème : le numéro Business actuel reste sur le téléphone.

1. Numéro retenu : **+225 05 66 54 43 43**. Il ne doit avoir **aucun compte WhatsApp**. Si elle en a un, supprimez-le d'abord dans l'application : *Paramètres → Compte → Supprimer mon compte*. Cette ligne doit pouvoir recevoir un SMS ou un appel.
2. Dans **WhatsApp → Configuration de l'API** (ou dans WhatsApp Manager, sous **Numéros de téléphone**), cliquez sur **Ajouter un numéro de téléphone**.
3. Saisissez le nom d'affichage `Ménagère Pro`, puis le numéro au format `+225 07…`. Validez avec le code reçu par SMS ou par appel.
4. Si l'état du numéro reste « En attente », enregistrez-le avec un code PIN à 6 chiffres de votre choix (vérification en deux étapes). Remplacez les valeurs entre chevrons :
   ```powershell
   Invoke-RestMethod -Method Post -Uri "https://graph.facebook.com/v21.0/<PHONE_NUMBER_ID>/register" -Headers @{ Authorization = "Bearer <JETON>" } -ContentType "application/json" -Body '{"messaging_product":"whatsapp","pin":"<PIN_6_CHIFFRES>"}'
   ```
5. Ajoutez un **moyen de paiement** au compte WhatsApp, dans WhatsApp Manager sous *Paramètres → Paiements*. Les messages d'authentification sont facturés à l'unité.
6. Recommandé : lancez la **vérification de l'entreprise** dans Meta Business Suite, sous *Centre de sécurité*. Sans elle, le nombre de destinataires par jour est limité.

## 3. Identifiants : jeton permanent, Phone Number ID, WABA ID

1. Allez sur https://business.facebook.com/settings, puis **Utilisateurs → Utilisateurs système → Ajouter**. Nom : `menagere-pro-otp`, rôle : **Administrateur**.
2. **Attribuer des éléments** : donnez le **contrôle total** sur l'application `Ménagère Pro OTP` et sur le compte WhatsApp (WABA).
3. Cliquez sur **Générer un nouveau jeton**. Choisissez l'application, l'expiration **Jamais** et les autorisations `whatsapp_business_messaging` et `whatsapp_business_management`. Copiez le jeton : il ne sera plus affiché.
4. Ouvrez **WhatsApp → Configuration de l'API** dans l'application. Le numéro dédié y apparaît dans la liste « De ». Relevez :
   - le **Phone Number ID** (identifiant numérique, différent du numéro de téléphone) ;
   - le **WhatsApp Business Account ID**.

## 4. Modèle d'authentification `menagere_pro_otp` (français et anglais)

Allez dans WhatsApp Manager (https://business.facebook.com/wa/manage/message-templates/), puis **Créer un modèle**.

1. Catégorie : **Authentification**. Nom : `menagere_pro_otp`. Langues : **Français** (`fr`) et **Anglais** (`en`, et non « English (US) »).
2. Livraison du code : **Copier le code**.
3. Contenu : cochez **Ajouter une mention de sécurité** (« ne partagez pas ce code ») et **Ajouter un délai d'expiration** de **5 minutes**.
4. Texte du bouton : `Copier le code` en français, `Copy code` en anglais.
5. Le texte du message est imposé par Meta, avec le code en `{{1}}`. Le serveur envoie le code dans le corps et dans le bouton.
6. Envoyez pour validation. L'approbation prend généralement de quelques minutes à quelques heures. Les deux langues doivent être **Actives**.

## 5. Variables à renseigner

Dans Vercel, projet `menagere-pro-hq`, sous *Settings → Environment Variables* (Production), puis **redéployez**. En local, mettez les mêmes variables dans `pilotage/.env`, qui n'est jamais commité.

| Variable | Valeur |
|---|---|
| `OTP_PROVIDER` | `meta` |
| `WHATSAPP_ACCESS_TOKEN` | jeton permanent de l'étape 3 (secret : marquez-le « Sensitive » dans Vercel) |
| `WHATSAPP_PHONE_NUMBER_ID` | Phone Number ID du numéro dédié |
| `WHATSAPP_BUSINESS_ACCOUNT_ID` | WhatsApp Business Account ID |
| `WHATSAPP_OTP_TEMPLATE_NAME` | `menagere_pro_otp` |
| `WHATSAPP_API_VERSION` | facultatif, `v21.0` par défaut |
| `OTP_TTL_MIN`, `OTP_MAX_TRIES`, `OTP_SENDS_PER_HOUR` | facultatifs : 5, 5, 5 |

Testez ensuite avec votre propre numéro. `APP_KEY` est la clé du canal application, `MP_CONFIG.pilotage.appKey` :

```powershell
Invoke-RestMethod -Method Post -Uri "https://menagere-pro-hq.vercel.app/api/otp/send" -Headers @{ "X-App-Key" = "<APP_KEY>" } -ContentType "application/json" -Body '{"phone":"<VOTRE_NUMERO>","lang":"fr"}'
```

Le code doit arriver sur WhatsApp. En cas d'erreur 502, le code d'erreur de Meta figure dans les journaux Vercel (`[otp] WhatsApp a refusé l'envoi …`). Le code 132001 signale un modèle ou une langue introuvable. Le code 131030 signale un destinataire non autorisé : sur le numéro de test, seuls 5 destinataires vérifiés peuvent recevoir des messages.

## 6. Activer l'envoi dans l'app et l'APK (quel que soit le fournisseur)

Testez d'abord l'envoi sur votre propre numéro, avec la commande de la section 5. Le code doit arriver par SMS avec Orange, par WhatsApp avec Twilio ou Meta. En cas d'erreur 502, le code d'erreur du fournisseur figure dans les journaux Vercel (`[otp] …`).

Ensuite, dans `menagere-pro/js/config.js`, section `otp` :

```js
sendUrl: 'https://menagere-pro-hq.vercel.app/api/otp/send',
verifyUrl: 'https://menagere-pro-hq.vercel.app/api/otp/verify',
canal: 'SMS', // 'WhatsApp' avec Twilio ou Meta
```

Publiez ensuite le site, puis reconstruisez l'APK pour qu'il embarque cette configuration. Tant que ces URL sont vides, l'inscription garde le code de démonstration affiché à l'écran.
