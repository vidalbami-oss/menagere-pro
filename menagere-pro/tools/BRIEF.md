# Brief — convertir des écrans Figma en écrans de l'app Ménagère Pro

## Contexte
`menagere-pro/` est une application web sans build (HTML/CSS/JS) qui reproduit le fichier Figma
`CL7J93UgfvpBCtVDicin6W` (~400 écrans, 6 espaces). Le socle est fait :
- `js/core.js` — déclare les 6 espaces (gabarit, onglets de navigation, écran de départ). **Ne pas modifier.**
- `js/app.js` — routeur, gabarits, interactions. **Ne pas modifier.**
- `css/app.css` — tokens + classes. **Ne pas modifier.** Lis-le en entier avant de commencer : c'est ton vocabulaire.
- `data/*.js` — un fichier par lot d'écrans. Tu remplis **uniquement** le fichier de ton lot.
- Exemples de référence déjà convertis (à lire avant de commencer, ils montrent le niveau attendu) :
  `data/menagere-1.js` (home, phone), `data/boutique.js` (dashboard), `data/preparateur.js` (03-slot),
  `data/livreur.js` (11-home), `data/grossiste.js` (dashboard), `data/operations.js` (dashboard).

## Outils Figma
Pour chaque écran de ton lot (`tools/batches/<lot>.txt`, format `nodeId | nom du frame`), appelle
`get_design_context` avec : `fileKey: "CL7J93UgfvpBCtVDicin6W"`, `nodeId`, `sessionId: "36ed3d90-24fd-415c-bebb-8d6adf1fb19b"`,
`skillNames: "figma-design-to-code"`, `clientLanguages: "html,css,javascript"`, `clientFrameworks: "unknown"`.
(Charge l'outil via ToolSearch : `select:mcp__fa07c8dd-b271-48a8-84b7-513254f13ed7__get_design_context`.)
Le code renvoyé (React + Tailwind) est une **référence visuelle**, pas du code à copier : traduis-le dans le
vocabulaire de `css/app.css`. La capture d'écran renvoyée est la cible visuelle.
Si la réponse est « sparse »/métadonnées seulement, rappelle `get_design_context` sur les enfants visibles.

## Limite d'appels Figma (important)
Le compte a une limite d'appels à court terme. Fais **un seul appel Figma à la fois** (jamais en parallèle, ne lance pas
de sous-agents). Si un appel répond « You've reached the Figma MCP tool call limit… », attends 60 s
(`Start-Sleep -Seconds 60`) puis réessaie le même écran ; recommence jusqu'à 10 fois (attente 120 s après 3 échecs).
Ne t'arrête qu'après 10 échecs consécutifs, et indique alors l'écran où reprendre.
Avant de commencer, regarde quels écrans de ton lot sont **déjà** dans le fichier de données : ne les refais pas.

## Identifiant d'écran (clé dans MP.add) — à partir du nom du frame
- `Ménagère / <id> / …` → `<id>` (ex. `cart`, `tracking-replacement`, `shops-empty`)
- `Boutique / <id> / …` → `<id>`
- `PF|FR|<id>|…` → `<id>` (ex. `04-shops`, `state-shops-empty`, `call-support`)
- `DL|FR|<id>|…` → `<id>` (ex. `16-retail`, `proof-absent`)
- `G|FR|D|<id>` → `<id>` ; `O|FR|D|<id>` → `<id>`
Les liens Figma utilisent les mêmes identifiants : un nœud nommé `go:shops`, `…|go:shops` ou `@go:04-shops|Libellé`
devient `data-go="shops"` / `data-go="04-shops"`. C'est la navigation de l'app : **reporte tous les go:**.

## Format d'un écran
```js
MP.add('<espace>', {
  '<id>': {
    node: '5:123',             // id du frame Figma
    title: 'Titre de l’écran', // texte du titre
    nav: 'home',               // onglet actif (id dans core.js) ; false si la barre de navigation est absente/masquée
    back: { go: '04-shops', label: 'Retour' }, // gabarit field uniquement ; omettre si le retour est hidden
    subtitle: '…',             // gabarit desk uniquement (2e ligne du "Page title")
    html: `…`,                 // contenu
    actions: `…`,              // bouton(s) du bas (gabarits app & field)
    modal: `…`,                // gabarit desk : contenu d'une fenêtre modale par-dessus la page, si le Figma en montre une
  },
});
```
Ce que l'app rend elle-même (ne pas le mettre dans `html`) :
- **app** (Ménagère, Boutique) : l'en-tête logo, la zone "Action principale" (tu fournis son contenu dans `actions`), la
  "Navigation Ménagère/Boutique". Tout le contenu de "Parcours" va dans `html`, **y compris** le lien retour
  (`<a class="back" data-go="…"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour</a>`) et le titre `<h1 class="h1">`.
- **field** (Préparateur, Livreur) : barre d'état, logo, lien retour (`back`), titre (`title`), barre de navigation.
  `html` = contenu du "Corps" du "Défilement vertical" ; `actions` = bouton(s) placés sous la zone défilante (y≈664).
  Onglets : préparateur `slot|shops|baskets|account`, livreur `home|tour|earnings|account` (onglet actif = fond #E6F2EB /
  nom "Onglet actif / …"). Navigation `hidden="true"` → `nav: false`.
