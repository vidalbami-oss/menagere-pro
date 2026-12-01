# Codes de vérification par e-mail (Resend)

Le HQ envoie le code de l'inscription par e-mail avec **Resend** (resend.com), quand la personne choisit « E-mail ».
Le code fait 6 chiffres. Il reste valable 5 minutes et ne sert qu'une fois. Il n'est jamais stocké en clair (voir `backend/otp.js`).

Deux variables suffisent sur le HQ : `RESEND_API_KEY` (secrète) et `MAIL_FROM` (l'expéditeur).

## 1. Un nom de domaine à toi

Resend n'envoie à n'importe quelle adresse que depuis un **domaine vérifié**, par exemple `menagerepro.ci`. Sans domaine, il n'envoie qu'à l'adresse de ton propre compte Resend : c'est utile pour un essai, pas pour la production.

Conseil : utilise un sous-domaine réservé aux envois, comme `mail.menagerepro.ci`. La réputation des e-mails de ta boîte principale reste ainsi à l'abri.

## 2. Compte et domaine Resend

1. **Compte** : crée ton compte sur https://resend.com.
2. **Domaine** : va dans **Domains › Add Domain**, saisis ton domaine ou sous-domaine et choisis la région la plus proche de tes utilisateurs.
3. **DNS** : Resend affiche des enregistrements DNS, en général un TXT « SPF », un MX et un TXT « DKIM » (`resend._domainkey`). Ajoute-les tels quels dans l'espace DNS de ton fournisseur de domaine.
4. **Vérification** : clique sur **Verify DNS Records**. Le statut passe à **Verified**, parfois en quelques minutes, parfois en plusieurs heures.
5. **DMARC (facultatif, conseillé)** : un TXT `_dmarc` avec `v=DMARC1; p=none;`. Il améliore l'arrivée en boîte de réception.

## 3. Clé d'API

1. **Création** : va dans **API Keys › Create API Key**, choisis la permission **Sending access** et limite-la à ton domaine.
2. **Copie** : copie la clé (elle commence par `re_`). Resend ne l'affiche qu'une fois.
3. **Confidentialité** : ne la colle ni dans l'application, ni dans le dépôt, ni dans une conversation.

## 4. Variables sur le HQ (Vercel)

Va dans le projet Vercel du HQ, puis **Settings › Environment Variables** :

| Nom | Valeur | Type | Environnement |
|---|---|---|---|
| `RESEND_API_KEY` | la clé `re_…` | Sensitive | Production (et Preview si besoin) |
| `MAIL_FROM` | `Ménagère Pro <codes@mail.menagerepro.ci>` (ton domaine vérifié) | Plain | Production |

Ensuite, redéploie le HQ (**Deployments › … › Redeploy**) pour que les variables soient prises en compte.

En local, ajoute les deux mêmes lignes dans `pilotage/.env`. Ce fichier n'est jamais envoyé sur GitHub.

## 5. Essai

1. **Inscription** : sur l'application, choisis Inscription Ménage, renseigne tes informations, puis **Recevoir mon code par : E-mail**.
2. **Réception** : le code arrive avec l'objet « Ton code Ménagère Pro : 123456 ».
3. **Saisie** : saisis-le. La session de l'appareil est ouverte et l'inscription se termine.

Si l'e-mail n'arrive pas :
- **Journaux** : regarde les journaux du HQ (Vercel › Logs), qui commencent par `[otp]`. Ils donnent la réponse de Resend : domaine non vérifié, clé invalide ou expéditeur refusé.
- **Courriers indésirables** : vérifie ce dossier, surtout au début, tant que le domaine n'a pas d'historique d'envoi.

Limites intégrées :
- un nouvel envoi à la même adresse au plus toutes les 30 secondes ;
- 5 codes par adresse et par heure (`OTP_SENDS_PER_HOUR`) ;
- 5 essais par code (`OTP_MAX_TRIES`).

## Bon à savoir

- **Numéro de téléphone** : avec l'e-mail, le numéro saisi est **déclaré**, pas vérifié. La personne peut commander, mais la vérification d'identité (KYC) demandera un code par SMS.
- **SMS** : l'envoi par SMS reste possible en parallèle (`OTP_PROVIDER`). Le contrat SMS Orange actuel est expiré et doit être renouvelé sur https://developer.orange.com.
