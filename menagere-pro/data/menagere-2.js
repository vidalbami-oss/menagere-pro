/* 01 · Ménagère — suivi, avis, échecs, commandes, réclamations, compte */
MP.add('menagere', {
  /* Avis */
  'rating': {
    node: '5:7090', title: 'Ton avis compte', nav: 'orders',
    html: `
      <a class="back" data-go="delivered"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour</a>
      <h1 class="h1">Ton avis compte</h1>
      <p class="small t-green">Note : 5 / 5 étoiles</p>
      <div class="row" role="group" aria-label="Note sur 5">
        <button type="button" style="width:52px;min-height:52px;padding:0;border:0;background:transparent;display:flex;align-items:flex-start" data-toast="Note : 1 / 5"><img src="assets/icons/menagere/star.svg" style="width:32px;height:32px" alt="1 étoile"></button>
        <button type="button" style="width:52px;min-height:52px;padding:0;border:0;background:transparent;display:flex;align-items:flex-start" data-toast="Note : 2 / 5"><img src="assets/icons/menagere/star.svg" style="width:32px;height:32px" alt="2 étoiles"></button>
        <button type="button" style="width:52px;min-height:52px;padding:0;border:0;background:transparent;display:flex;align-items:flex-start" data-toast="Note : 3 / 5"><img src="assets/icons/menagere/star.svg" style="width:32px;height:32px" alt="3 étoiles"></button>
        <button type="button" style="width:52px;min-height:52px;padding:0;border:0;background:transparent;display:flex;align-items:flex-start" data-toast="Note : 4 / 5"><img src="assets/icons/menagere/star.svg" style="width:32px;height:32px" alt="4 étoiles"></button>
        <button type="button" style="width:52px;min-height:52px;padding:0;border:0;background:transparent;display:flex;align-items:flex-start" data-toast="Note : 5 / 5"><img src="assets/icons/menagere/star.svg" style="width:32px;height:32px" alt="5 étoiles"></button>
      </div>
      <a class="card tight" data-go="rating"><p class="card-title">Choisis ta note</p><p class="card-text">1 • 2 • 3 • 4 • 5</p></a>
      <div class="field"><label for="m-review">Ton commentaire</label><textarea id="m-review" class="input" rows="2" style="min-height:0;height:auto;resize:none">Produits frais, livraison à l’heure.</textarea></div>
      <p class="p">Ton avis nous aide à améliorer tes prochaines livraisons.</p>`,
    actions: `<a class="btn" data-go="reviewdone">Envoyer mon avis</a>`,
  },

  'reviewdone': {
    node: '5:7135', title: 'Merci pour ton avis', nav: 'orders',
    html: `
      <a class="back" data-go="delivered"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour</a>
      <h1 class="h1">Merci pour ton avis</h1>
      <p class="small t-green">Note : 5 / 5 étoiles</p>
      <h2 class="h2">Avis envoyé</h2>
      <p class="p">Ton commentaire a bien été enregistré dans cette démonstration. À bientôt pour ton prochain panier.</p>`,
    actions: `<a class="btn" data-go="home">Retour à l’accueil</a>`,
  },

  /* Livraison ratée & reprogrammation */
  'failed': {
    node: '5:7174', title: 'Livraison ratée', nav: 'orders',
    html: `
      <a class="back" data-go="tracking"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour</a>
      <h1 class="h1">Livraison ratée</h1>
      <span class="badge" style="background:#c0392b">Livraison ratée</span>
      <p class="p">Le livreur n’a pas pu te joindre à 9 h 10. Motif : destinataire absente. Tes produits sont conservés à la boutique.</p>
      <a class="card tight" data-go="editaddress"><p class="card-title">Vérifier mon repère</p><p class="card-text">Portail bleu après la pharmacie</p></a>`,
    actions: `<a class="btn" data-go="reschedule">Choisir un créneau</a>`,
  },

  'reschedule': {
    node: '5:7217', title: 'Un nouveau passage', nav: 'orders',
    html: `
      <a class="back" data-go="failed"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour</a>
      <h1 class="h1">Un nouveau passage</h1>
      <a class="card tight" data-go="rescheduled"><p class="card-title">Aujourd’hui • 17 h – 19 h</p><p class="card-text">Sélectionné • Sans nouveau paiement</p></a>
      <a class="card tight" data-go="rescheduled"><p class="card-title">Demain • 8 h – 10 h</p><p class="card-text">Disponible</p></a>
      <p class="p">Confirme ton numéro : +225 07 12 34 56 78.</p>`,
    actions: `<a class="btn" data-go="rescheduled">Confirmer le passage</a>`,
  },

  'rescheduled': {
    node: '5:7261', title: 'C’est reprogrammé', nav: 'orders',
    html: `
      <a class="back" data-go="tracking"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour</a>
      <h1 class="h1">C’est reprogrammé</h1>
      <p class="small t-green">Demain • Vendredi 27 nov. • 8 h–10 h</p>
      <span class="badge orange">À confirmer</span>
      <h2 class="h2">Demain • Vendredi 27 nov. • 8 h–10 h</h2>
      <p class="p">Le nouveau passage est enregistré. Garde ton téléphone près de toi. Aucun nouveau paiement demandé.</p>`,
    actions: `<a class="btn" data-go="tracking">Retour au suivi</a>`,
  },

  /* Commandes, reçu, réclamation */
  'reorder': {
    node: '5:7302', title: 'On refait ton panier ?', nav: 'home',
    html: `
      <a class="back" data-go="home"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour</a>
      <h1 class="h1">On refait ton panier ?</h1>
      <img class="photo" style="height:140px" src="assets/img/visuels/PHO-02.jpg" alt="Panier de légumes du marché">
      <p class="p">Ton dernier panier : 2 kg de tomates et un sac de riz de 5 kg. Disponibilités et prix vérifiés avant confirmation.</p>
      <h2 class="h2">Total • 7 500 F</h2>
      <p class="p">Produits 7 000 F + livraison 500 F.</p>`,
    actions: `<a class="btn" data-go="slot">Choisir le créneau</a>`,
  },

  'orders': {
    node: '5:7505', title: 'Tes commandes', nav: 'orders',
    html: `
      <a class="back" data-go="home"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour</a>
      <h1 class="h1">Tes commandes</h1>
      <h2 class="h2">En cours</h2>
      <a class="card tight" data-go="tracking"><p class="card-title">Commande n°1042 • 7 500 F</p><p class="card-text">En route • Demain 8 h–10 h</p></a>
      <h2 class="h2">Passées</h2>
      <a class="card tight" data-go="receipt"><p class="card-title">Commande n°1031 • 7 500 F</p><p class="card-text">Livrée • 20 novembre 2026</p></a>
      <a class="card tight" data-go="claim"><p class="card-title">Réclamation n°R1042</p><p class="card-text">À confirmer • Manquant</p></a>
      <a class="card tight" data-go="states-orders"><p class="card-title">États de la liste</p></a>`,
    actions: `<a class="btn" data-go="tracking">Suivre ma commande</a>`,
  },

  'receipt': {
    node: '5:7555', title: 'Ton reçu', nav: 'orders',
    html: `
      <a class="back" data-go="orders"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour</a>
      <h1 class="h1">Ton reçu</h1>
      <span class="badge deep">Livrée</span>
      <p class="small t-green">Orange Money</p>
      <p class="p">Commande n°1042 • 27 novembre 2026 • 9 h 10</p>
      <p class="p">Marché de Cocody : tomates 2 kg × 1 000 F = 2 000 F.</p>
      <p class="p">Boutique du quartier : riz 5 kg × 1 sac = 5 000 F.</p>
      <h2 class="h2">Total payé • 7 500 F</h2>
      <p class="p">Sous-total 7 000 F • Livraison 500 F. Orange Money • Réf. MM-1042.</p>
      <a class="card tight" data-go="problem"><p class="card-title">Signaler un problème</p></a>
      <a class="card tight" data-go="reorder"><p class="card-title">Refaire ce panier</p></a>`,
    actions: `<a class="btn" data-go="orders">Retour aux commandes</a>`,
  },

  'problem': {
    node: '5:7603', title: 'Un souci avec ton panier ?', nav: 'orders',
    html: `
      <a class="back" data-go="receipt"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour</a>
      <h1 class="h1">Un souci avec ton panier ?</h1>
      <p class="small t-green">Motif : produit manquant • 1 kg de tomates.</p>
      <p class="p">Commande n°1042 • Choisis le motif et ajoute une photo si utile.</p>
      <div class="stack-16 w100" data-choice>
        <button type="button" class="card tight option"><p class="card-title">Produit abîmé</p></button>
        <button type="button" class="card tight option on"><p class="card-title">Produit manquant • sélectionné</p></button>
        <button type="button" class="card tight option"><p class="card-title">Quantité incorrecte</p></button>
        <button type="button" class="card tight option"><p class="card-title">Autre problème</p></button>
      </div>
      <div class="field"><label for="m-problem">Détails</label><input id="m-problem" class="input" value="Il manque 1 kg de tomates."></div>
      <button type="button" class="card tight" data-toast="Photo du panier jointe"><p class="card-title">Ajouter une photo</p><p class="card-text">Photo du panier jointe • Démo</p></button>`,
    actions: `<a class="btn" data-go="claim">Envoyer ma demande</a>`,
  },

  'claim': {
    node: '5:7656', title: 'Ta réclamation', nav: 'orders',
    html: `
      <a class="back" data-go="orders"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour</a>
      <h1 class="h1">Ta réclamation</h1>
      <span class="badge orange">À confirmer</span>
      <h2 class="h2">Demande n°R1042 envoyée</h2>
      <p class="p">Motif : produit manquant • 1 kg de tomates.</p>
      <p class="p">Reçue → En cours d’examen → Réponse. Notre équipe te répondra sur ton numéro enregistré.</p>
      <a class="card tight" data-go="help"><p class="card-title">Besoin d’aide ?</p></a>`,
    actions: `<a class="btn" data-go="orders">Voir mes commandes</a>`,
  },

  /* Compte */
  'account': {
    node: '5:7700', title: 'Ton compte', nav: 'account',
    html: `
      <a class="back" data-go="home"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour</a>
      <h1 class="h1">Ton compte</h1>
      <p class="small t-green">Sélectionne une option ci-dessous.</p>
      <div class="field"><label for="m-firstname">Prénom</label><input id="m-firstname" class="input" value="Awa"></div>
      <div class="field"><label for="m-acc-phone">Téléphone</label><input id="m-acc-phone" class="input" type="tel" inputmode="tel" autocomplete="tel" value="+225 07 12 34 56 78"></div>
      <a class="card tight" data-go="addresses"><p class="card-title">Tes adresses</p><p class="card-text">Maison • Cocody</p></a>
      <a class="card tight" data-go="money"><p class="card-title">Mobile Money enregistrés</p></a>
      <a class="card tight" data-go="favorites"><p class="card-title">Tes favoris</p></a>
      <a class="card tight" data-go="help"><p class="card-title">Aide • WhatsApp</p></a>
      <a class="card tight" data-go="logout"><p class="card-title">Déconnexion</p></a>`,
    actions: `<button type="button" class="btn" data-go="account">Enregistrer mon profil</button>`,
  },

  'favorites': {
    node: '5:7758', title: 'Tes favoris', nav: 'favorites',
    html: `
      <a class="back" data-go="home"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour</a>
      <h1 class="h1">Tes favoris</h1>
      <a class="card tight" data-go="product"><p class="card-title">Tomates fraîches • 1 kg</p><p class="card-text">Marché de Cocody • 1 000 F</p></a>
      <a class="card tight" data-go="product-rice"><img class="line-thumb" src="assets/img/visuels/riz-cuisine-40.png" alt="Sac de riz" loading="lazy"><p class="card-title">Riz local • 5 kg</p><p class="card-text">Boutique du quartier • 5 000 F</p></a>
      <a class="card tight" data-go="states-favorites"><p class="card-title">États de la liste</p></a>`,
    actions: `<a class="btn" data-go="shops">Voir les boutiques</a>`,
  },

  /* Adresses */
  'addresses': {
    node: '5:7803', title: 'Tes adresses', nav: 'account',
    html: `
      <a class="back" data-go="account"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour</a>
      <h1 class="h1">Tes adresses</h1>
      <a class="card tight" data-go="editaddress"><p class="card-title">Maison • Adresse principale</p><p class="card-text">Cocody • Portail bleu après la pharmacie</p></a>
      <a class="card tight" data-go="addaddress"><p class="card-title">Ajouter une adresse</p></a>
      <a class="card tight" data-go="states-addresses"><p class="card-title">États de la liste</p></a>`,
    actions: `<a class="btn" data-go="addaddress">Ajouter une adresse</a>`,
  },

  'addaddress': {
    node: '5:7847', title: 'Nouvelle adresse', nav: 'account',
    html: `
      <a class="back" data-go="addresses"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour</a>
      <h1 class="h1">Nouvelle adresse</h1>
      <div class="field"><label for="m-addr-name">Nom de l’adresse</label><input id="m-addr-name" class="input" value="Chez maman"></div>
      <div class="field"><label for="m-addr-district">Quartier</label><input id="m-addr-district" class="input" value="Angré"></div>
      <div class="field"><label for="m-addr-landmark">Repère</label><input id="m-addr-landmark" class="input" value="Portail bleu après la pharmacie"></div>
      <div class="field"><label for="m-addr-phone">Téléphone de contact</label><input id="m-addr-phone" class="input" type="tel" value="+225 07 12 34 56 78"></div>
      <a class="card tight pale" style="border-color:var(--bordure);min-height:140px" data-go="editaddress">
        <img src="assets/img/carte-itineraire-vers-le-repere-8f787559.svg" style="width:292px;height:112px;max-width:100%" alt="Carte du quartier avec le repère">
        <p class="card-title">Pharmacie • Rue des Jardins</p><p class="card-text">Portail bleu après la pharmacie</p>
      </a>`,
    actions: `<a class="btn" data-go="addresses">Enregistrer l’adresse</a>`,
  },

  'editaddress': {
    node: '5:7903', title: 'Modifier ton adresse', nav: 'account',
    html: `
      <a class="back" data-go="addresses"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour</a>
      <h1 class="h1">Modifier ton adresse</h1>
      <p class="small t-green">Sélectionne une option ci-dessous.</p>
      <div class="field"><label for="m-edit-name">Nom</label><input id="m-edit-name" class="input" value="Maison"></div>
      <div class="field"><label for="m-edit-district">Quartier</label><input id="m-edit-district" class="input" value="Cocody • Rue des Jardins"></div>
      <div class="field"><label for="m-edit-landmark">Repère</label><input id="m-edit-landmark" class="input" value="Portail bleu après la pharmacie"></div>
      <a class="card tight pale" style="border-color:var(--bordure);min-height:140px" data-go="editaddress">
        <img src="assets/img/carte-itineraire-vers-le-repere-5483f7d9.svg" style="width:292px;height:112px;max-width:100%" alt="Itinéraire vers le repère">
        <p class="card-title">Pharmacie • Rue des Jardins</p><p class="card-text">Portail bleu après la pharmacie</p>
      </a>
      <a class="card tight" data-go="district"><p class="card-title">Choisir un autre quartier</p></a>`,
    actions: `<a class="btn" data-go="addresses">Enregistrer</a>`,
  },

  /* Paiement, aide, déconnexion */
  'money': {
    node: '5:7957', title: 'Tes moyens de paiement', nav: 'account',
    html: `
      <a class="back" data-go="account"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour</a>
      <h1 class="h1">Tes moyens de paiement</h1>
      <p class="small t-green">Sélectionne une option ci-dessous.</p>
      <div class="stack-16 w100" data-choice>
        <button type="button" class="card tight option"><p class="card-title">Orange Money • Principal</p><p class="card-text">+225 07 12 34 56 78</p></button>
        <button type="button" class="card tight option"><p class="card-title">Ajouter MTN MoMo</p></button>
        <button type="button" class="card tight option"><p class="card-title">Ajouter Wave</p></button>
      </div>
      <div class="field"><label for="m-money-phone">Numéro à enregistrer</label><input id="m-money-phone" class="input" type="tel" value="+225 07 12 34 56 78"></div>
      <p class="p">Aucun code secret conservé. Ce prototype ne stocke pas de données réelles.</p>`,
    actions: `<a class="btn" data-go="account">Enregistrer le numéro</a>`,
  },

  'help': {
    node: '5:8006', title: 'On est là pour toi', nav: 'account',
    html: `
      <a class="back" data-go="account"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour</a>
      <h1 class="h1">On est là pour toi</h1>
      <h2 class="h2">Aide • WhatsApp</h2>
      <p class="p">Écris-nous au +225 01 02 03 04 05. Indique ton numéro de commande et, pour un paiement, la référence de la transaction.</p>
      <a class="btn secondary" href="https://wa.me/2250102030405" target="_blank" rel="noopener">Écrire sur WhatsApp</a>
      <a class="card tight" data-go="orders"><p class="card-title">Livraison et paiement</p><p class="card-text">Retrouve le suivi de ta commande.</p></a>
      <p class="p">Démo : aucun message WhatsApp réel n’est envoyé.</p>`,
    actions: `<a class="btn" data-go="orders">Voir mes commandes</a>`,
  },

  'logout': {
    node: '5:8049', title: 'Tu veux te déconnecter ?', nav: 'account',
    html: `
      <a class="back" data-go="account"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour</a>
      <h1 class="h1">Tu veux te déconnecter ?</h1>
      <p class="p">Tes commandes restent accessibles avec ton numéro. Tu pourras te reconnecter avec un code SMS.</p>
      <a class="btn secondary" data-go="account">Rester connectée</a>`,
    actions: `<a class="btn" data-go="welcome">Me déconnecter</a>`,
  },

  /* Variantes : produit remplacé (7 300 F) */
  'tracking-replacement': {
    node: '5:33669', title: 'Ta commande arrive', nav: 'orders',
    html: `
      <a class="back" data-go="orders"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour</a>
      <h1 class="h1">Ta commande arrive</h1>
      <p class="small t-green">Demain • Vendredi 27 nov. • 8 h–10 h</p>
      <span class="badge green">En route</span>
      <h2 class="h2">Arrivée estimée • 9 h 10</h2>
      <p class="p">Commande n°1042 • Livraison à Cocody</p>
      <a class="card tight" data-go="delivered-replacement"><p class="card-title">Reçue → En préparation</p><p class="card-text">Prête → En route → Livrée</p></a>
      <a class="card tight" data-go="call"><p class="card-title">Moussa • Ton livreur</p><p class="card-text">Appeler • +225 05 02 03 04 05</p></a>
      <h2 class="h2">Ton code de remise</h2>
      <a class="card tight" data-go="delivered-replacement"><p class="card-title fs32" style="letter-spacing:6px">4 8 2 6</p></a>
      <p class="p">Donne ce code uniquement à la réception.</p>
      <a class="card tight" data-go="failed"><p class="card-title">Livraison ratée ?</p></a>`,
    actions: `<a class="btn" data-go="delivered-replacement">Voir la réception</a>`,
  },

  'delivered-replacement': {
    node: '5:33736', title: 'Bien reçu, Awa ?', nav: 'orders',
    html: `
      <a class="back" data-go="orders"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour</a>
      <h1 class="h1">Bien reçu, Awa ?</h1>
      <span class="badge deep">Livrée</span>
      <h2 class="h2">Commande n°1042 • 7 300 F</h2>
      <p class="p">Livrée à 9 h 10 • Moussa • Cocody</p>
      <a class="card tight" data-go="receipt-replacement"><p class="card-title">Ton reçu détaillé</p></a>
      <a class="card tight" data-go="rating"><p class="card-title">Noter la livraison</p><p class="card-text">5 étoiles et un petit mot</p></a>
      <a class="card tight" data-go="problem"><p class="card-title">Un problème avec les produits ?</p></a>`,
    actions: `<a class="btn" data-go="rating">Donner mon avis</a>`,
  },

  'receipt-replacement': {
    node: '5:33795', title: 'Ton reçu', nav: 'orders',
    html: `
      <a class="back" data-go="orders"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour</a>
      <h1 class="h1">Ton reçu</h1>
      <span class="badge deep">Livrée</span>
      <p class="p">Commande n°1042 • 27 novembre 2026 • 9 h 10</p>
      <p class="p">Marché de Cocody : tomates de remplacement 2 kg × 900 F = 1 800 F.</p>
      <p class="p">Boutique du quartier : riz 5 kg × 1 sac = 5 000 F.</p>
      <h2 class="h2">Total payé • 7 300 F</h2>
      <p class="p">Sous-total 6 800 F • Livraison 500 F. Orange Money • Réf. MM-1042.</p>
      <a class="card tight" data-go="problem"><p class="card-title">Signaler un problème</p></a>
      <a class="card tight" data-go="reorder"><p class="card-title">Refaire ce panier</p></a>`,
    actions: `<a class="btn" data-go="orders">Retour aux commandes</a>`,
  },

  /* Variantes : produit retiré (5 500 F) */
  'tracking-removed': {
    node: '5:33854', title: 'Ta commande arrive', nav: 'orders',
    html: `
      <a class="back" data-go="orders"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour</a>
      <h1 class="h1">Ta commande arrive</h1>
      <p class="small t-green">Demain • Vendredi 27 nov. • 8 h–10 h</p>
      <span class="badge green">En route</span>
      <h2 class="h2">Arrivée estimée • 9 h 10</h2>
      <p class="p">Commande n°1042 • Livraison à Cocody</p>
      <a class="card tight" data-go="delivered-removed"><p class="card-title">Reçue → En préparation</p><p class="card-text">Prête → En route → Livrée</p></a>
      <a class="card tight" data-go="call"><p class="card-title">Moussa • Ton livreur</p><p class="card-text">Appeler • +225 05 02 03 04 05</p></a>
      <h2 class="h2">Ton code de remise</h2>
      <a class="card tight" data-go="delivered-removed"><p class="card-title fs32" style="letter-spacing:6px">4 8 2 6</p></a>
      <p class="p">Donne ce code uniquement à la réception.</p>
      <a class="card tight" data-go="failed"><p class="card-title">Livraison ratée ?</p></a>`,
    actions: `<a class="btn" data-go="delivered-removed">Voir la réception</a>`,
  },

  'delivered-removed': {
    node: '5:33921', title: 'Bien reçu, Awa ?', nav: 'orders',
    html: `
      <a class="back" data-go="orders"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour</a>
      <h1 class="h1">Bien reçu, Awa ?</h1>
      <span class="badge deep">Livrée</span>
      <h2 class="h2">Commande n°1042 • 5 500 F</h2>
      <p class="p">Livrée à 9 h 10 • Moussa • Cocody</p>
      <a class="card tight" data-go="receipt-removed"><p class="card-title">Ton reçu détaillé</p></a>
      <a class="card tight" data-go="rating"><p class="card-title">Noter la livraison</p><p class="card-text">5 étoiles et un petit mot</p></a>
      <a class="card tight" data-go="problem"><p class="card-title">Un problème avec les produits ?</p></a>`,
    actions: `<a class="btn" data-go="rating">Donner mon avis</a>`,
  },

  'receipt-removed': {
    node: '5:33980', title: 'Ton reçu', nav: 'orders',
    html: `
      <a class="back" data-go="orders"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour</a>
      <h1 class="h1">Ton reçu</h1>
      <span class="badge deep">Livrée</span>
      <p class="p">Commande n°1042 • 27 novembre 2026 • 9 h 10</p>
      <p class="p">Tomates retirées • 2 000 F remboursés sur Orange Money.</p>
      <p class="p">Boutique du quartier : riz 5 kg × 1 sac = 5 000 F.</p>
      <h2 class="h2">Total payé • 5 500 F</h2>
      <p class="p">Sous-total 5 000 F • Livraison 500 F. Orange Money • Réf. MM-1042.</p>
      <a class="card tight" data-go="problem"><p class="card-title">Signaler un problème</p></a>
      <a class="card tight" data-go="reorder"><p class="card-title">Refaire ce panier</p></a>`,
    actions: `<a class="btn" data-go="orders">Retour aux commandes</a>`,
  },

  /* Fiche produit */
  'product-rice': {
    node: '5:77058', title: 'Riz local', nav: 'home',
    html: `
      <a class="back" data-go="catalog"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour</a>
      <h1 class="h1">Riz local</h1>
      <img class="photo" style="height:210px" src="assets/img/visuels/PHO-05.jpg" alt="Sac de riz local de 5 kg">
      <h2 class="h2">5 000 F / sac</h2>
      <p class="p">Boutique du quartier • Riz local. Un sac contient 5 kg, soit environ 25 portions de 200 g avant cuisson.</p>
      <a class="card" data-go="cart"><p class="card-title">Quantité</p><p class="card-text">1 sac • 5 kg</p></a>
      <a class="card" data-go="favorites"><p class="card-title">Enregistrer en favoris</p></a>`,
    actions: `<a class="btn" data-go="cart">Ajouter • 5 000 F</a>`,
  },
});
