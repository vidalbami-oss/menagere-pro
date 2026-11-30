# Ménagère Pro

Courses du quotidien livrées à domicile à Abidjan : ménagères, boutiques de quartier, grossistes, préparateurs au marché, livreurs, et un centre de pilotage interne.

## En ligne

| Quoi | Adresse | Mise à jour |
|---|---|---|
| Application web (PWA) | https://menagere-pro.vercel.app | automatique à chaque envoi sur `main` |
| Téléchargements (APK Android, iPhone, version ordinateur) | https://menagere-pro.vercel.app/telecharger.html | idem |
| Pages légales | `/legal/mentions-legales.html`, `/legal/cgu.html`, `/legal/confidentialite.html` | idem |
| Interface du pilotage HQ | https://menagere-pro-hq.vercel.app | idem (affiche « Serveur indisponible » tant que le serveur HQ n'est pas hébergé) |

## Dossiers

| Dossier | Contenu |
|---|---|
| `menagere-pro/` | Application web sans build (401 écrans, 6 espaces). `tools/check.js` vérifie les écrans, `tools/build-web.js` construit le site publié. |
| `menagere-pro-android/` | Application Android (Capacitor). `npm run apk` ; l'APK publié est suivi dans `release/`. |
| `pilotage/` | Centre de pilotage HQ : serveur Node + SQLite (`server.js`, `backend/`) et interface (`index.html`, `js/`). Voir `pilotage/LISEZMOI.md`. |
| `.github/` | CI (secrets, écrans, syntaxe, constructions, dépendances) et Dependabot. |

## Travailler en local

```bash
node menagere-pro/tools/serve.js 5173          # application : http://localhost:5173
node pilotage/server.js --dev                  # pilotage HQ : http://localhost:5180
node menagere-pro/tools/check.js               # 401 écrans, 0 problème attendu
node menagere-pro/tools/build-web.js           # site publié + APK + ZIP dans Menagere-Pro-Web/
```

## Avant le lancement public

- **Pages légales** : compléter les zones « à compléter » (raison sociale, RCCM, NCC, siège, contacts, récépissé ARTCI, délais) et les faire relire par un juriste.
- **Serveur HQ** : l'héberger avec un disque permanent (`pilotage/Dockerfile`), puis renseigner `HQ_API_URL` sur le projet Vercel `menagere-pro-hq` (voir `pilotage/LISEZMOI.md`, section « En ligne »).
- **Comptes et sessions côté serveur** : vérification du code SMS, plafonds KYC, rôles et données servies selon le profil (aujourd'hui contrôlés dans le navigateur).
- **Paiement Mobile Money réel** via le prestataire, avec confirmation signée côté serveur.
- **APK** : signer avec une clé de publication (l'APK actuel est signé avec la clé de débogage).

## Sécurité

- Audit interne : `AUDIT-SECURITE.md` (local, exclu de Git).
- Procédure d'incident et de violation de données : `SECURITE-INCIDENTS.md`.
