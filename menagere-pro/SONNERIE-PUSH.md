# Sonnerie des commandes et notifications Push

Ces fonctions concernent les profils Grossiste, Boutique, Préparateur et Livreur.

## Fonctionnement

1. **Une commande arrive.** Une notification « nouvelle commande » destinée au rôle connecté déclenche `MP.sonnerie.ring()` (fichier `js/sonnerie.js`). Ce sont ces types de notification :
   - Grossiste : `gros` ;
   - Boutique : `nouvelle` ;
   - Préparateur : `verifier` ou `nouvelle` ;
   - Livreur : `retrait`.
2. **La sonnerie se répète, avec vibration.** Elle est générée par la Web Audio API :
   - un **double carillon** pour la Boutique et le Grossiste (toutes les 3,2 s) ;
   - une sonnerie **rythmée** pour le Préparateur et le Livreur (toutes les 2,4 s).

   Un fichier `.mp3` ou `.wav` personnel peut la remplacer : `MP_CONFIG.sonnerie.fichiers[rôle]`.
3. **Une bannière « Nouvelle commande reçue ! »** clignote doucement. Si l'appareil demande moins d'animations, elle affiche une bordure épaisse fixe à la place. Elle reste visible d'un écran à l'autre.
4. **Pour l'arrêter :**
   - **« Accepter / Voir la commande »** arrête la sonnerie et ouvre l'écran des commandes du rôle ;
   - **« Couper la sonnerie »** arrête le son, mais la commande reste affichée.

   Plusieurs commandes à la suite sont mises en file d'attente (« +2 autres en attente »).
5. **Son bloqué** (l'audio n'est débloqué qu'au premier toucher) : un message invite à toucher l'écran, et la bannière clignote en attendant.
6. **Accusés de réception vers HQ.** Chaque étape part en temps réel par `MP.sync.emit('sonnerie', …)` :
   - `sonne` : la commande vient d'arriver ;
   - `acceptee` : la personne a accepté, avec le délai en secondes ;
   - `coupee` : la sonnerie a été coupée ;
   - `sans_reponse` : personne n'a répondu dans le délai choisi (30 s, 1, 2 ou 5 min).

## Réglages (pour chaque rôle)

On les trouve à deux endroits :
- le bouton cloche de l'en-tête ;
- Paramètres › « Sonnerie des commandes ».

| Réglage | Valeur par défaut |
|---|---|
| Activée / Désactivée | Activée |
| Volume | 0,8 |
| Prévenir l'équipe après (délai sans réponse) | 1 min |

On y trouve aussi les boutons « ▶ Tester la sonnerie » et « Simuler réception commande ».

Les réglages sont stockés dans `localStorage` sous la clé `mp.sonnerie.<rôle>`.

## Push Web : alerte même appli fermée

- **Autorisation** : une carte « Ne rate aucune commande » explique d'abord, puis « Autoriser les alertes » ouvre la demande du navigateur, uniquement après un toucher.
- **États affichés** : à demander, refusé (avec le chemin pour réactiver), local, Push actif.
- **Abonnement** (`js/push.js`) : il est envoyé au serveur avec le rôle. Il est refait automatiquement si le rôle change sur le téléphone.
- **Service worker** (`sw.js`, événement `push`) :
  - **appli visible** : la page sonne elle-même ;
  - **appli en arrière-plan ou fermée** : notification système qui reste affichée et vibre, avec les boutons « Accepter / Voir » et « Couper ».

  Un toucher ouvre ou ramène l'appli sur l'écran des commandes.
- **Son en arrière-plan** : c'est le son de notification du téléphone. Un service worker ne peut pas jouer la sonnerie Web Audio ; la sonnerie complète reprend dès que l'appli est ouverte.

### Serveur d'envoi (`tools/push-server.js`, Node 18 ou plus, sans dépendance)

```
node tools/push-server.js              # http://localhost:5190
node tools/push-server.js --self-test  # vérifie le chiffrement et la signature
```

| Route | Contenu |
|---|---|
| `GET /push/vapid` | Clé publique VAPID |
| `POST /push/subscribe` | `{ role, subscription }` |
| `POST /push/send` | `{ role, title, body, commande, url }` : envoie à tous les abonnés du rôle (en-tête `X-Push-Key: PUSH_ADMIN_KEY` hors localhost) |
| `GET /push/health` | Nombre d'abonnements par rôle |

**Variables d'environnement :**
- `PUSH_PORT`
- `VAPID_PUBLIC_KEY` et `VAPID_PRIVATE_KEY` (générées dans `tools/.push/` si absentes)
- `VAPID_SUBJECT`
- `PUSH_ADMIN_KEY`
- `PUSH_CORS`

**Normes :** VAPID (RFC 8292) et chiffrement `aes128gcm` (RFC 8291).

**Sécurité :** `tools/.push/` contient la clé privée. Ce dossier n'est jamais copié dans l'APK, et doit rester hors des archives et du dépôt.

**Production :**
- appeler `/push/send` depuis le back-end dès qu'une commande est attribuée à un grossiste, une boutique, un préparateur ou un livreur ;
- stocker les abonnements en base ;
- renseigner `MP_CONFIG.push.server` (HTTPS obligatoire pour le Push Web).

### Application Android (APK Capacitor)

Le Push Web n'existe pas dans la vue web Android. Pour les alertes appli fermée, il faut :
- le module `@capacitor/push-notifications` ;
- Firebase Cloud Messaging, avec un canal de notification Android dont le son et la vibration sont réglés à « haute importance ».

La charge utile reste la même. Dans l'APK actuel, la sonnerie fonctionne quand l'appli est ouverte.
