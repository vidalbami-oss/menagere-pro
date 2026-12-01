# Connexion avec Google (inscription Ménage)

Le bouton « Continuer avec Google » permet de s'inscrire sans recevoir de code : Google a déjà vérifié l'adresse e-mail.
- **Côté HQ** : `POST /api/auth/google` vérifie le jeton (signature, émetteur, audience, expiration, e-mail vérifié) et ouvre la session de l'appareil (voir `backend/google.js`).
- **Prérequis** : ni domaine ni envoi d'e-mail, seulement un **identifiant client OAuth** Google, gratuit.

> L'identifiant client n'est pas secret : il est lisible dans l'application. Le « code secret du client » affiché par Google n'est **pas** utilisé : ne le copie nulle part.

## 1. Projet Google Cloud

1. **Projet** : ouvre https://console.cloud.google.com avec le compte Google de l'entreprise, puis crée un projet nommé « Ménagère Pro ».
2. **Configuration** : dans le menu, ouvre **API et services › Écran de consentement OAuth**, aussi appelé **Google Auth Platform**, puis clique sur **Commencer**.
   - Nom de l'application : `Ménagère Pro`
   - Adresse e-mail d'assistance : ton adresse
   - Audience : **Externe**
   - Coordonnées du développeur : ton adresse
3. **Image de marque** (facultatif, conseillé) : ajoute le logo, la page d'accueil `https://menagere-pro.vercel.app` et la politique de confidentialité `https://menagere-pro.vercel.app/legal/confidentialite.html`.
4. **Audience › Publier l'application** : passe-la « En production ». Sinon, seuls les comptes que tu ajoutes comme testeurs peuvent se connecter. Les accès demandés (nom, e-mail, photo) sont basiques : aucune validation par Google n'est nécessaire.

## 2. Identifiant client

1. **Création** : ouvre **Clients › Créer un client** (ou **Identifiants › Créer des identifiants › ID client OAuth**).
2. **Type d'application** : **Application Web**, nommée « Ménagère Pro (web) ».
3. **Origines JavaScript autorisées** :
   - `https://menagere-pro.vercel.app`
   - `http://localhost:5173` (essais sur ton ordinateur)
   - `http://localhost` (essais locaux)
4. **URI de redirection autorisés** : aucun, la connexion se fait dans une fenêtre.
5. **Copie** : clique sur **Créer** et copie l'**ID client**. Il ressemble à `1234567890-abc123def456.apps.googleusercontent.com`.

## 3. Branchement

Le même identifiant se place à deux endroits :

| Où | Quoi |
|---|---|
| Application : `menagere-pro/js/config.js` | `google: { clientId: '…apps.googleusercontent.com' }` |
| HQ (Vercel › Settings › Environment Variables) | `GOOGLE_CLIENT_ID` = le même identifiant (Plain, Production), puis redéployer le HQ |

Le site de l'application se redéploie automatiquement après l'envoi sur GitHub.

## 4. Essai

1. **Bouton** : sur https://menagere-pro.vercel.app, ouvre Inscription Ménage. Le bouton **Continuer avec Google** apparaît en haut.
2. **Connexion** : choisis ton compte Google. Nom, prénom et e-mail se remplissent et le message « ✓ Connecté avec Google » s'affiche.
3. **Fin de l'inscription** : saisis la ville et le numéro, puis **Continuer** et **Créer mon compte** après avoir accepté les conditions.

Si quelque chose bloque :

| Message | Cause probable |
|---|---|
| « Connexion Google non configurée » | `GOOGLE_CLIENT_ID` absent du HQ, ou HQ pas redéployé |
| « jeton Google refusé » | identifiant différent entre l'application et le HQ |
| `origin_mismatch` dans la fenêtre Google | l'adresse du site n'est pas dans les origines autorisées |

## Limites

- **APK Android** : le bouton n'apparaît pas. Google refuse sa connexion dans une vue web intégrée, il faudra le module natif (Credential Manager).
- **Numéro** : il est déclaré, pas vérifié. Pour la vérification d'identité (KYC), un code par SMS reste nécessaire.
