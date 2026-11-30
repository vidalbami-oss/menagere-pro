/* 01 · Ménagère — onboarding, accueil, catalogue, panier, paiement, liste magique */
MP.add('menagere', {
  'phone': {
    node: '5:214', title: 'Ton numéro', nav: false,
    html: `
      <a class="back" data-go="welcome"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour</a>
      <h1 class="h1">Ton numéro</h1>
      <p class="p">On t’envoie un code de connexion par SMS.</p>
      <div class="field"><label for="m-phone">Téléphone</label><input id="m-phone" class="input" type="tel" inputmode="tel" autocomplete="tel" value="+225 07 12 34 56 78"></div>
      <div class="consent"><label class="consent-check"><input type="checkbox" id="m-consent"><span>J’accepte les <a href="legal/cgu.html">conditions générales d’utilisation</a> et la <a href="legal/confidentialite.html">politique de confidentialité</a>.</span></label><p class="consent-err" aria-live="polite"></p></div>`,
    actions: `<a class="btn" data-go="sms" data-needs-consent="m-consent">Recevoir le code</a>`,
  },

  'home': {
    node: '5:432', title: 'Bonjour Awa', nav: 'home',
    html: `
      <h1 class="h1">Bonjour Awa</h1>
      <a class="card" data-go="addresses"><p class="card-title">Chez toi • Cocody</p><p class="card-text">Portail bleu après la pharmacie</p></a>
      <a class="card pale" data-go="slot"><p class="card-title">Prochaine livraison</p><p class="card-text">Demain • 8 h – 10 h</p></a>
      <img class="photo" style="height:134px" src="assets/img/visuels/PHO-02.jpg" alt="Panier de légumes du marché">
      <a class="card" data-go="magic"><p class="card-title">Liste magique</p><p class="card-text">Écris, parle ou prends une photo.</p></a>
      <a class="card" data-go="shops"><p class="card-title">Boutiques du quartier</p><p class="card-text">Frais et essentiels près de toi</p></a>
      <a class="card" data-go="reorder"><p class="card-title">Refaire ton panier</p><p class="card-text">Ta dernière commande • 7 500 F</p></a>
      <h2 class="h2">Tes rayons</h2>
      <a class="card" data-go="catalog"><p class="card-title">Vivrier • Frais</p><p class="card-text">Tomates, riz et légumes du jour</p></a>
      <a class="card" data-go="catalog"><p class="card-title">Bébé • Hygiène</p><p class="card-text">L’essentiel pour la maison</p></a>
      <h2 class="h2">Produits populaires</h2>
      <a class="card" data-go="product"><p class="card-title">Tomates fraîches • 1 kg</p><p class="card-text">1 000 F • Marché de Cocody</p></a>
      <a class="card" data-go="product-rice"><img class="line-thumb" src="assets/img/visuels/riz-cuisine-40.png" alt="Sac de riz" loading="lazy"><p class="card-title">Riz local • 5 kg</p><p class="card-text">5 000 F • Boutique du quartier</p></a>`,
    actions: `<a class="btn" data-go="shops">Voir les boutiques</a>`,
  },

  /* Inscription */
  'welcome': {
    node: '5:184', title: 'Le marché, chez toi.', nav: false,
    html: `
      <h1 class="h1">Le marché, chez toi.</h1>
      <img class="photo" style="height:190px" src="assets/img/visuels/PHO-02.jpg" alt="Panier de légumes du marché">
      <p class="p">Tes boutiques de quartier, livrées avec soin.</p>
      <a class="card" data-go="shops"><p class="card-title">Des produits frais</p><p class="card-text">Choisis tes unités et ton budget.</p></a>
      <p class="p">Une démo sans paiement ni livraison réels.</p>`,
    actions: `<a class="btn" data-go="phone">Commencer</a>`,
  },

  'sms': {
    node: '5:244', title: 'Vérifie ton téléphone', nav: false,
    html: `
      <a class="back" data-go="phone"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour</a>
      <h1 class="h1">Vérifie ton téléphone</h1>
      <p class="p">Code envoyé au +225 07 12 34 56 78.</p>
      <div class="otp" style="gap:8px" role="group" aria-label="Code à 6 chiffres reçu par SMS">
        <input inputmode="numeric" autocomplete="one-time-code" maxlength="1" aria-label="Chiffre 1" value="1" style="height:56px;border-radius:10px;font-weight:700"><input inputmode="numeric" autocomplete="off" maxlength="1" aria-label="Chiffre 2" value="2" style="height:56px;border-radius:10px;font-weight:700"><input inputmode="numeric" autocomplete="off" maxlength="1" aria-label="Chiffre 3" value="3" style="height:56px;border-radius:10px;font-weight:700"><input inputmode="numeric" autocomplete="off" maxlength="1" aria-label="Chiffre 4" value="4" style="height:56px;border-radius:10px;font-weight:700"><input inputmode="numeric" autocomplete="off" maxlength="1" aria-label="Chiffre 5" value="5" style="height:56px;border-radius:10px;font-weight:700"><input inputmode="numeric" autocomplete="off" maxlength="1" aria-label="Chiffre 6" value="6" style="height:56px;border-radius:10px;font-weight:700">
      </div>
      <button class="card" data-toast="Nouveau code envoyé par SMS"><p class="card-title">Renvoyer dans 30 s</p><p class="card-text">Tu peux modifier ton numéro.</p></button>`,
    actions: `<a class="btn" data-go="name">Vérifier le code</a>`,
  },

  'name': {
    node: '5:274', title: 'Comment tu t’appelles ?', nav: false,
    html: `
      <a class="back" data-go="sms"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour</a>
      <h1 class="h1">Comment tu t’appelles ?</h1>
      <div class="field"><label for="m-firstname">Prénom</label><input id="m-firstname" class="input" value="Awa"></div>
      <p class="p">On utilisera ton prénom pour tes commandes.</p>`,
    actions: `<a class="btn" data-go="district">Continuer</a>`,
  },

  'district': {
    node: '5:303', title: 'Ton quartier', nav: false,
    html: `
      <a class="back" data-go="name"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour</a>
      <h1 class="h1">Ton quartier</h1>
      <a class="card" data-go="address"><p class="card-title">Cocody</p><p class="card-text">Ouvert • Livraison dès demain</p></a>
      <a class="card" data-go="address"><p class="card-title">Angré</p><p class="card-text">Ouvert • Livraison dès demain</p></a>
      <a class="card" data-go="address"><p class="card-title">Yopougon</p><p class="card-text">Ouvert • Livraison dès demain</p></a>
      <a class="card" data-go="coming"><p class="card-title">Bingerville</p><p class="card-text">Bientôt disponible</p></a>`,
    actions: `<a class="btn" data-go="address">Choisir Cocody</a>`,
  },

  'coming': {
    node: '5:339', title: 'On arrive bientôt', nav: false,
    html: `
      <a class="back" data-go="district"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour</a>
      <h1 class="h1">On arrive bientôt</h1>
      <img class="photo" style="height:160px" src="assets/img/visuels/PHO-02.jpg" alt="Panier de légumes du marché">
      <p class="p">La livraison n’est pas encore ouverte à Bingerville. Laisse ton numéro pour être prévenue.</p>
      <div class="field"><label for="m-notify-phone">Téléphone</label><input id="m-notify-phone" class="input" type="tel" value="+225 07 12 34 56 78"></div>`,
    actions: `<a class="btn" data-go="notifydone">Me prévenir</a>`,
  },

  'notifydone': {
    node: '5:369', title: 'Tu seras prévenue', nav: false,
    html: `
      <a class="back" data-go="coming"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour</a>
      <h1 class="h1">Tu seras prévenue</h1>
      <span class="badge orange w100">À confirmer</span>
      <p class="p">On te préviendra au +225 07 12 34 56 78 dès l’ouverture à Bingerville.</p>`,
    actions: `<a class="btn" data-go="district">Changer de quartier</a>`,
  },

  'address': {
    node: '5:396', title: 'Où te retrouver ?', nav: false,
    html: `
      <a class="back" data-go="district"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour</a>
      <h1 class="h1">Où te retrouver ?</h1>
      <p class="small t-green">Sélectionne une option ci-dessous.</p>
      <div class="field"><label for="m-addr-district">Quartier</label><input id="m-addr-district" class="input" value="Cocody • Rue des Jardins"></div>
      <div class="field"><label for="m-addr-landmark">Repère</label><input id="m-addr-landmark" class="input" value="Portail bleu après la pharmacie"></div>
      <button class="card pale" style="border-color:var(--bordure);min-height:140px" data-go="address">
        <img src="assets/img/carte-itineraire-vers-le-repere-b68fca5e.svg" width="292" height="112" alt="Itinéraire vers le repère">
        <p class="card-title">Pharmacie du quartier</p>
        <p class="card-text">Rue des Jardins • Portail bleu</p>
      </button>
      <p class="p">Vérifie le repère pour aider ton livreur.</p>`,
    actions: `<a class="btn" data-go="home">Enregistrer l’adresse</a>`,
  },

  /* Boutiques, catalogue, produit */
  'shops': {
    node: '5:510', title: 'Tes boutiques', nav: 'home',
    html: `
      <a class="back" data-go="home"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour</a>
      <h1 class="h1">Tes boutiques</h1>
      <div class="field"><label for="m-shops-search">Rechercher</label><input id="m-shops-search" class="input" type="search" placeholder="Boutique ou produit"></div>
      <a class="card" data-go="catalog"><p class="card-title">Marché de Cocody</p><p class="card-text">0,8 km • 7 h–19 h • Note 4,8/5</p></a>
      <a class="card" data-go="catalog"><p class="card-title">Boutique du quartier</p><p class="card-text">1,2 km • 6 h–21 h • Note 4,7/5</p></a>
      <a class="card" data-go="catalog"><p class="card-title">Le panier frais</p><p class="card-text">1,6 km • 8 h–20 h • Note 4,9/5</p></a>
      <a class="card" data-go="states-shops"><p class="card-title">États de la liste</p></a>`,
    actions: `<a class="btn" data-go="catalog">Ouvrir le marché</a>`,
  },

  'catalog': {
    node: '5:573', title: 'Marché de Cocody', nav: 'home',
    html: `
      <a class="back" data-go="shops"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour</a>
      <h1 class="h1">Marché de Cocody</h1>
      <p class="small t-green">Sélectionne une option ci-dessous.</p>
      <div class="chips" style="gap:10px;flex-wrap:nowrap" data-single aria-label="Filtres des rayons">
        <button class="chip" style="width:100px;height:48px;border-radius:14px;border:0;background:var(--vert-pale);color:var(--vert-profond)">Tous</button>
        <button class="chip" style="width:100px;height:48px;border-radius:14px;border:0;background:var(--vert-pale);color:var(--vert-profond)">Frais</button>
        <button class="chip" style="width:100px;height:48px;border-radius:14px;border:0;background:var(--vert-pale);color:var(--vert-profond)">Vivrier</button>
      </div>
      <p class="p">Ouvert jusqu’à 19 h • 0,8 km • Note 4,8/5</p>
      <div class="field"><label for="m-catalog-search">Rechercher</label><input id="m-catalog-search" class="input" type="search" placeholder="Tomates, riz…"></div>
      <div class="row w100" aria-label="Quantité de tomates">
        <button style="width:56px;height:56px;border:0;border-radius:14px;background:#e5f2eb;color:#2e8559;font-size:24px;font-weight:600;cursor:pointer" data-toast="1 kg de tomates en moins">−</button>
        <button style="width:56px;height:56px;border:0;border-radius:14px;background:#e5f2eb;color:#2e8559;font-size:24px;font-weight:600;cursor:pointer" data-toast="1 kg de tomates en plus">+</button>
        <p class="p grow" style="color:#000">Tomates • kg</p>
      </div>
      <img class="photo" style="height:130px" src="assets/img/visuels/PHO-03.jpg" alt="Tomates fraîches">
      <a class="card" data-go="product"><p class="card-title">Tomates • 1 kg • 1 000 F</p>
        <div class="stepper"><button data-step="-1">−</button><span class="val" data-unit="kg">2 kg</span><button data-step="1">+</button></div></a>
      <img class="photo" style="height:120px" src="assets/img/visuels/PHO-05.jpg" alt="Sac de riz local">
      <a class="card" data-go="product-rice"><p class="card-title">Riz local • 5 kg • 5 000 F</p>
        <div class="stepper"><button data-step="-1">−</button><span class="val" data-unit="sac">1 sac</span><button data-step="1">+</button></div></a>
      <a class="card" data-go="states-catalog"><p class="card-title">États de la liste</p></a>`,
    actions: `<a class="btn" data-go="cart">Panier • 7 000 F</a>`,
  },

  'product': {
    node: '5:639', title: 'Tomates fraîches', nav: 'home',
    html: `
      <a class="back" data-go="catalog"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour</a>
      <h1 class="h1">Tomates fraîches</h1>
      <img class="photo" style="height:210px" src="assets/img/visuels/PHO-03.jpg" alt="Tomates fraîches">
      <p class="h2">1 000 F / kg</p>
      <div class="row w100" aria-label="Quantité de tomates">
        <button style="width:56px;height:56px;border:0;border-radius:14px;background:#e5f2eb;color:#2e8559;font-size:24px;font-weight:600;cursor:pointer" data-toast="1 kg de tomates en moins">−</button>
        <button style="width:56px;height:56px;border:0;border-radius:14px;background:#e5f2eb;color:#2e8559;font-size:24px;font-weight:600;cursor:pointer" data-toast="1 kg de tomates en plus">+</button>
        <p class="p grow" style="color:#000">Tomates • kg</p>
      </div>
      <p class="p">Marché de Cocody • Origine locale. 1 kg correspond à environ 6 tomates moyennes.</p>
      <a class="card" data-go="cart"><p class="card-title">Quantité</p>
        <div class="stepper"><button data-step="-1">−</button><span class="val" data-unit="kg">2 kg</span><button data-step="1">+</button></div></a>
      <a class="card" data-go="favorites"><p class="card-title">Enregistrer en favoris</p></a>`,
    actions: `<a class="btn" data-go="cart">Ajouter • 2 000 F</a>`,
  },

  /* Panier, livraison, paiement */
  'cart': {
    node: '5:695', title: 'Ton panier', nav: 'home',
    html: `
      <a class="back" data-go="catalog"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour</a>
      <h1 class="h1">Ton panier</h1>
      <h2 class="h2">Marché de Cocody</h2>
      <a class="card" data-go="product"><img class="line-thumb" src="assets/img/visuels/tomates-panier-56.png" alt="Tomates" loading="lazy"><p class="card-title">Tomates • 2 kg</p><p class="card-text">2 × 1 000 F = 2 000 F</p></a>
      <h2 class="h2">Boutique du quartier</h2>
      <a class="card" data-go="product-rice"><img class="line-thumb" src="assets/img/visuels/riz-sac-56.png" alt="Sac de riz" loading="lazy"><p class="card-title">Riz local • Sac de 5 kg</p><p class="card-text">1 × 5 000 F = 5 000 F</p></a>
      <p class="p">Minimum panier : 5 000 F • atteint</p>
      <p class="h2">Sous-total 7 000 F</p>
      <p class="p">Livraison 500 F</p>
      <p class="h2">Total 7 500 F</p>
      <a class="card" data-go="states-cart"><p class="card-title">États de la liste</p></a>`,
    actions: `<a class="btn" data-go="slot">Choisir ma livraison</a>`,
  },

  'slot': {
    node: '5:757', title: 'Ta livraison', nav: 'home',
    html: `
      <a class="back" data-go="cart"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour</a>
      <h1 class="h1">Ta livraison</h1>
      <a class="card" data-go="payment"><p class="card-title">Demain • Vendredi 27 nov.</p><p class="card-text">Matin • 8 h – 10 h • sélectionné</p></a>
      <a class="card" data-go="payment"><p class="card-title">Demain • Vendredi 27 nov.</p><p class="card-text">Soir • 17 h – 19 h</p></a>
      <a class="card" data-go="payment"><p class="card-title">Samedi 28 nov.</p><p class="card-text">Matin • 8 h – 10 h</p></a>
      <p class="p">Chez toi • Cocody, portail bleu après la pharmacie.</p>`,
    actions: `<a class="btn" data-go="payment">Continuer</a>`,
  },

  'payment': {
    node: '5:815', title: 'Comment tu paies ?', nav: 'home',
    html: `
      <a class="back" data-go="slot"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour</a>
      <h1 class="h1">Comment tu paies ?</h1>
      <p class="small t-green">Demain • Vendredi 27 nov. • 8 h–10 h</p>
      <div class="card tight pay-sum" aria-label="Détail du montant">
        <div class="row-between w100"><span>Produits</span><b>7 000 F</b></div>
        <div class="row-between w100"><span>Livraison</span><b>500 F</b></div>
        <div class="row-between w100"><span>Frais de service</span><b>0 F</b></div>
        <div class="row-between w100 pay-total"><span>Total à payer</span><b>7 500 F CFA</b></div>
      </div>
      <p class="small">Prix en francs CFA (XOF), taxes comprises. Rien n’est débité avant ta validation sur ton téléphone.</p>
      <a class="card" data-go="pending"><p class="card-title">Orange Money</p><p class="card-text">+225 07 12 34 56 78</p></a>
      <a class="card" data-go="pending"><p class="card-title">MTN MoMo</p></a>
      <a class="card" data-go="pending"><p class="card-title">Wave</p></a>
      <div class="field"><label for="m-momo">Numéro Mobile Money</label><input id="m-momo" class="input" type="tel" inputmode="tel" autocomplete="tel" value="+225 07 12 34 56 78"></div>
      <p class="p">Démo : aucun débit réel. Ton code secret ne sera jamais demandé ici.</p>`,
    actions: `<a class="btn" data-go="pending">Payer 7 500 F</a>`,
  },

  'pending': {
    node: '5:876', title: 'Valide sur ton téléphone', nav: 'home',
    html: `
      <a class="back" data-go="payment"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour</a>
      <h1 class="h1">Valide sur ton téléphone</h1>
      <p class="small t-green">Demain • Vendredi 27 nov. • 8 h–10 h</p>
      <p class="small t-green">Orange Money</p>
      <span class="badge orange w100">À confirmer</span>
      <p class="p">Ouvre ta demande Mobile Money et valide le paiement de 7 500 F.</p>
      <p class="h2" data-auto-go="paid" data-delay="3000">En attente de confirmation</p>
      <p class="p pay-wait" data-countdown="300">Tu as <b class="pay-left">5:00</b> pour valider. Sans validation, la demande expire et rien n’est débité ; ton panier est gardé.</p>
      <p class="small">Tu n’as rien reçu ? Compose le code de ton opérateur (#144# Orange Money, *133# MTN MoMo) ou ouvre l’application Wave.</p>
      <a class="card tight" data-go="help"><p class="card-title">Débité sans confirmation ?</p><p class="card-text">Contacte l’assistance avec ta référence, on vérifie et on rembourse.</p></a>
      <a class="card" data-go="declined"><p class="card-title">Simuler un paiement refusé</p></a>`,
    actions: `<a class="btn" data-go="paid">J’ai validé le paiement</a>`,
  },

  'paid': {
    node: '5:930', title: 'Paiement réussi', nav: 'home',
    html: `
      <a class="back" data-go="home"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour</a>
      <h1 class="h1">Paiement réussi</h1>
      <p class="small t-green">Demain • Vendredi 27 nov. • 8 h–10 h</p>
      <p class="small t-green">Orange Money</p>
      <span class="badge dark w100">Reçue</span>
      <p class="h2">7 500 F</p>
      <p class="p">Ta commande n°1042 est reçue. Livraison à Cocody au créneau choisi.</p>
      <p class="p">Mobile Money • Réf. MM-1042 • Démonstration</p>`,
    actions: `<a class="btn" data-go="tracking">Suivre ma commande</a>`,
  },

  'declined': {
    node: '5:983', title: 'Paiement refusé', nav: 'home',
    html: `
      <a class="back" data-go="payment"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour</a>
      <h1 class="h1">Paiement refusé</h1>
      <p class="p">Paiement refusé. Vérifie ton solde et réessaie</p>
      <p class="h2">7 500 F non débités</p>
      <p class="p">Ton panier et ton créneau sont gardés : tu peux réessayer tout de suite.</p>
      <a class="btn secondary" data-go="payment">Changer de moyen de paiement</a>
      <a class="card tight" data-go="help"><p class="card-title">Ton compte a quand même été débité ?</p><p class="card-text">Contacte l’assistance : on vérifie et on rembourse.</p></a>`,
    actions: `<a class="btn" data-go="payment">Réessayer</a>`,
  },

  /* Liste magique (texte, voix, photo) */
  'magic': {
    node: '5:6550', title: 'Ta liste magique', nav: 'voice',
    html: `
      <a class="back b fs16" style="gap:8px" data-go="home"><img class="icon" src="assets/icons/menagere/arrow-left.svg" alt="">Retour</a>
      <h1 class="h1">Ta liste magique</h1>
      <p class="p">Dis-nous ce qu’il te faut. On compose un panier à confirmer, selon ton budget.</p>
      <div class="field"><label for="m-magic-list">Ta liste</label><input id="m-magic-list" class="input" value="2 kg de tomates, 5 kg de riz"></div>
      <div class="field"><label for="m-magic-budget">Budget maximum</label><input id="m-magic-budget" class="input" inputmode="numeric" value="8 000 F"></div>
      <a class="card tight" data-go="voice"><p class="card-title">Dicter ma liste</p><p class="card-text">Parle simplement, on t’écoute.</p></a>
      <a class="card tight" data-go="photo"><p class="card-title">Photographier ma liste</p><p class="card-text">Une liste papier bien lisible</p></a>`,
    actions: `<a class="btn" data-go="estimate">Estimer mon panier</a>`,
  },

  'voice': {
    node: '5:6602', title: 'Dis ta liste', nav: 'voice',
    html: `
      <a class="back b fs16" style="gap:8px" data-go="magic"><img class="icon" src="assets/icons/menagere/arrow-left.svg" alt="">Retour</a>
      <h1 class="h1">Dis ta liste</h1>
      <a class="stack-8 w100" style="align-items:center;min-height:120px" data-go="voiceplay">
        <img src="assets/icons/menagere/mic-64.svg" width="64" height="64" alt="Micro">
        <p class="h2 w100">00:12 • Enregistrement</p>
      </a>
      <p class="p">Appuie sur le micro pour enregistrer.</p>
      <a class="card tight" data-go="voiceplay"><p class="card-title">Micro • Enregistrer</p><p class="card-text">00:12 • Appuie pour arrêter</p></a>
      <p class="p">« Deux kilos de tomates et un sac de cinq kilos de riz. »</p>`,
    actions: `<a class="btn" data-go="voiceplay">Arrêter et écouter</a>`,
  },

  'voiceplay': {
    node: '5:6644', title: 'Réécoute ta liste', nav: 'voice',
    html: `
      <a class="back b fs16" style="gap:8px" data-go="voice"><img class="icon" src="assets/icons/menagere/arrow-left.svg" alt="">Retour</a>
      <h1 class="h1">Réécoute ta liste</h1>
      <p class="small t-green">Sélectionne une option ci-dessous.</p>
      <button class="card tight" data-go="voiceplay" data-toast="Lecture de l’enregistrement"><p class="card-title">Lecture • 00:12</p><p class="card-text">Réécouter l’enregistrement</p></button>
      <p class="p">2 kg de tomates, 5 kg de riz. Budget : 8 000 F.</p>
      <a class="card tight" data-go="voice"><p class="card-title">Recommencer l’enregistrement</p></a>`,
    actions: `<a class="btn" data-go="estimate">Envoyer ma liste</a>`,
  },

  'photo': {
    node: '5:6687', title: 'Ta liste en photo', nav: 'voice',
    html: `
      <a class="back b fs16" style="gap:8px" data-go="magic"><img class="icon" src="assets/icons/menagere/arrow-left.svg" alt="">Retour</a>
      <h1 class="h1">Ta liste en photo</h1>
      <p class="small t-green">Sélectionne une option ci-dessous.</p>
      <img class="photo" src="assets/img/visuels/PHO-14.jpg" alt="Liste de courses papier" style="height:170px;border-radius:12px;object-position:center 35%" loading="lazy">
      <div class="card" style="gap:8px;padding:20px 24px" aria-label="Aperçu de la liste papier">
        <p class="h1">Ma liste de courses</p>
        <div class="p"><p>2 kg de tomates</p><p>1 sac de riz • 5 kg</p><p>Budget : 8 000 F</p></div>
      </div>
      <p class="p">Photographie ta liste papier à plat, avec assez de lumière.</p>
      <button class="card tight" data-go="photo" data-toast="Aperçu de la photo"><p class="card-title">Photo de la liste • Aperçu</p><p class="card-text">2 kg tomates / 5 kg riz • Budget 8 000 F</p></button>
      <p class="p">Démo : aperçu transcrit, aucun appareil photo ni envoi réel.</p>`,
    actions: `<a class="btn" data-go="estimate">Utiliser cette liste</a>`,
  },

  'estimate': {
    node: '5:6729', title: 'Ton panier estimé', nav: 'voice',
    html: `
      <a class="back b fs16" style="gap:8px" data-go="magic"><img class="icon" src="assets/icons/menagere/arrow-left.svg" alt="">Retour</a>
      <h1 class="h1">Ton panier estimé</h1>
      <span class="badge orange">À confirmer</span>
      <a class="card tight" data-go="product"><img class="line-thumb" src="assets/img/visuels/tomates-panier-56.png" alt="Tomates" loading="lazy"><p class="card-title">Tomates • 2 kg</p><p class="card-text">Marché de Cocody • 2 000 F</p></a>
      <a class="card tight" data-go="product"><img class="line-thumb" src="assets/img/visuels/riz-cuisine-40.png" alt="Sac de riz" loading="lazy"><p class="card-title">Riz local • 5 kg</p><p class="card-text">Boutique du quartier • 5 000 F</p></a>
      <p class="h2">Estimation • 7 500 F</p>
      <p class="p">Produits 7 000 F + livraison 500 F. Budget 8 000 F respecté. Disponibilité à confirmer.</p>
      <a class="card tight" data-go="states-estimate"><p class="card-title">États de la liste</p></a>`,
    actions: `<a class="btn" data-go="slot">Confirmer ce panier</a>`,
  },

  /* Produit manquant, remplacement */
  'missing': {
    node: '5:6778', title: 'Tomates indisponibles', nav: 'orders',
    html: `
      <a class="back b fs16" style="gap:8px" data-go="tracking"><img class="icon" src="assets/icons/menagere/arrow-left.svg" alt="">Retour</a>
      <h1 class="h1">Tomates indisponibles</h1>
      <span class="badge orange">À confirmer</span>
      <img class="photo" style="height:150px" src="assets/img/visuels/PHO-03.jpg" alt="Tomates fraîches">
      <p class="p">Pour ta commande n°1042, les tomates prévues sont manquantes. Tu peux accepter une alternative ou les retirer.</p>`,
    actions: `<a class="btn" data-go="replacement">Voir le remplacement</a>`,
  },

  'replacement': {
    node: '5:6819', title: 'Un remplacement ?', nav: 'orders',
    html: `
      <a class="back b fs16" style="gap:8px" data-go="missing"><img class="icon" src="assets/icons/menagere/arrow-left.svg" alt="">Retour</a>
      <h1 class="h1">Un remplacement ?</h1>
      <img class="photo" style="height:150px" src="assets/img/visuels/PHO-04.jpg" alt="Tomates locales">
      <span class="badge orange">À confirmer</span>
      <p class="p">Tomates locales • 2 kg : 1 800 F au lieu de 2 000 F. Même quantité, autre variété.</p>
      <p class="h2">Nouveau total • 7 300 F</p>
      <p class="p">Différence de 200 F remboursée sur ton Mobile Money.</p>
      <a class="btn secondary" data-go="removed">Retirer les tomates</a>`,
    actions: `<a class="btn" data-go="refund">Accepter • 7 300 F</a>`,
  },

  'refund': {
    node: '5:6865', title: 'Remplacement accepté', nav: 'orders',
    html: `
      <a class="back b fs16" style="gap:8px" data-go="tracking-replacement"><img class="icon" src="assets/icons/menagere/arrow-left.svg" alt="">Retour</a>
      <h1 class="h1">Remplacement accepté</h1>
      <span class="badge orange">En préparation</span>
      <p class="h2">Total mis à jour • 7 300 F</p>
      <p class="p">Produits 6 800 F + livraison 500 F. Les 200 F de différence seront remboursés sur Orange Money, au +225 07 12 34 56 78.</p>
      <p class="p">Remboursement demandé • Réf. R-1042. Démo uniquement.</p>`,
    actions: `<a class="btn" data-go="tracking-replacement">Suivre ma commande</a>`,
  },

  'removed': {
    node: '5:6907', title: 'Tomates retirées', nav: 'orders',
    html: `
      <a class="back b fs16" style="gap:8px" data-go="tracking-removed"><img class="icon" src="assets/icons/menagere/arrow-left.svg" alt="">Retour</a>
      <h1 class="h1">Tomates retirées</h1>
      <p class="h2">Nouveau total • 5 500 F</p>
      <p class="p">Riz 5 000 F + livraison 500 F. Les tomates ont été retirées de ton panier.</p>
      <p class="p">Remboursement demandé : 2 000 F sur ton Orange Money enregistré. Réf. R-1042-B.</p>`,
    actions: `<a class="btn" data-go="tracking-removed">Suivre ma commande</a>`,
  },

  /* Suivi, livreur, réception */
  'tracking': {
    node: '5:6947', title: 'Ta commande arrive', nav: 'orders',
    html: `
      <a class="back b fs16" style="gap:8px" data-go="orders"><img class="icon" src="assets/icons/menagere/arrow-left.svg" alt="">Retour</a>
      <h1 class="h1">Ta commande arrive</h1>
      <p class="small t-green">Demain • Vendredi 27 nov. • 8 h–10 h</p>
      <span class="badge green">En route</span>
      <p class="h2">Arrivée estimée • 9 h 10</p>
      <p class="p">Commande n°1042 • Livraison à Cocody</p>
      <a class="card tight" data-go="delivered"><p class="card-title">Reçue → En préparation</p><p class="card-text">Prête → En route → Livrée</p></a>
      <a class="card tight" data-go="missing"><p class="card-title">Tomates manquantes</p><p class="card-text">Une action attend ta confirmation.</p></a>
      <a class="card tight" data-go="call"><p class="card-title">Moussa • Ton livreur</p><p class="card-text">Appeler • +225 05 02 03 04 05</p></a>
      <h2 class="h2">Ton code de remise</h2>
      <a class="card tight" data-go="delivered"><p class="b fs32" style="letter-spacing:6px;line-height:1.45">4 8 2 6</p></a>
      <p class="p">Donne ce code uniquement à la réception.</p>
      <a class="card tight" data-go="failed"><p class="card-title">Livraison ratée ?</p></a>`,
    actions: `<a class="btn" data-go="delivered">Voir la réception</a>`,
  },

  'call': {
    node: '5:7003', title: 'Joindre ton livreur', nav: 'home',
    html: `
      <a class="back b fs16" style="gap:8px" data-go="tracking"><img class="icon" src="assets/icons/menagere/arrow-left.svg" alt="">Retour</a>
      <h1 class="h1">Joindre ton livreur</h1>
      <p class="h2" data-toast="Appel simulé vers Moussa">Moussa • +225 05 02 03 04 05</p>
      <p class="p">Pour ta commande n°1042. Cette démonstration n’effectue pas d’appel réel.</p>`,
    actions: `<a class="btn" data-go="tracking">Retour au suivi</a>`,
  },

  'delivered': {
    node: '5:7042', title: 'Bien reçu, Awa ?', nav: 'orders',
    html: `
      <a class="back b fs16" style="gap:8px" data-go="orders"><img class="icon" src="assets/icons/menagere/arrow-left.svg" alt="">Retour</a>
      <h1 class="h1">Bien reçu, Awa ?</h1>
      <span class="badge deep">Livrée</span>
      <p class="h2">Commande n°1042 • 7 500 F</p>
      <p class="p">Livrée à 9 h 10 • Moussa • Cocody</p>
      <a class="card tight" data-go="receipt"><p class="card-title">Ton reçu détaillé</p></a>
      <a class="card tight" data-go="rating"><p class="card-title">Noter la livraison</p><p class="card-text">5 étoiles et un petit mot</p></a>
      <a class="card tight" data-go="problem"><p class="card-title">Un problème avec les produits ?</p></a>`,
    actions: `<a class="btn" data-go="rating">Donner mon avis</a>`,
  },
});