- **desk** (Grossiste, Opérations) : barre latérale, en-tête (texte par défaut de l'espace ; si différent → `header: '…'`),
  le bloc "Page title" (`title` + `subtitle`). `html` = le reste du "Body". Onglet latéral actif (fond #E6F2EB) → `nav`.
  Onglets grossiste `dashboard|orders|catalog|shops|statements|team|account`, opérations
  `dashboard|routes|alerts|orders|districts|validation|settings`. Écrans sans barre latérale (ex. inscription) → `side: false`.

## Règles de conversion
1. **Texte** : recopie exactement le texte affiché (français, apostrophes typographiques ’, espaces insécables, « 7 500 F »).
   Les noms de calques commençant par `en:` sont des libellés anglais : ignore-les, prends le contenu du texte.
2. **Classes** : utilise les classes de `css/app.css` quand elles correspondent (`card`, `card pale`, `card tight`, `fcard`,
   `btn`, `btn secondary`, `badge orange|dark|green|pale|red`, `field`/`input`, `chips`/`chip`, `option`, `kpis`/`kpi`,
   `panel`, `panel pale`, `table`/`tr`, `filters`, `bars`, `kv`, `steps`/`step`, `progress`, `photo`, `map`, `skeleton`,
   `spinner`, `grid2`, `grid-aside`, `h1 h2 h3 p small lead`, utilitaires `t-green b sb fs18 row stack`…).
   Sinon, `style="…"` en ligne avec les valeurs exactes du Figma (couleurs, rayons, tailles). Pas de positionnement absolu :
   traduis en flux (flex/grid) en respectant espacements et tailles. Pas de Tailwind.
3. **Interactivité** (c'est une app, pas une image) :
   - champs de saisie → vrais `<input class="input" value="…">` / `<textarea>` / `<select>` dans `.field` avec `<label>` ;
   - code SMS / PIN → `<div class="otp"><input inputmode="numeric" maxlength="1" value="4">…</div>` ;
   - choix unique (créneaux, moyens de paiement, raisons…) → conteneur `data-single` + `.chip` ou `data-choice` + `.option`
     (la sélection Figma porte `on`) ; interrupteurs → `<span class="switch on"></span>` ; quantités →
     `<div class="stepper"><button data-step="-1">−</button><span class="val">2</span><button data-step="1">+</button></div>` ;
   - tout élément `go:` → `data-go="<id>"` (sur `<a>`, `<button>`, `.card`, `.tr`…) ;
   - action sans écran cible (appeler, partager, télécharger, renvoyer le SMS…) → `data-toast="Message court en français"` ;
   - écran d'attente transitoire (ex. « Valide sur ton téléphone », import en cours) → ajoute un élément
     `data-auto-go="<écran suivant>" data-delay="3000"` **seulement** si la suite est évidente. Les écrans d'état
     (vide / chargement / hors connexion / erreur) restent statiques, avec leurs boutons (Réessayer → data-go vers l'écran liste).
4. **Assets** : jamais d'URL figma.com dans le code. Pour chaque image/SVG du design :
   - icônes `Lucide / <nom>` → `assets/icons/<espace>/<nom>.svg` (espace = menagere|boutique|grossiste|preparateur|livreur|operations).
     Si le fichier existe déjà, réutilise-le ; sinon `curl.exe -sL -o "assets/icons/<espace>/<nom>.svg" "<url>"`.
   - photos/illustrations → télécharge dans un fichier temporaire, calcule `(Get-FileHash f).Hash.Substring(0,8).ToLower()`,
     puis place-la en `assets/img/<slug-du-nom-de-calque>-<hash>.png` (si ce fichier existe déjà, supprime le temporaire).
   - `<img src="…" alt="description courte en français">` (alt="" pour les icônes décoratives). N'inline jamais un SVG,
     ne redessine rien, ne remplace pas une image par une autre. Logo : déjà géré par les gabarits.
   - Respecte la taille rendue (ex. photo 320×134 → `class="photo" style="height:134px"`).
5. **JS** : le contenu est dans des template literals. Échappe `` ` `` → `` \` `` et `${` → `\${` dans le texte.
6. **Écriture incrémentale** : ajoute les écrans à ton fichier `data/<lot>.js` au fur et à mesure (toutes les 3–5 conversions),
   en les insérant avant le `});` final, pour ne rien perdre. Garde l'ordre du fichier de lot. Commentaire bref au-dessus de
   chaque groupe d'écrans si utile.
7. **Contrôle** : à la fin (et de temps en temps), depuis `menagere-pro/` : `node tools/check.js <lot>`.
   Il faut **0** `SYNTAX`, `DUPLICATE`, `REMOTE ASSET`, `FIGMA URL`, `MISSING ASSET`.
   Les `MISSING TARGET` vers des écrans d'un autre lot sont normaux ; mais vérifie que chaque cible respecte bien la
   convention d'identifiant ci-dessus (une faute de frappe = lien cassé).
8. N'édite aucun autre fichier que `data/<ton lot>.js` (et les assets que tu télécharges).

## Rapport final (≤ 250 mots)
Nombre d'écrans convertis / total du lot, écrans sautés et pourquoi, cibles `data-go` pointant hors de ton lot,
couleurs ou motifs récurrents qui manquaient dans `app.css` (avec valeurs), tout problème rencontré.
