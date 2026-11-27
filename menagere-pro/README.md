# Ménagère Pro — application (prototype de service, Abidjan)

Application web complète générée à partir du fichier Figma « Ménagère Pro · Toutes les interfaces · Français ».
Elle couvre les 6 espaces du service, avec tous leurs parcours et états d'écran :

| Espace (vue démo `#/espaces`) | Gabarit | Entrée |
|---|---|---|
| 01 · Ménagère (commander) | Android 360×800 | `#/menagere/home` · inscription `#/menagere/welcome` |
| 02 · Boutique (préparer & approvisionner) | Android 360×800 | `#/boutique/dashboard` · inscription `#/boutique/phone` |
| 03 · Grossiste (fournir) | Web 1440, responsive mobile | `#/grossiste/dashboard` · inscription `#/grossiste/register` |
| 04 · Préparateur au marché | Android 360×800 | `#/preparateur/03-slot` · connexion `#/preparateur/01-login` |
| 05 · Livreur | Android 360×800 | `#/livreur/11-home` · inscription `#/livreur/01-phone` |
| 06 · Opérations (piloter) | Web 1440 | `#/operations/dashboard` |

Données de démonstration : paiements, SMS, appels et imports sont simulés.

## Application mobile par profil

À l'ouverture (`#/`), l'app demande « Qui es-tu ? » : Ménagère, Boutique du quartier, Grossiste, Préparateur au marché
ou Livreur. Chaque profil n'accède qu'à son espace :
- les ménagères voient les boutiques de leur quartier ;
- seules les boutiques du quartier voient les grossistes (approvisionnement) ;
- le centre **Opérations** n'est accessible que sur le web (écran large) ;
- `#/espaces` ouvre la vue démo avec tous les espaces.

L'app est installable sur téléphone (PWA : `manifest.webmanifest`, `sw.js`).

## Circuit d'une commande (`js/flow.js`)

Ménagère paie → la commande apparaît chez le préparateur → panier prêt = livraison créée via l'API de livraison
→ le livreur reçoit la course → livrée → la ménagère voit le suivi.
L'état est conservé dans le navigateur (`js/store.js`) : pour plusieurs téléphones réels, il faut un serveur partagé.

## API de livraison (DiddiSend — invisible pour les utilisateurs)

`js/diddisend.js` appelle l'API ; **le nom DiddiSend ne doit jamais apparaître dans l'interface**.
Sans `baseUrl` dans `js/config.js`, le connecteur fonctionne en simulation. Les routes (`/deliveries`…) sont
provisoires et seront ajustées à la documentation de l'API. En production, passer par un proxy serveur qui
garde la clé d'API (ne pas la mettre dans le navigateur).

## Lancer

Aucune installation. Avec Node.js :

```powershell
node tools/serve.js
```

puis ouvrir http://localhost:5173. (Ouvrir `index.html` directement dans un navigateur fonctionne aussi.)

Sur ordinateur, les écrans mobiles s'affichent dans un cadre 360×800 ; sur téléphone, en plein écran.
La barre du haut permet de revenir aux espaces, de sauter à n'importe quel écran et, pour les espaces web,
de basculer en « Vue mobile ».

## Structure

```
index.html          point d'entrée
css/app.css         tokens Figma (couleurs, Poppins, rayons) + composants
js/core.js          déclaration des 6 espaces (gabarit, navigation, écran de départ)
js/app.js           routeur (#/espace/écran), gabarits app / field / desk, interactions
data/*.js           les écrans, par espace : MP.add('espace', { id: { title, nav, html, actions } })
assets/             logo, photos, icônes Lucide exportées du Figma
tools/check.js      contrôle : syntaxe, liens data-go cassés, assets manquants
tools/serve.js      petit serveur statique
```

Interactions génériques disponibles dans le HTML des écrans : `data-go="écran"` (ou `espace:écran`, `back`, `hub`),
`data-toast="…"`, `data-auto-go` + `data-delay`, groupes `data-single`/`data-choice` (`.chip`, `.option`),
`.switch`, `.stepper`, champs `.otp`.

Contrôle des données :

```powershell
node tools/check.js
```
