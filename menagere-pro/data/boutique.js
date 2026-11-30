/* 02 · Boutique — inscription, paniers, approvisionnement, produits, argent, compte */
MP.add('boutique', {
  'dashboard': {
    node: '5:11343', title: 'Bonjour Fatou', nav: 'dashboard',
    html: `
      <h1 class="h1">Bonjour Fatou</h1>
      <p class="p">Boutique du quartier • Compte validé</p>
      <a class="card tight pale" data-go="baskets"><p class="card-title">3 paniers à préparer</p><p class="card-text">Prochain retrait • Aujourd’hui à 8 h</p></a>
      <h2 class="h2">Ventes du jour • 45 000 F</h2>
      <a class="card tight" data-go="sales"><p class="card-title">6 paniers • 92 % acceptés</p><p class="card-text">Temps moyen de préparation : 12 min</p></a>
      <h2 class="h2">Ventes sur 7 jours</h2>
      <div class="row" style="align-items:flex-end;gap:8px" role="img" aria-label="Ventes sur 7 jours">
        <div class="bar-col"><i style="height:42px"></i>V</div>
        <div class="bar-col"><i style="height:68px"></i>S</div>
        <div class="bar-col"><i style="height:53px"></i>D</div>
        <div class="bar-col"><i style="height:82px"></i>L</div>
        <div class="bar-col"><i style="height:64px"></i>M</div>
        <div class="bar-col"><i style="height:104px"></i>M</div>
        <div class="bar-col"><i style="height:91px"></i>J</div>
      </div>
      <p class="small">20–26 nov. • Total 315 000 F</p>
      <a class="card tight" data-go="supplytracking"><p class="card-title">Prochain approvisionnement</p><p class="card-text">Vendredi • 26 000 F • En route</p></a>
      <h2 class="h2">Vos produits en mouvement</h2>
      <a class="card tight" data-go="products"><p class="card-title">Meilleure vente • Riz local</p><p class="card-text">4 sacs vendus aujourd’hui</p></a>
      <a class="card tight" data-go="wholesalers"><p class="card-title">Tomates • En rupture</p><p class="card-text">Commander du stock</p></a>
      <a class="card tight" data-go="magic"><p class="card-title">Liste magique de réassort</p><p class="card-text">Votre liste en vrac, la commande aux grossistes</p></a>
      <a class="card tight" data-go="money"><p class="card-title">Votre argent</p><p class="card-text">Solde : 85 500 F • Versement vendredi</p></a>`,
    actions: `<a class="btn" data-go="baskets">Préparer les paniers</a>`,
  },

  /* Inscription & validation */
  'phone': {
    node: '5:11194', title: 'Votre boutique, connectée', nav: false,
    html: `
      <h1 class="h1">Votre boutique, connectée</h1>
      <p class="p">Inscrivez votre boutique pour recevoir des paniers et commander vos stocks après validation.</p>
      <img class="photo" src="assets/img/visuels/DEVANTURE.jpg" alt="Devanture de boutique de quartier" style="height:160px;border-radius:12px" loading="lazy">
      <div class="field"><label for="b-phone">Numéro de téléphone</label><input id="b-phone" class="input" type="tel" value="+225 07 45 67 89 01"></div>
      <p class="p">Prototype de démonstration, sans opération réelle.</p>`,
    actions: `<a class="btn" data-go="sms">Recevoir le code</a>`,
  },

  'sms': {
    node: '5:11213', title: 'Vérifiez votre numéro', nav: false,
    html: `
      <a class="back" style="gap:8px;font-size:16px;font-weight:700" data-go="phone"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour</a>
      <h1 class="h1">Vérifiez votre numéro</h1>
      <p class="p">Code envoyé au +225 07 45 67 89 01.</p>
      <div class="otp" style="gap:8px" aria-label="Code SMS">
        <input style="flex:0 0 46px;height:56px;border-radius:10px;font-weight:700" inputmode="numeric" maxlength="1" value="1">
        <input style="flex:0 0 46px;height:56px;border-radius:10px;font-weight:700" inputmode="numeric" maxlength="1" value="2">
        <input style="flex:0 0 46px;height:56px;border-radius:10px;font-weight:700" inputmode="numeric" maxlength="1" value="3">
        <input style="flex:0 0 46px;height:56px;border-radius:10px;font-weight:700" inputmode="numeric" maxlength="1" value="4">
        <input style="flex:0 0 46px;height:56px;border-radius:10px;font-weight:700" inputmode="numeric" maxlength="1" value="5">
        <input style="flex:0 0 46px;height:56px;border-radius:10px;font-weight:700" inputmode="numeric" maxlength="1" value="6">
      </div>
      <button class="card tight" data-toast="Nouveau code envoyé par SMS"><p class="card-title">Renvoyer dans 30 s</p><p class="card-text">Modifier le numéro</p></button>`,
    actions: `<a class="btn" data-go="info">Vérifier</a>`,
  },

  'info': {
    node: '5:11232', title: 'Votre boutique', nav: false,
    html: `
      <a class="back" style="gap:8px;font-size:16px;font-weight:700" data-go="sms"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour</a>
      <h1 class="h1">Votre boutique</h1>
      <p class="small t-green">Sélectionnez une option ci-dessous.</p>
      <div class="field"><label for="b-shop-name">Nom de la boutique</label><input id="b-shop-name" class="input" value="Boutique du quartier"></div>
      <div class="field"><label for="b-shop-owner">Gérante ou gérant</label><input id="b-shop-owner" class="input" value="Fatou Koné"></div>
      <div class="field"><label for="b-shop-district">Quartier</label><input id="b-shop-district" class="input" value="Cocody"></div>
      <div class="field"><label for="b-shop-landmark">Repère</label><input id="b-shop-landmark" class="input" value="Face à la pharmacie des Jardins"></div>
      <div class="field"><label for="b-shop-hours">Horaires</label><input id="b-shop-hours" class="input" value="Lundi–samedi • 7 h–20 h"></div>
      <button class="card tight" data-go="info"><p class="card-title">Photo de devanture</p><p class="card-text">Aperçu de la boutique • Démo</p></button>`,
    actions: `<a class="btn" data-go="identity">Continuer</a>`,
  },

  'identity': {
    node: '5:11268', title: 'Vérification d’identité', nav: false,
    html: `
      <a class="back" style="gap:8px;font-size:16px;font-weight:700" data-go="info"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour</a>
      <h1 class="h1">Vérification d’identité</h1>
      <p class="small t-green">Sélectionnez une option ci-dessous.</p>
      <p class="p">Votre pièce sert à vérifier le compte professionnel. Aucun document réel n’est envoyé dans ce prototype.</p>
      <div class="field"><label for="b-id-type">Type de pièce</label><select id="b-id-type" class="input"><option selected>Carte nationale d’identité</option><option>Passeport</option><option>Carte consulaire</option></select></div>
      <button class="card tight" data-go="identity"><p class="card-title">Recto • Photo jointe</p><p class="card-text">Document de démonstration</p></button>
      <button class="card tight" data-go="identity"><p class="card-title">Verso • Photo jointe</p><p class="card-text">Document de démonstration</p></button>`,
    actions: `<a class="btn" data-go="validation">Envoyer pour validation</a>`,
  },

  'validation': {
    node: '5:11292', title: 'Validation en cours', nav: false,
    html: `
      <a class="back" style="gap:8px;font-size:16px;font-weight:700" data-go="identity"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour</a>
      <h1 class="h1">Validation en cours</h1>
      <span class="badge orange">À confirmer</span>
      <p class="p">Votre dossier est en cours de vérification. L’approvisionnement auprès des grossistes reste bloqué jusqu’à validation.</p>
      <a class="card tight" data-go="blocked"><p class="card-title">Consulter l’accès approvisionnement</p></a>`,
    actions: `<a class="btn" data-go="validated">Voir le résultat démo</a>`,
  },

  'validated': {
    node: '5:11310', title: 'Votre compte est validé', nav: false,
    html: `
      <a class="back" style="gap:8px;font-size:16px;font-weight:700" data-go="validation"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour</a>
      <h1 class="h1">Votre compte est validé</h1>
      <h2 class="h2">Bienvenue, Fatou</h2>
      <p class="p">Vous pouvez maintenant préparer des paniers et accéder aux grossistes pour votre boutique.</p>`,
    actions: `<a class="btn" data-go="dashboard">Ouvrir mon tableau</a>`,
  },

  'blocked': {
    node: '5:11325', title: 'Accès non autorisé', nav: false,
    html: `
      <a class="back" style="gap:8px;font-size:16px;font-weight:700" data-go="validation"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour</a>
      <h1 class="h1">Accès non autorisé</h1>
      <span class="badge orange">À confirmer</span>
      <p class="p">Votre compte n’est pas encore validé. Vous ne pouvez pas consulter ni commander chez les grossistes pour le moment.</p>
      <a class="card tight" data-go="help-validation"><p class="card-title">Besoin d’aide ?</p></a>`,
    actions: `<a class="btn" data-go="validation">Suivre la validation</a>`,
  },

  /* Paniers clients */
  'baskets': {
    node: '5:11425', title: 'Vos paniers', nav: 'baskets',
    html: `
      <a class="back" style="gap:8px;font-size:16px;font-weight:700" data-go="dashboard"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour</a>
      <h1 class="h1">Vos paniers</h1>
      <h2 class="h2">À traiter • 3</h2>
      <a class="card tight" data-go="basketdetail"><p class="card-title">Nouveau • n°1042 • 7 500 F</p><p class="card-text">Retrait à 8 h • Réponse sous 02:00</p></a>
      <a class="card tight" data-go="prepare"><p class="card-title">n°1043 • 6 000 F</p><p class="card-text">En préparation • Retrait à 8 h 30</p></a>
      <a class="card tight" data-go="ready"><p class="card-title">n°1044 • 8 000 F</p><p class="card-text">Prête • Retrait à 9 h</p></a>
      <a class="card tight" data-go="states-baskets"><p class="card-title">États de la liste</p></a>`,
    actions: `<a class="btn" data-go="basketdetail">Ouvrir le nouveau panier</a>`,
  },

  'basketdetail': {
    node: '5:11474', title: 'Nouveau panier n°1042', nav: 'baskets',
    html: `
      <a class="back" style="gap:8px;font-size:16px;font-weight:700" data-go="baskets"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour</a>
      <h1 class="h1">Nouveau panier n°1042</h1>
      <span class="badge dark">Reçue</span>
      <h2 class="h2">7 500 F • Retrait à 8 h</h2>
      <h2 class="h2">Répondez avant • 02:00</h2>
      <p class="p">Awa • Cocody • 2 kg de tomates et 1 sac de riz de 5 kg. Produits 7 000 F, livraison 500 F.</p>
      <p class="p">La boutique prépare ses lignes avant le retrait du livreur.</p>`,
    actions: `<a class="btn" data-go="prepare">Accepter le panier</a>`,
  },

  'prepare': {
    node: '5:11517', title: 'Préparer le panier', nav: 'baskets',
    html: `
      <a class="back" style="gap:8px;font-size:16px;font-weight:700" data-go="baskets"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour</a>
      <h1 class="h1">Préparer le panier</h1>
      <p class="small t-green">Sélectionnez une option ci-dessous.</p>
      <span class="badge orange">En préparation</span>
      <button class="card tight" data-go="prepare"><img class="line-thumb" src="assets/img/visuels/riz-sac-56.png" alt="Sac de riz" loading="lazy"><p class="card-title">Riz local • 1 sac de 5 kg</p><p class="card-text">Coché • Prêt à emballer • 5 000 F</p></button>
      <a class="card tight" data-go="ready"><p class="card-title">Tomates • 2 kg</p><p class="card-text">À cocher • 2 000 F</p></a>
      <a class="card tight" data-go="missing"><p class="card-title">Produit manquant ?</p><p class="card-text">Proposer une alternative ou retirer</p></a>
      <a class="card tight" data-go="states-prepare"><p class="card-title">États de la liste</p></a>`,
    actions: `<a class="btn" data-go="ready">Marquer comme prêt</a>`,
  },

  'missing': {
    node: '5:11567', title: 'Un produit manque', nav: 'baskets',
    html: `
      <a class="back" style="gap:8px;font-size:16px;font-weight:700" data-go="prepare"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour</a>
      <h1 class="h1">Un produit manque</h1>
      <p class="p">Panier n°1042 • Tomates 2 kg • 2 000 F. Prévenez la cliente avant toute modification.</p>
      <a class="card tight" data-go="replacement"><p class="card-title">Proposer un remplacement</p><p class="card-text">Tomates locales • 2 kg • 1 800 F</p></a>
      <button class="btn secondary" data-toast="Produit retiré du panier">Retirer le produit</button>`,
    actions: `<a class="btn" data-go="replacement">Proposer une alternative</a>`,
  },

  'replacement': {
    node: '5:11611', title: 'Votre proposition', nav: 'baskets',
    html: `
      <a class="back" style="gap:8px;font-size:16px;font-weight:700" data-go="missing"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour</a>
      <h1 class="h1">Votre proposition</h1>
      <div class="field"><label for="b-repl-product">Produit proposé</label><input id="b-repl-product" class="input" value="Tomates locales • 2 kg"></div>
      <div class="field"><label for="b-repl-price">Nouveau prix</label><input id="b-repl-price" class="input" inputmode="numeric" value="1 800 F"></div>
      <p class="p">Nouveau total cliente : 7 300 F au lieu de 7 500 F. Les 200 F de différence seront remboursés sur son Mobile Money.</p>`,
    actions: `<a class="btn" data-go="awaitreply">Envoyer la proposition</a>`,
  },

  'awaitreply': {
    node: '5:11657', title: 'Réponse cliente attendue', nav: 'baskets',
    html: `
      <a class="back" style="gap:8px;font-size:16px;font-weight:700" data-go="prepare"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour</a>
      <h1 class="h1">Réponse cliente attendue</h1>
      <span class="badge orange">À confirmer</span>
      <p class="p">La cliente a été prévenue. Ne remplacez pas le produit avant son accord. Les autres produits peuvent être préparés.</p>
      <a class="card tight" data-go="ready"><p class="card-title">Simuler le retrait accepté</p><p class="card-text">Tomates retirées • Total 5 500 F</p></a>`,
    actions: `<a class="btn" data-go="ready">Simuler l’accord cliente</a>`,
  },

  'ready': {
    node: '5:11700', title: 'Panier prêt', nav: 'baskets',
    html: `
      <a class="back" style="gap:8px;font-size:16px;font-weight:700" data-go="baskets"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour</a>
      <h1 class="h1">Panier prêt</h1>
      <span class="badge green">Prête</span>
      <p class="p">Panier n°1042 • Emballez les produits et vérifiez le code du livreur au retrait.</p>
      <h2 class="h2">Code de collecte</h2>
      <a class="card tight" data-go="collected"><p class="b fs32" style="letter-spacing:5px;line-height:1.45">7 1 9 3</p></a>
      <p class="p">Moussa • Collecte à 8 h. Ne confondez pas ce code avec le code de remise de la cliente.</p>`,
    actions: `<a class="btn" data-go="collected">Confirmer le retrait</a>`,
  },

  'collected': {
    node: '5:11744', title: 'Panier remis au livreur', nav: 'baskets',
    html: `
      <a class="back" style="gap:8px;font-size:16px;font-weight:700" data-go="baskets"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour</a>
      <h1 class="h1">Panier remis au livreur</h1>
      <span class="badge green">En route</span>
      <p class="p">Panier n°1042 • Remis à Moussa à 8 h 05 avec le code 7193. La cliente peut suivre la livraison.</p>`,
    actions: `<a class="btn" data-go="baskets">Retour aux paniers</a>`,
  },

  /* Approvisionnement grossistes */
  'wholesalers': {
    node: '5:14576', title: 'Vos grossistes', nav: 'wholesalers',
    html: `
      <a class="back" style="gap:8px;font-size:16px;font-weight:700" data-go="dashboard"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour</a>
      <h1 class="h1">Vos grossistes</h1>
      <p class="p">Accès professionnel • Compte validé</p>
      <div class="field"><label for="b-ws-search">Rechercher</label><input id="b-ws-search" class="input" type="search" placeholder="Produit ou grossiste"></div>
      <button class="card tight" data-go="wholesalecatalog"><p class="card-title">Dépôt du Vivrier</p><p class="card-text">Riz et céréales • Mar / Ven • Minimum 15 000 F</p></button>
      <button class="card tight" data-go="wholesalecatalog"><p class="card-title">Coopérative du Frais</p><p class="card-text">Légumes • Lun / Mer / Ven • Minimum 5 000 F</p></button>
      <a class="card tight pale" data-go="magic"><p class="card-title">Liste magique de réassort</p><p class="card-text">Écrivez, dictez ou photographiez votre liste : on compose la commande.</p></a>
      <button class="card tight" data-go="supplycart"><p class="card-title">Refaire le dernier approvisionnement</p><p class="card-text">26 000 F • 2 grossistes</p></button>
      <button class="card tight" data-go="states-wholesalers"><p class="card-title">États de la liste</p></button>`,
    actions: `<a class="btn" data-go="wholesalecatalog">Voir le catalogue</a>`,
  },

  'wholesalecatalog': {
    node: '5:14629', title: 'Dépôt du Vivrier', nav: 'wholesalers',
    html: `
      <a class="back" style="gap:8px;font-size:16px;font-weight:700" data-go="wholesalers"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour</a>
      <h1 class="h1">Dépôt du Vivrier</h1>
      <div class="field"><label for="b-cat-search">Rechercher</label><input id="b-cat-search" class="input" type="search" value="Riz local"></div>
      <p class="p">Livraisons mardi et vendredi • Minimum 15 000 F</p>
      <img class="photo" style="height:150px" src="assets/img/visuels/PHO-06.jpg" alt="Sac de riz local ouvert">
      <h2 class="h2">Riz local • Sac de 25 kg</h2>
      <p class="p">1–4 sacs : 6 000 F / sac. 5 sacs et plus : 5 500 F / sac. Disponible : 42 sacs.</p>
      <div class="card tight">
        <div class="row-between w100"><p class="card-title" style="width:auto">Quantité</p><div class="stepper"><button data-step="-1" aria-label="Retirer un sac">−</button><span class="val">3</span><button data-step="1" aria-label="Ajouter un sac">+</button></div></div>
        <a class="card-text" data-go="supplycart">3 × 6 000 F = 18 000 F</a>
      </div>
      <button class="card tight" data-go="supplycart"><p class="card-title">Commander aussi du frais</p><p class="card-text">Coopérative du Frais • 7 000 F</p></button>
      <button class="card tight" data-go="states-wholesalecatalog"><p class="card-title">États de la liste</p></button>`,
    actions: `<a class="btn" data-go="supplycart">Voir le panier pro</a>`,
  },

  'supplycart': {
    node: '5:14682', title: 'Votre panier pro', nav: 'wholesalers',
    html: `
      <a class="back" style="gap:8px;font-size:16px;font-weight:700" data-go="wholesalecatalog"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour</a>
      <h1 class="h1">Votre panier pro</h1>
      <h2 class="h2">Dépôt du Vivrier</h2>
      <button class="card tight" data-go="wholesalecatalog"><p class="card-title">Riz • 3 sacs de 25 kg</p><p class="card-text">18 000 F • Minimum 15 000 F atteint</p></button>
      <h2 class="h2">Coopérative du Frais</h2>
      <button class="card tight" data-go="wholesalecatalog"><p class="card-title">Tomates • 10 kg</p><p class="card-text">7 000 F • Minimum 5 000 F atteint</p></button>
      <p class="p">Sous-total : 25 000 F • Livraison : 1 000 F</p>
      <h2 class="h2">Total • 26 000 F</h2>
      <button class="card tight" data-go="states-supplycart"><p class="card-title">États de la liste</p></button>`,
    actions: `<a class="btn" data-go="supplypayment">Choisir le paiement</a>`,
  },

  'supplypayment': {
    node: '5:14731', title: 'Payer votre stock', nav: 'wholesalers',
    html: `
      <a class="back" style="gap:8px;font-size:16px;font-weight:700" data-go="supplycart"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour</a>
      <h1 class="h1">Payer votre stock</h1>
      <h2 class="h2">26 000 F • Vendredi 27 nov.</h2>
      <button class="card tight" data-go="supplytracking"><p class="card-title">Mobile Money • Orange Money</p><p class="card-text">MTN MoMo et Wave disponibles</p></button>
      <div class="field"><label for="b-pay-phone">Numéro Mobile Money</label><input id="b-pay-phone" class="input" type="tel" value="+225 07 45 67 89 01"></div>
      <button class="card tight" data-go="supplytracking"><p class="card-title">Payer à la livraison</p><p class="card-text">26 000 F à la réception</p></button>
      <p class="p">Prototype : aucun débit ni paiement réel.</p>`,
    actions: `<a class="btn" data-go="supplytracking">Confirmer la commande</a>`,
  },

  'supplytracking': {
    node: '5:14780', title: 'Votre stock arrive', nav: 'wholesalers',
    html: `
      <a class="back" style="gap:8px;font-size:16px;font-weight:700" data-go="dashboard"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour</a>
      <h1 class="h1">Votre stock arrive</h1>
      <span class="badge green">En route</span>
      <p class="p">Approvisionnement n°A208 • Vendredi 27 nov. • Arrivée 11 h–13 h. Montant : 26 000 F.</p>
      <button class="card tight" data-go="receive"><p class="card-title">Reçue → Confirmée</p><p class="card-text">Chargée → En route → Livrée</p></button>
      <button class="card tight" data-go="adjusted"><p class="card-title">Quantité ajustée par le grossiste</p><p class="card-text">Consulter et confirmer l’ajustement</p></button>
      <p class="p">Riz : Dépôt du Vivrier • Tomates : Coopérative du Frais. Vérifiez chaque ligne à réception.</p>`,
    actions: `<a class="btn" data-go="receive">Réceptionner le stock</a>`,
  },

  'adjusted': {
    node: '5:14827', title: 'Quantité ajustée', nav: 'wholesalers',
    html: `
      <a class="back" style="gap:8px;font-size:16px;font-weight:700" data-go="supplytracking-adjusted"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour</a>
      <h1 class="h1">Quantité ajustée</h1>
      <span class="badge orange">À confirmer</span>
      <p class="p">Coopérative du Frais : tomates disponibles 8 kg au lieu de 10 kg. Prix ajusté : 5 600 F au lieu de 7 000 F.</p>
      <h2 class="h2">Nouveau total • 24 600 F</h2>
      <p class="p">Riz 18 000 F + tomates 5 600 F + livraison 1 000 F. Si déjà payé : différence de 1 400 F remboursée par Mobile Money.</p>
      <a class="btn secondary" data-go="supplycart">Refuser et revenir au panier</a>`,
    actions: `<a class="btn" data-go="supplytracking-adjusted">Accepter l’ajustement</a>`,
  },

  'receive': {
    node: '5:14871', title: 'Vérifier la réception', nav: 'wholesalers',
    html: `
      <a class="back" style="gap:8px;font-size:16px;font-weight:700" data-go="supplytracking"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour</a>
      <h1 class="h1">Vérifier la réception</h1>
      <p class="small t-green">Sélectionnez une option ci-dessous.</p>
      <p class="p">Approvisionnement n°A208 • Contrôlez les quantités et l’état avant de confirmer.</p>
      <button class="card tight" data-go="receive"><p class="card-title">Riz • 3 sacs de 25 kg</p><p class="card-text">Reçu : 3 • Conforme</p></button>
      <button class="card tight" data-go="receive"><p class="card-title">Tomates • 10 kg</p><p class="card-text">Reçu : 10 kg • À vérifier</p></button>
      <button class="card tight" data-go="discrepancy"><p class="card-title">Signaler un écart</p><p class="card-text">Produit manquant ou abîmé</p></button>
      <a class="card tight" data-go="states-receive"><p class="card-title">États de la liste</p></a>`,
    actions: `<a class="btn" data-go="received">Confirmer la réception</a>`,
  },

  'discrepancy': {
    node: '5:14920', title: 'Signaler un écart', nav: 'wholesalers',
    html: `
      <a class="back" style="gap:8px;font-size:16px;font-weight:700" data-go="receive"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour</a>
      <h1 class="h1">Signaler un écart</h1>
      <p class="small t-green">Sélectionnez une option ci-dessous.</p>
      <div class="stack-16 w100" data-choice>
        <button class="card tight option on"><p class="card-title">Manquant • sélectionné</p></button>
        <button class="card tight option"><p class="card-title">Abîmé</p></button>
      </div>
      <div class="field"><label for="b-disc-product">Produit et quantité</label><input id="b-disc-product" class="input" value="Tomates • 2 kg manquants"></div>
      <div class="field"><label for="b-disc-comment">Commentaire</label><input id="b-disc-comment" class="input" value="8 kg reçus au lieu de 10 kg."></div>
      <button class="card tight" data-go="discrepancy"><p class="card-title">Photo de réception</p><p class="card-text">Photo jointe • Démonstration</p></button>`,
    actions: `<a class="btn" data-go="received">Envoyer le signalement</a>`,
  },

  'received': {
    node: '5:14972', title: 'Réception enregistrée', nav: 'wholesalers',
    html: `
      <a class="back" style="gap:8px;font-size:16px;font-weight:700" data-go="supplytracking"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour</a>
      <h1 class="h1">Réception enregistrée</h1>
      <span class="badge deep">Livrée</span>
      <h2 class="h2">Approvisionnement n°A208</h2>
      <p class="p">Votre contrôle a été enregistré. Tout écart signalé est transmis pour examen ; le montant final est confirmé après vérification.</p>
      <a class="card tight" data-go="help"><p class="card-title">Suivre le signalement</p><p class="card-text">Réf. E-A208 • À confirmer</p></a>`,
    actions: `<a class="btn" data-go="dashboard">Retour au tableau</a>`,
  },

  /* Produits & horaires */
  'products': {
    node: '5:15016', title: 'Vos produits', nav: 'products',
    html: `
      <a class="back" style="gap:8px;font-size:16px;font-weight:700" data-go="dashboard"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour</a>
      <h1 class="h1">Vos produits</h1>
      <div class="field"><label for="b-prod-search">Rechercher</label><input id="b-prod-search" class="input" type="search" placeholder="Nom du produit"></div>
      <a class="card tight" data-go="editprice"><img class="line-thumb" src="assets/img/visuels/riz-sac-56.png" alt="Sac de riz" loading="lazy"><p class="card-title">Riz local • Sac de 5 kg</p><p class="card-text">5 000 F • Disponible : 12 sacs</p></a>
      <a class="card tight" data-go="stockout"><p class="card-title">Tomates fraîches • 1 kg</p><p class="card-text">1 000 F • En rupture</p></a>
      <a class="card tight" data-go="addproduct"><p class="card-title">Ajouter un produit</p></a>
      <a class="card tight" data-go="hours"><p class="card-title">Horaires et fermeture</p></a>
      <a class="card tight" data-go="states-products"><p class="card-title">États de la liste</p></a>`,
    actions: `<a class="btn" data-go="addproduct">Ajouter un produit</a>`,
  },

  'addproduct': {
    node: '5:15069', title: 'Nouveau produit', nav: 'products',
    html: `
      <a class="back" style="gap:8px;font-size:16px;font-weight:700" data-go="products"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour</a>
      <h1 class="h1">Nouveau produit</h1>
      <p class="small t-green">Sélectionnez une option ci-dessous.</p>
      <div class="field"><label for="b-new-name">Nom du produit</label><input id="b-new-name" class="input" value="Tomates fraîches"></div>
      <img class="photo" style="height:150px" src="assets/img/visuels/PHO-03.jpg" alt="Tomates fraîches en grappe">
      <button class="card tight" data-go="addproduct"><p class="card-title">Choisir une photo</p><p class="card-text">Photo de tomates sélectionnée</p></button>
      <div class="field"><label for="b-new-unit">Unité de vente</label><input id="b-new-unit" class="input" value="1 kg • Environ 6 tomates"></div>
      <div class="field"><label for="b-new-price">Prix de vente</label><input id="b-new-price" class="input" inputmode="numeric" value="1 000 F"></div>
      <div class="field"><label for="b-new-stock">Stock disponible</label><input id="b-new-stock" class="input" value="20 kg"></div>`,
    actions: `<a class="btn" data-go="products">Enregistrer le produit</a>`,
  },

  'editprice': {
    node: '5:15126', title: 'Modifier le prix', nav: 'products',
    html: `
      <a class="back" style="gap:8px;font-size:16px;font-weight:700" data-go="products"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour</a>
      <h1 class="h1">Modifier le prix</h1>
      <img class="photo" style="height:150px" src="assets/img/visuels/PHO-06.jpg" alt="Sac de riz local ouvert">
      <h2 class="h2">Riz local • Sac de 5 kg</h2>
      <p class="p">Prix actuel : 5 000 F. Le nouveau prix s’appliquera aux prochaines commandes uniquement.</p>
      <div class="field"><label for="b-edit-price">Nouveau prix</label><input id="b-edit-price" class="input" inputmode="numeric" value="5 000 F"></div>
      <a class="card tight" data-go="stockout"><p class="card-title">Gérer la disponibilité</p></a>`,
    actions: `<a class="btn" data-go="products">Enregistrer le prix</a>`,
  },

  'stockout': {
    node: '5:22406', title: 'Disponibilité du produit', nav: 'products',
    html: `
      <a class="back" style="gap:8px;font-size:16px;font-weight:700" data-go="products"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour</a>
      <h1 class="h1">Disponibilité du produit</h1>
      <p class="small t-green">Sélectionnez une option ci-dessous.</p>
      <h2 class="h2">Tomates fraîches • 1 kg</h2>
      <button class="card tight" data-go="stockout"><p class="card-title">En rupture • sélectionné</p><p class="card-text">Le produit ne peut plus être commandé.</p></button>
      <a class="card tight" data-go="products"><p class="card-title">Remettre en vente</p><p class="card-text">Disponible après votre réapprovisionnement</p></a>
      <div class="field"><label for="b-stock-qty">Stock</label><input id="b-stock-qty" class="input" value="0 kg"></div>
      <button class="card tight" data-go="wholesalers"><p class="card-title">Commander du stock</p></button>`,
    actions: `<a class="btn" data-go="products">Confirmer la rupture</a>`,
  },

  'hours': {
    node: '5:22456', title: 'Horaires de la boutique', nav: 'products',
    html: `
      <a class="back" style="gap:8px;font-size:16px;font-weight:700" data-go="products"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour</a>
      <h1 class="h1">Horaires de la boutique</h1>
      <p class="small t-green">Sélectionnez une option ci-dessous.</p>
      <div class="field"><label for="b-hours-days">Jours d’ouverture</label><input id="b-hours-days" class="input" value="Lundi au samedi"></div>
      <div class="field"><label for="b-hours-time">Ouverture • Fermeture</label><input id="b-hours-time" class="input" value="7 h • 20 h"></div>
      <button class="card tight" data-go="hours"><p class="card-title">Fermeture exceptionnelle</p><p class="card-text">Dimanche 29 novembre • Toute la journée</p></button>
      <p class="p">Pendant une fermeture, les nouveaux paniers sont suspendus. Les paniers déjà acceptés restent à honorer.</p>`,
    actions: `<a class="btn" data-go="products">Enregistrer les horaires</a>`,
  },

  /* Argent */
  'money': {
    node: '5:22505', title: 'Votre argent', nav: 'account',
    html: `
      <a class="back" style="gap:8px;font-size:16px;font-weight:700" data-go="dashboard"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour</a>
      <h1 class="h1">Votre argent</h1>
      <h2 class="h2">Solde disponible • 85 500 F</h2>
      <p class="p">Prochain versement : vendredi 27 novembre • 40 500 F.</p>
      <a class="card tight" data-go="sales"><p class="card-title">Ventes du jour</p><p class="card-text">45 000 F bruts • 6 paniers</p></a>
      <p class="p">Commission : 10 % des produits vendus. Aujourd’hui : 4 500 F. Net : 40 500 F. Les frais de livraison ne sont pas une vente boutique.</p>
      <a class="card tight" data-go="payout"><p class="card-title">Historique des versements</p><p class="card-text">Dates, montants et références</p></a>
      <div class="field"><label for="b-money-phone">Numéro de versement • Orange Money</label><input id="b-money-phone" class="input" type="tel" value="+225 07 45 67 89 01"></div>`,
    actions: `<a class="btn" data-go="payout">Voir mes versements</a>`,
  },

  'sales': {
    node: '5:22555', title: 'Vos ventes', nav: 'account',
    html: `
      <a class="back" style="gap:8px;font-size:16px;font-weight:700" data-go="money"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour</a>
      <h1 class="h1">Vos ventes</h1>
      <h2 class="h2">Aujourd’hui • 45 000 F</h2>
      <p class="p">6 paniers • Commission 4 500 F • Net 40 500 F</p>
      <a class="card tight" data-go="basketdetail"><p class="card-title">Panier n°1042 • Produits 7 000 F</p><p class="card-text">Commission 700 F • Net 6 300 F</p></a>
      <a class="card tight" data-go="basketdetail"><p class="card-title">Panier n°1043 • Produits 5 500 F</p><p class="card-text">Commission 550 F • Net 4 950 F</p></a>
      <a class="card tight" data-go="baskets"><p class="card-title">4 autres paniers • 32 500 F</p><p class="card-text">Commission 3 250 F • Net 29 250 F</p></a>
      <a class="card tight" data-go="states-sales"><p class="card-title">États de la liste</p></a>`,
    actions: `<a class="btn" data-go="money">Voir mon solde</a>`,
  },

  'payout': {
    node: '5:22605', title: 'Vos versements', nav: 'account',
    html: `
      <a class="back" style="gap:8px;font-size:16px;font-weight:700" data-go="money"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour</a>
      <h1 class="h1">Vos versements</h1>
      <a class="card tight" data-go="money"><p class="card-title">27 novembre • 40 500 F</p><p class="card-text">À venir • Réf. V-1127 • Orange Money</p></a>
      <a class="card tight" data-go="money"><p class="card-title">20 novembre • 67 500 F</p><p class="card-text">Versé • Réf. V-1120 • +225 07 45 67 89 01</p></a>
      <a class="card tight" data-go="money"><p class="card-title">13 novembre • 54 000 F</p><p class="card-text">Versé • Réf. V-1113 • +225 07 45 67 89 01</p></a>
      <a class="card tight" data-go="states-payout"><p class="card-title">États de la liste</p></a>`,
    actions: `<a class="btn" data-go="money">Retour à mon argent</a>`,
  },

  /* Compte, équipe, aide */
  'account': {
    node: '5:22653', title: 'Compte boutique', nav: 'account',
    html: `
      <a class="back" style="gap:8px;font-size:16px;font-weight:700" data-go="dashboard"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour</a>
      <h1 class="h1">Compte boutique</h1>
      <h2 class="h2">Boutique du quartier</h2>
      <p class="p">Gérante : Fatou Koné • Compte validé</p>
      <div class="field"><label for="b-acc-phone">Téléphone</label><input id="b-acc-phone" class="input" type="tel" value="+225 07 45 67 89 01"></div>
      <a class="card tight" data-go="info"><p class="card-title">Informations de la boutique</p><p class="card-text">Quartier, repère et devanture</p></a>
      <a class="card tight" data-go="employees"><p class="card-title">Gérants et employés</p></a>
      <a class="card tight" data-go="hours"><p class="card-title">Horaires et fermeture</p></a>
      <a class="card tight" data-go="money"><p class="card-title">Votre argent et numéro Money</p></a>
      <a class="card tight" data-go="help"><p class="card-title">Aide • WhatsApp</p></a>
      <a class="card tight" data-go="logout"><p class="card-title">Déconnexion</p></a>`,
    actions: `<a class="btn" data-go="employees">Gérer les employés</a>`,
  },

  'employees': {
    node: '5:22711', title: 'Votre équipe', nav: 'account',
    html: `
      <a class="back" style="gap:8px;font-size:16px;font-weight:700" data-go="account"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour</a>
      <h1 class="h1">Votre équipe</h1>
      <a class="card tight" data-go="account"><p class="card-title">Fatou Koné • Gérante</p><p class="card-text">Tous les droits • +225 07 45 67 89 01</p></a>
      <a class="card tight" data-go="addemployee"><p class="card-title">Adama • Employé</p><p class="card-text">Préparation uniquement • +225 05 11 22 33 44</p></a>
      <a class="card tight" data-go="states-employees"><p class="card-title">États de la liste</p></a>`,
    actions: `<a class="btn" data-go="addemployee">Ajouter un employé</a>`,
  },

  'addemployee': {
    node: '5:22756', title: 'Ajouter un employé', nav: 'account',
    html: `
      <a class="back" style="gap:8px;font-size:16px;font-weight:700" data-go="employees"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour</a>
      <h1 class="h1">Ajouter un employé</h1>
      <div class="field"><label for="b-emp-name">Prénom et nom</label><input id="b-emp-name" class="input" value="Adama Traoré"></div>
      <div class="field"><label for="b-emp-phone">Téléphone</label><input id="b-emp-phone" class="input" type="tel" value="+225 05 11 22 33 44"></div>
      <h2 class="h2">Droits • Préparation uniquement</h2>
      <p class="p">Peut accepter, préparer et remettre les paniers. Aucun accès aux grossistes, prix, argent ou gestion de compte.</p>`,
    actions: `<a class="btn" data-go="employees">Envoyer l’invitation</a>`,
  },

  'help': {
    node: '5:22803', title: 'Assistance boutique', nav: 'account',
    html: `
      <a class="back" style="gap:8px;font-size:16px;font-weight:700" data-go="account"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour</a>
      <h1 class="h1">Assistance boutique</h1>
      <h2 class="h2" data-toast="Ouverture de WhatsApp (démo)">WhatsApp • +225 01 02 03 04 05</h2>
      <p class="p">Précisez votre numéro de panier ou d’approvisionnement. Notre équipe vous accompagne pour les écarts, paiements et validations.</p>
      <a class="card tight" data-go="validation"><p class="card-title">Suivre ma validation</p></a>
      <p class="p">Démo : aucun message ni transfert de données réel.</p>`,
    actions: `<a class="btn" data-go="account">Retour au compte</a>`,
  },

  'logout': {
    node: '5:22845', title: 'Vous déconnecter ?', nav: 'account',
    html: `
      <a class="back" style="gap:8px;font-size:16px;font-weight:700" data-go="account"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour</a>
      <h1 class="h1">Vous déconnecter ?</h1>
      <p class="p">Vos paniers restent associés à la boutique. Un code SMS vous permettra de vous reconnecter.</p>
      <a class="btn secondary" data-go="account">Rester connecté</a>`,
    actions: `<a class="btn" data-go="phone">Me déconnecter</a>`,
  },

  /* Variantes après ajustement grossiste (24 600 F) */
  'supplytracking-adjusted': {
    node: '5:34039', title: 'Votre stock arrive', nav: 'wholesalers',
    html: `
      <a class="back" style="gap:8px;font-size:16px;font-weight:700" data-go="dashboard"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour</a>
      <h1 class="h1">Votre stock arrive</h1>
      <span class="badge green">En route</span>
      <p class="p">Approvisionnement n°A208 • Vendredi 27 nov. • Arrivée 11 h–13 h. Montant : 24 600 F.</p>
      <button class="card tight" data-go="receive-adjusted"><p class="card-title">Reçue → Confirmée</p><p class="card-text">Chargée → En route → Livrée</p></button>
      <button class="card tight" data-go="adjusted"><p class="card-title">Quantité ajustée par le grossiste</p><p class="card-text">Consulter et confirmer l’ajustement</p></button>
      <p class="p">Riz : Dépôt du Vivrier • Tomates : Coopérative du Frais. Vérifiez chaque ligne à réception.</p>`,
    actions: `<a class="btn" data-go="receive-adjusted">Réceptionner le stock</a>`,
  },

  'receive-adjusted': {
    node: '5:34100', title: 'Vérifier la réception', nav: 'wholesalers',
    html: `
      <a class="back" style="gap:8px;font-size:16px;font-weight:700" data-go="supplytracking-adjusted"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour</a>
      <h1 class="h1">Vérifier la réception</h1>
      <p class="small t-green">Sélectionnez une option ci-dessous.</p>
      <p class="p">Approvisionnement n°A208 • Contrôlez les quantités et l’état avant de confirmer.</p>
      <button class="card tight" data-go="receive-adjusted"><p class="card-title">Riz • 3 sacs de 25 kg</p><p class="card-text">Reçu : 3 • Conforme</p></button>
      <button class="card tight" data-go="receive-adjusted"><p class="card-title">Tomates • 8 kg</p><p class="card-text">Reçu : 8 kg • À vérifier</p></button>
      <button class="card tight" data-go="discrepancy"><p class="card-title">Signaler un écart</p><p class="card-text">Produit manquant ou abîmé</p></button>
      <a class="card tight" data-go="states-receive"><p class="card-title">États de la liste</p></a>`,
    actions: `<a class="btn" data-go="received-adjusted">Confirmer la réception</a>`,
  },

  'received-adjusted': {
    node: '5:34163', title: 'Réception enregistrée', nav: 'wholesalers',
    html: `
      <a class="back" style="gap:8px;font-size:16px;font-weight:700" data-go="supplytracking-adjusted"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour</a>
      <h1 class="h1">Réception enregistrée</h1>
      <span class="badge deep">Livrée</span>
      <h2 class="h2">Approvisionnement n°A208</h2>
      <p class="p">Votre contrôle a été enregistré. Tout écart signalé est transmis pour examen ; le montant final est confirmé après vérification.</p>
      <a class="card tight" data-go="help"><p class="card-title">Suivre le signalement</p><p class="card-text">Réf. E-A208 • À confirmer</p></a>`,
    actions: `<a class="btn" data-go="dashboard">Retour au tableau</a>`,
  },

  'help-validation': {
    node: '5:62983', title: 'Aide à la validation', nav: false,
    html: `
      <a class="back" style="gap:8px;font-size:16px;font-weight:700" data-go="validation"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour</a>
      <h1 class="h1">Aide à la validation</h1>
      <h2 class="h2" data-toast="Ouverture de WhatsApp (démo)">WhatsApp • +225 01 02 03 04 05</h2>
      <p class="p">Précisez votre numéro de panier ou d’approvisionnement. Notre équipe vous accompagne pour les écarts, paiements et validations.</p>
      <a class="card tight" data-go="validation"><p class="card-title">Suivre ma validation</p></a>
      <p class="p">Démo : aucun message ni transfert de données réel.</p>`,
    actions: `<a class="btn" data-go="validation">Suivre la validation</a>`,
  },
});
