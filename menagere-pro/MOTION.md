# Ménagère Pro : spécification motion design

Stack : HTML/CSS/JS sans compilation (même code pour le web, la PWA et l'APK Capacitor).
Fichiers : `css/motion.css` et `js/motion.js` (moteur global), `css/vitrine.css` et `js/vitrine.js` (accueil animé),
`js/logo-inline.js` (logo découpé pour l'intro, généré par `node tools/inline-logo.js`).

## Principes
- Seules `transform` et `opacity` sont animées, ce qui passe par le GPU (60 i/s). Pas de `will-change` permanent.
- `prefers-reduced-motion: reduce` : intro sautée, durées ramenées à ~0, défilements automatiques arrêtés.
- Courbes d'accélération :

| Nom | Courbe | Usage |
|---|---|---|
| `--ease-out` | `cubic-bezier(.22,1,.36,1)` | entrées, transitions d'écran |
| `--ease-spring` | `cubic-bezier(.34,1.56,.64,1)` | ressort léger : onglets, puces, bouton ☰, modales |
| `--ease-in-out` | `cubic-bezier(.65,0,.35,1)` | tracé du logo, sorties |

## Ouverture de l'application (intro, environ 4,3 s, « Passer » ou toucher pour fermer)

| Temps | Événement |
|---|---|
| 0,15 → 1,1 s | le cercle se dessine (`stroke-dashoffset`), puis la flèche |
| 0,45 s | la feuille pousse (ressort, échelle 0 → 1) |
| 1,05 → 2,05 s | l'emblème, d'abord centré, glisse à gauche ; « Ménagère » puis « Pro » se dévoilent (révélation de gauche à droite) |
| 1,15 s | le point mangue apparaît |
| 1,9 s | le slogan s'écrit lettre à lettre (34 ms par lettre, curseur mangue), « cœur » et « livraison » en vert |
| ~3 s | message de bienvenue en bas (« Bienvenue » ou « Bon retour », selon le profil) et barre de progression |
| ~4,3 s | sortie : fondu, léger recul et flou, puis l'écran d'accueil rejoue son entrée |

Affichée une fois par lancement (`sessionStorage`). Pour la forcer, ajouter `?intro` à l'adresse.

## Transitions d'écran
- Les enfants du contenu entrent en décalé : 40 ms par élément, plafonné à 12, durée 550 ms, `--ease-out`.
- Navigation vers l'avant : arrivée par la droite (+16 px). Retour : par la gauche. Changement d'espace : montée en fondu.

## Réactions au toucher
- Pression : `scale(.96)` sur les boutons, `scale(.982)` sur les cartes, 90 ms. Relâchement : 240 ms.
- Ripple (onde au toucher) : posé dans un calque fixe au-dessus de l'élément, sans toucher à la mise en page ; 600 ms ; blanc sur fond foncé, vert sur fond clair.
- Vibration de 8 ms au toucher sur Android.
- Changement d'écran retardé de 120 ms pour laisser voir l'onde. Les doubles touchers sont ignorés.
- Onglet actif : pastille qui rebondit, icône qui saute. Puces et compteurs : petit rebond.
- Interrupteur : la pastille s'étire pendant l'appui. Compteurs KPI : montée de 0 à la valeur en 900 ms.
- Graphiques : barres qui poussent en décalé de 45 ms ; barres de progression qui se remplissent.

## Accueil (Ménagère « home », Boutique « dashboard »), de haut en bas
1. **Header** : logo, plus le bouton ☰ **Grossiste côté Boutique uniquement** (la ménagère ne voit jamais les grossistes). L'ombre apparaît dès qu'on fait défiler.
2. **Onglets** : l'indicateur glisse sous l'onglet choisi (450 ms, ressort). Un onglet filtre les articles et cale la bannière sur la diapo liée.
3. **Bannière** : diapo de 5,2 s, défilement avec aimantation au glisser, parallaxe de l'image (0,25), zoom lent (6 s).
   Le texte entre en décalé de 80 ms. Les indicateurs sont des barres qui se remplissent pendant la diapo.
   Pause au survol, au toucher, au focus, quand l'onglet est masqué ou quand la bannière sort de l'écran.
4. **Articles** : bande horizontale qui avance d'une carte toutes les 2,6 s (moitié du rythme de la bannière).
   À chaque diapo, les articles se remplacent par ceux du rayon de la diapo : sortie de 220 ms, puis entrée décalée de 50 ms par carte.
5. **Flux principal** : défilement vertical natif ; les blocs hors écran apparaissent au premier passage (montée de 14 px, 600 ms).

## Tiroir Grossiste (☰)
- Ouverture : le panneau glisse depuis la droite (550 ms, `cubic-bezier(.16,1,.3,1)`), le voile assombri apparaît en fondu (350 ms) et le ☰ se change en croix.
- Apparition progressive des blocs : raccourcis, puis grossistes, puis rayons et tarifs, puis bouton. Chacun avec un fondu et 22 px de translation, décalé de 55 ms, à partir de 120 ms.
- Fermeture : toucher en dehors, bouton ✕, touche Échap, glisser vers la droite (> 70 px) ou choix d'un lien. Le focus reste piégé dans le tiroir tant qu'il est ouvert.
- Boutique non validée : le tiroir affiche « Accès réservé » au lieu des prix.
