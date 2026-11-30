# Conformité : KYC et AML

Ce document couvre deux dispositifs de Ménagère Pro :
- **KYC** : la vérification d'identité des utilisateurs ;
- **AML** : la surveillance contre le blanchiment d'argent.

Ils s'appliquent à l'application et à HQ.

## Dans l'application

| Niveau | Nom | Comment on l'obtient |
|---|---|---|
| 1 | Téléphone vérifié | code SMS à l'inscription |
| 2 | Identité vérifiée | pièce d'identité et selfie avec consigne, validés dans HQ |
| 3 | Entreprise vérifiée | grossiste ou boutique dont le registre du commerce est aussi contrôlé |

### Ménage

L'inscription reste sans pièce d'identité. La vérification est demandée seulement pour dépasser les plafonds du niveau 1. Au-delà du plafond, la commande est mise en attente et la feuille « Vérification d'identité » s'ouvre.

| Niveau | Plafond par commande | Plafond par mois |
|---|---|---|
| 1 | 500 000 F | 1 000 000 F |
| 2 | 2 000 000 F | 6 000 000 F |

### Professionnels (grossiste, boutique, préparateur, livreur)

Leur inscription contient une étape « Identité » avec les éléments suivants :
- date de naissance ;
- nationalité ;
- type, numéro et validité de la pièce ;
- selfie avec une consigne tirée au hasard ;
- déclaration PPE (personne politiquement exposée) ;
- origine des fonds, pour les grossistes et les boutiques ;
- consentement.

Les versements de gains restent bloqués tant que l'identité n'est pas vérifiée.

### Fichiers et accès

| Fichier | Rôle |
|---|---|
| `menagere-pro/js/kyc.js` | feuille « Vérification d'identité », plafonds, décisions reçues |
| `menagere-pro/js/inscription.js` | étape « Identité » de l'inscription |

- **Accès** : Paramètres › Vérification d'identité.
- **Réglage** : plafonds dans `MP_CONFIG.kyc`.
- **Sur le téléphone** : le numéro de pièce est effacé après l'envoi.
- **Pièces** : elles sont téléversées vers HQ et ne restent pas dans l'application.

## Dans HQ : vue « Conformité KYC · AML »

La vue a quatre onglets :
- **Alertes AML** : examiner, classer sans suite avec une analyse, préparer une déclaration de soupçon, suspendre le compte.
- **Identités (KYC)** : voir la pièce, le selfie et la consigne, le criblage et le risque. On valide (niveau 2 ou 3) ou on refuse avec un motif.
- **Déclarations de soupçon** : téléchargement en JSON du dossier préparé pour la CENTIF.
- **Règles et plafonds** : seuils en vigueur.

### Règles de surveillance

Les règles sont évaluées à chaque événement reçu, dans `pilotage/backend/aml.js`.

| Règle | Déclencheur | Gravité |
|---|---|---|
| R1 | une commande au-dessus du seuil (2 000 000 F) | élevée |
| R2 | fractionnement : au moins 3 commandes en 24 h, chacune sous le seuil, total au-dessus | élevée |
| R3 | plus de 10 commandes en 24 h | moyenne |
| R4 | plafond du niveau KYC dépassé | moyenne |
| R5 | personne politiquement exposée (PPE) | moyenne |
| R6 | nom proche d'une entrée des listes de sanctions | élevée |
| R7 | même numéro de pièce sur plusieurs comptes | élevée |
| R8 | pièce d'identité expirée | faible |

### Garde-fous

- **Interdiction d'informer** :
  - les alertes, les analyses et les déclarations ne partent jamais vers l'application ;
  - une suspension n'envoie qu'un message neutre : « vérification de sécurité » ;
  - le motif interne reste dans HQ.
- **Validation d'une identité** :
  - elle exige trois contrôles cochés : pièce, selfie, criblage ;
  - elle est refusée en cas de pièce expirée ;
  - elle est refusée si une correspondance de sanctions n'a pas été levée.
- **Réservé à la conformité** :
  - valider une personne politiquement exposée ou un risque élevé ;
  - lever un faux positif ;
  - suspendre ou réactiver un compte ;
  - classer ou déclarer une alerte.
- **Flux général de HQ** : les données d'identité sont masquées (« ••• »). Seules les vues Conformité les affichent.
- **Déclarations de soupçon** : non modifiables et non supprimables (déclencheurs SQL).
- **Journal d'audit** : chaque décision y est tracée, et le journal est chaîné.

### Rôles

| Rôle | Droits |
|---|---|
| Conformité (KYC · AML) | identités, alertes, déclarations, suspension |
| Validation des dossiers | lire et vérifier les identités ordinaires |
| Superviseure | tous les droits |

Pour donner le rôle Conformité à un opérateur : HQ › Opérateurs › Modifier › Rôle.

## À faire avant la production

1. **Listes de sanctions** : remplacer `pilotage/backend/sanctions.json` par les listes officielles applicables, par exemple la liste consolidée du Conseil de sécurité des Nations unies et la liste nationale de gel des avoirs. Les mettre à jour chaque jour. On peut aussi pointer `SANCTIONS_FILE` vers le fichier tenu à jour. L'entrée livrée est fictive et ne sert qu'aux essais.
2. **Seuils et plafonds** : les faire valider par le responsable conformité. Ils se règlent dans `.env` (`AML_…`, `KYC_…`) et dans `MP_CONFIG.kyc`.
3. **Déclaration à la CENTIF** : HQ prépare le dossier, et l'envoi se fait par le canal officiel de la CENTIF.
4. **Conservation** : garder les dossiers 10 ans après la fin de la relation. HQ ne supprime rien.
5. **Données personnelles** : vérifier les formalités auprès de l'ARTCI (traitement de pièces d'identité et de selfies).
6. **Vérification automatique** : on peut brancher un service de vérification de pièce ou de vivacité. Il suffit d'appeler `aml.upsertKyc` avec son résultat.

Ce dispositif est un outil. Il ne remplace pas l'avis d'un juriste ni la validation par le responsable conformité.
