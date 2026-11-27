/* 04 · Préparateur au marché — connexion, achats par vendeuse, remplacements, paniers, remise */
MP.add('preparateur', {
  /* Connexion */
  '01-login': {
    node: '5:1035', title: 'Connexion terrain', nav: false,
    html: `
      <p class="lead">Téléphone validé par SMS. Accès réservé au préparateur du marché.</p>
      <div class="field">
        <label for="pf-phone">Numéro de téléphone</label>
        <input id="pf-phone" class="input" type="tel" inputmode="tel" value="+228 90 12 34 56" style="font-size:18px">
      </div>`,
    actions: `<a class="btn" data-go="02-sms">Recevoir le code</a>`,
  },
  '02-sms': {
    node: '5:1082', title: 'Vérifier mon numéro', back: { go: '01-login', label: 'Retour' }, nav: false,
    html: `
      <p class="lead">Code envoyé au +228 90 12 34 56. Exemple de démonstration : 246810.</p>
      <div class="field">
        <label for="pf-sms">Code SMS · 6 chiffres</label>
        <input id="pf-sms" class="input" inputmode="numeric" maxlength="6" value="246810" style="font-size:18px">
      </div>
      <a class="btn secondary" data-go="02-sms-resent">Renvoyer le code</a>`,
    actions: `<a class="btn" data-go="03-slot">Valider le numéro</a>`,
  },
  '03-slot': {
    node: '5:1131', title: 'Mon créneau', back: { go: '20-account', label: 'Retour' }, nav: 'slot',
    html: `
      <p class="lead">Jeudi 26 novembre · Marché de Gbossimé</p>
      <div class="fcard">
        <p class="fcard-title">12 paniers à préparer</p>
        <p class="fcard-text">Remise à 11:30<br>Créneau 08:00–11:30</p>
        <span class="badge orange">En préparation</span>
      </div>
      <div class="fcard">
        <p class="fcard-title">60 000 F CFA</p>
        <p class="fcard-text">Avance reçue · dépenses prévues 54 000 F CFA</p>
        <span class="badge dark">Reçue</span>
      </div>
      <div class="fcard">
        <p class="fcard-title">Compte validé</p>
        <p class="fcard-text">Tu peux acheter et préparer les paniers de ce créneau.</p>
      </div>`,
    actions: `<a class="btn" data-go="04-shops">Voir mes achats</a>`,
  },

  /* Achats par vendeuse */
  '04-shops': {
    node: '5:1187', title: 'Achats par vendeuse', back: { go: '03-slot', label: 'Retour' }, nav: 'shops',
    html: `
      <p class="lead">Quantités regroupées pour les 12 paniers.</p>
      <a class="fcard" data-go="05-vendor">
        <img class="photo" src="assets/img/visuels/PHO-03.jpg" alt="Tomates fraîches" style="height:100px;border-radius:12px">
        <p class="fcard-title">Mama Awa · Légumes</p>
        <p class="fcard-text">Tomates 6 kg · Oignons 3 kg<br>Prévision : 9 000 F CFA</p>
        <span class="badge orange">En préparation</span>
      </a>
      <a class="fcard" data-go="08-missing">
        <img class="photo" src="assets/img/visuels/SCR-08.jpg" alt="Poisson frais" style="height:100px;border-radius:12px" loading="lazy">
        <p class="fcard-title">Mama Adjo · Poisson</p>
        <p class="fcard-text">Poisson frais 6 kg<br>Prévision : 18 000 F CFA</p>
        <span class="badge dark">Reçue</span>
      </a>
      <a class="fcard" data-go="06-rice">
        <img class="photo" src="assets/img/visuels/PHO-11.jpg" alt="Sacs de riz" style="height:100px;border-radius:12px">
        <p class="fcard-title">Mama Esi · Céréales</p>
        <p class="fcard-text">Riz 12 kg · 15 000 F CFA</p>
        <span class="badge dark">Reçue</span>
      </a>
      <a class="btn secondary" data-go="states-shops">États de la liste</a>`,
    actions: `<a class="btn" data-go="05-vendor">Commencer les achats</a>`,
  },
  '05-vendor': {
    node: '5:1249', title: 'Chez Mama Awa', back: { go: '04-shops', label: 'Retour' }, nav: 'shops',
    html: `
      <p class="lead">Légumes · Total prévu 9 000 F CFA</p>
      <a class="fcard" data-go="06-purchase">
        <img class="photo" src="assets/img/visuels/PHO-03.jpg" alt="Tomates fraîches" style="height:100px;border-radius:12px">
        <p class="fcard-title">☑ Tomates · 6 kg</p>
        <p class="fcard-text">6 × 1 000 = 6 000 F CFA<br>Quantité achetée : 6 kg</p>
        <span class="badge green">Prête</span>
      </a>
      <a class="fcard" data-go="06-onions">
        <img class="photo" src="assets/img/visuels/SCR-10.jpg" alt="Oignons en filet" style="height:100px;border-radius:12px" loading="lazy">
        <p class="fcard-title">☐ Oignons · 3 kg</p>
        <p class="fcard-text">3 × 1 000 = 3 000 F CFA<br>Toucher pour saisir l’achat</p>
        <span class="badge orange">En préparation</span>
      </a>
      <a class="btn secondary" data-go="08-missing">Produit introuvable</a>
      <a class="btn secondary" data-go="states-vendor">États de la liste</a>`,
    actions: `<a class="btn" data-go="06-onions">Saisir un achat</a>`,
  },
  '06-purchase': {
    node: '5:1305', title: 'Enregistrer l’achat', back: { go: '05-vendor', label: 'Retour' }, nav: 'shops',
    html: `
      <p class="lead">Tomates · Mama Awa · 6 kg</p>
      <div class="field">
        <label for="pf-qty">Quantité réellement achetée</label>
        <input id="pf-qty" class="input" value="6 kg" style="font-size:18px">
      </div>
      <div class="field">
        <label for="pf-price">Prix total réellement payé</label>
        <input id="pf-price" class="input" value="6 000 F CFA" style="font-size:18px">
      </div>
      <div class="fcard">
        <p class="fcard-title">Justificatif requis</p>
        <p class="fcard-text">Ajouter une photo du ticket OU des tomates avant d’enregistrer.</p>
      </div>
      <a class="btn secondary" data-go="07-proof">Ajouter photo justificative</a>`,
  },
  '07-proof': {
    node: '5:1359', title: 'Photo ajoutée', back: { go: '06-purchase', label: 'Retour' }, nav: 'slot',
    html: `
      <p class="lead">Achat de tomates · justificatif de démonstration</p>
      <div class="fcard">
        <img class="photo" src="assets/img/visuels/PHO-10.jpg" alt="Photo des tomates achetées" style="height:100px;border-radius:12px">
        <p class="fcard-title">tomates_2611.jpg</p>
        <p class="fcard-text">Photo de marchandise sélectionnée<br>6 kg · 6 000 F CFA</p>
      </div>
      <a class="btn secondary" data-toast="Choisis une autre photo">Changer la photo</a>`,
    actions: `<a class="btn" data-go="05-vendor">Enregistrer l’achat</a>`,
  },

  /* Remplacements */
  '08-missing': {
    node: '5:1408', title: 'Proposer un remplacement', back: { go: '05-vendor', label: 'Retour' }, nav: 'shops',
    html: `
      <p class="lead">Poisson frais du panier A01 introuvable chez Mama Adjo. Ne pas remplacer sans accord.</p>
      <div class="field">
        <label for="pf-repl">Produit de remplacement</label>
        <input id="pf-repl" class="input" value="Poisson fumé · 0,5 kg" style="font-size:18px">
      </div>
      <div class="field">
        <label for="pf-repl-price">Prix proposé</label>
        <input id="pf-repl-price" class="input" value="1 800 F CFA" style="font-size:18px">
      </div>
      <div class="fcard">
        <p class="fcard-title">Budget panier : 5 000 F CFA</p>
        <p class="fcard-text">Nouveau total : 4 800 F CFA<br>Marge restante : 200 F CFA</p>
      </div>`,
    actions: `<a class="btn" data-go="09-wait">Envoyer pour accord</a>`,
  },
  '09-wait': {
    node: '5:1462', title: 'Attendre l’accord', back: { go: '08-missing', label: 'Retour' }, nav: 'shops',
    html: `
      <p class="lead">La ménagère doit valider ce remplacement.</p>
      <div class="fcard">
        <p class="fcard-title">Poisson fumé · 1 800 F CFA</p>
        <p class="fcard-text">Ne pas acheter pendant l’attente.<br>Demande envoyée à 09:15.</p>
        <span class="badge orange">À confirmer</span>
      </div>
      <a class="btn secondary" data-go="10-accepted">Démo : accord reçu</a>
      <a class="btn secondary" data-go="11-refused">Démo : refus reçu</a>`,
    actions: `<a class="btn" data-go="04-shops">Revenir aux achats</a>`,
  },
  '10-accepted': {
    node: '5:1514', title: 'Remplacement accepté', back: { go: '09-wait', label: 'Retour' }, nav: 'shops',
    html: `
      <p class="lead">Accord reçu à 09:18</p>
      <div class="fcard">
        <p class="fcard-title">Acheter le poisson fumé</p>
        <p class="fcard-text">0,5 kg · 1 800 F CFA<br>Total panier : 4 800 F CFA</p>
        <span class="badge green">Prête</span>
      </div>`,
    actions: `<a class="btn" data-go="06-fish">Continuer la préparation</a>`,
  },
  '11-refused': {
    node: '5:1562', title: 'Remplacement refusé', back: { go: '09-wait', label: 'Retour' }, nav: 'shops',
    html: `
      <p class="lead">Ne pas acheter le poisson fumé.</p>
      <div class="fcard">
        <p class="fcard-title">Proposer une autre option</p>
        <p class="fcard-text">Aucun montant débité. Le panier reste à confirmer jusqu’à un nouvel accord.</p>
        <span class="badge orange">À confirmer</span>
      </div>
      <a class="btn secondary" data-go="08-missing">Autre remplacement</a>`,
    actions: `<a class="btn" data-go="05-vendor">Revenir à la vendeuse</a>`,
  },

  /* Paniers */
  '12-baskets': {
    node: '5:1612', title: 'Composer les paniers', back: { go: '03-slot', label: 'Retour' }, nav: 'baskets',
    html: `
      <p class="lead">12 paniers · vérifier chaque contenu</p>
      <a class="fcard" data-go="13-basket">
        <img class="photo" src="assets/img/visuels/PHO-02.jpg" alt="Panier de légumes au marché" style="height:100px;border-radius:12px">
        <p class="fcard-title">Panier A01 · Abla</p>
        <p class="fcard-text">Budget 5 000 · total 4 800 F CFA</p>
        <span class="badge orange">En préparation</span>
      </a>
      <div class="fcard">
        <p class="fcard-title">11 autres paniers</p>
        <p class="fcard-text">9 en préparation · 2 prêts<br>Exemple détaillé A01 ci-dessous.</p>
        <span class="badge green">Prête</span>
      </div>
      <a class="btn secondary" data-go="states-baskets">États de la liste</a>`,
    actions: `<a class="btn" data-go="13-basket">Ouvrir le panier A01</a>`,
  },
  '13-basket': {
    node: '5:1668', title: 'Panier A01 · Abla', back: { go: '12-baskets', label: 'Retour' }, nav: 'baskets',
    html: `
      <p class="lead">Budget maximum : 5 000 F CFA</p>
      <div class="fcard">
        <p class="fcard-title">4 800 F CFA</p>
        <p class="fcard-text">Total réel · reste 200 F CFA<br>Écart au budget : −200 F CFA</p>
        <span class="badge orange">En préparation</span>
      </div>
      <div class="fcard">
        <p class="fcard-title">Contenu vérifié</p>
        <p class="fcard-text">Riz 1 kg : 1 500<br>Tomates 0,5 kg : 500<br>Oignons 0,3 kg : 300<br>Poisson fumé 0,5 kg : 1 800<br>Huile 0,5 L : 700 F CFA</p>
      </div>
      <a class="btn secondary" data-go="14-overbudget">Voir un dépassement</a>`,
    actions: `<a class="btn" data-go="15-ready">Marquer le panier prêt</a>`,
  },
  '14-overbudget': {
    node: '5:1721', title: 'Budget dépassé', back: { go: '13-basket', label: 'Retour' }, nav: 'slot',
    html: `
      <p class="lead">Panier A01 · ne pas finaliser</p>
      <div class="fcard">
        <p class="fcard-title">5 300 / 5 000 F CFA</p>
        <p class="fcard-text">Dépassement : +300 F CFA<br>Poisson proposé : 2 300 au lieu de 1 800.</p>
        <span class="badge orange">À confirmer</span>
      </div>
      <div class="fcard">
        <p class="fcard-title">Marche à suivre</p>
        <p class="fcard-text">Réduire ou remplacer un article. Demander l’accord de la ménagère avant tout achat supplémentaire.</p>
      </div>`,
    actions: `<a class="btn" data-go="08-missing">Corriger le remplacement</a>`,
  },
  '15-ready': {
    node: '5:1772', title: 'Panier prêt', back: { go: '12-baskets', label: 'Retour' }, nav: 'baskets',
    html: `
      <p class="lead">A01 · Abla · scellé et étiqueté</p>
      <div class="fcard">
        <img class="photo" src="assets/img/visuels/PHO-15.jpg" alt="Panier scellé et étiqueté" style="height:100px;border-radius:12px">
        <p class="fcard-title">Remise à 11:30</p>
        <p class="fcard-text">Point marché · 1 panier<br>Contrôler le code du livreur avant remise.</p>
        <span class="badge green">Prête</span>
      </div>`,
    actions: `<a class="btn" data-go="16-code">Saisir le code collecte</a>`,
  },

  /* Remise au livreur */
  '16-code': {
    node: '5:1821', title: 'Code du livreur', back: { go: '15-ready', label: 'Retour' }, nav: 'baskets',
    html: `
      <p class="lead">Demander le code affiché au livreur assigné.</p>
      <div class="field">
        <label for="pf-pickup">Code collecte · 6 chiffres</label>
        <input id="pf-pickup" class="input" inputmode="numeric" maxlength="6" value="583204" style="font-size:18px">
      </div>
      <div class="fcard">
        <p class="fcard-title">Livraison assignée</p>
        <p class="fcard-text">Kodjo · 1 panier A01<br>Aucune remise à une autre personne.</p>
      </div>
      <a class="btn secondary" data-go="17-code-error">Démo : code incorrect</a>`,
    actions: `<a class="btn" data-go="18-handed">Vérifier et remettre</a>`,
  },
  '17-code-error': {
    node: '5:1873', title: 'Code incorrect', back: { go: '15-ready', label: 'Retour' }, nav: 'baskets',
    html: `
      <p class="lead">Le panier n’a pas été remis.</p>
      <div class="fcard">
        <p class="fcard-title">Vérifier les 6 chiffres</p>
        <p class="fcard-text">Demander au livreur de rouvrir sa collecte. Ne pas communiquer le panier tant que le code ne correspond pas.</p>
      </div>`,
    actions: `<a class="btn" data-go="16-code">Réessayer le code</a>`,
  },
  '18-handed': {
    node: '5:1919', title: 'Panier remis', back: { go: '12-baskets', label: 'Retour' }, nav: 'baskets',
    html: `
      <p class="lead">A01 remis à Kodjo · 11:28</p>
      <div class="fcard">
        <p class="fcard-title">Remise confirmée</p>
        <p class="fcard-text">Code vérifié : 583204<br>Le livreur prend la suite.</p>
        <span class="badge green">En route</span>
      </div>`,
    actions: `<a class="btn" data-go="19-summary">Voir le récapitulatif</a>`,
  },
  '19-summary': {
    node: '5:1967', title: 'Récap du créneau', back: { go: '18-handed', label: 'Retour' }, nav: 'slot',
    html: `
      <p class="lead">26 novembre · terminé à 11:30</p>
      <div class="fcard">
        <p class="fcard-title">12 / 12 paniers remis</p>
        <p class="fcard-text">Aucun panier restant au marché.</p>
        <span class="badge deep">Livrée</span>
      </div>
      <div class="fcard">
        <p class="fcard-title">54 000 F CFA dépensés</p>
        <p class="fcard-text">Avance : 60 000 F CFA<br>Solde à restituer : 6 000 F CFA<br>12 justificatifs enregistrés</p>
      </div>
      <a class="btn secondary" data-go="states-summary">États de la liste</a>`,
    actions: `<a class="btn" data-go="03-slot">Revenir au créneau</a>`,
  },

  /* Compte et aide */
  '20-account': {
    node: '5:2020', title: 'Mon compte', back: { go: '03-slot', label: 'Retour' }, nav: 'account',
    html: `
      <p class="lead">Préparateur marché · Kodjo</p>
      <div class="fcard">
        <p class="fcard-title">Compte validé</p>
        <p class="fcard-text">+228 90 12 34 56<br>Marché de Gbossimé<br>Achats et paniers du créneau assigné uniquement.</p>
        <span class="badge green">Prête</span>
      </div>
      <a class="btn secondary" data-go="22-help">Aide et assistance</a>
      <a class="btn secondary" data-go="01-login">Se déconnecter</a>`,
  },
  '22-help': {
    node: '5:2119', title: 'Besoin d’aide ?', back: { go: '20-account', label: 'Retour' }, nav: 'account',
    html: `
      <p class="lead">Assistance terrain · 07:00–18:00</p>
      <div class="fcard">
        <p class="fcard-title">Un achat bloque ?</p>
        <p class="fcard-text">Ne pas dépasser le budget sans accord. Garder les tickets. Ne jamais partager un code SMS.</p>
      </div>
      <a class="btn secondary" data-go="call-support">Appeler l’assistance</a>`,
    actions: `<a class="btn" data-go="20-account">Revenir au compte</a>`,
  },
});

/* États de listes (vide / chargement / hors connexion / erreur) — même gabarit pour chaque liste */
(function () {
  const lead = (t) => `<p class="fs18" style="line-height:1.4;width:100%">${t}</p>`;
  const box = (title, ill, lines) => `
      <div class="card" style="padding:20px;gap:12px;min-height:340px">
        <p class="h2" style="line-height:28px">${title}</p>
        <div class="row" style="background:var(--vert-pale);border-radius:12px;padding:12px 16px;min-height:72px;width:100%;overflow:hidden">${ill}</div>
        ${lines}
      </div>`;
  const mark = (bg, color, txt, label, bar) => `
          <div class="fs24 b" style="width:48px;height:48px;flex:none;border-radius:12px;background:${bg};color:${color};display:flex;align-items:center;justify-content:center;line-height:36px">${txt}</div>
          <div class="stack-4" style="gap:6px;width:168px"><p class="small" style="line-height:22px">${label}</p><i style="display:block;height:5px;width:140px;border-radius:2px;background:${bar}"></i></div>`;
  const sm = (t) => `<p class="small" style="line-height:22px">${t}</p>`;

  const idx = (node, ctx, list, base, nav) => ({
    node, title: list.title, back: { go: list.go, label: 'Retour' }, nav,
    html: `
      ${lead('Contexte : ' + ctx)}
      ${lead('Choisir une situation simulée. Chaque vue revient à cette liste.')}
      <a class="btn secondary" data-go="state-${base}-empty">Vide</a>
      <a class="btn secondary" data-go="state-${base}-loading">Chargement</a>
      <a class="btn secondary" data-go="state-${base}-offline">Hors connexion</a>
      <a class="btn secondary" data-go="state-${base}-error">Erreur</a>`,
    actions: `<a class="btn" data-go="${list.go}">Retour à la liste</a>`,
  });
  const empty = (node, ctx, list, nav, foot) => ({
    node, title: list.title, back: { go: list.go, label: 'Retour' }, nav,
    html: `
      ${lead('Contexte : ' + ctx)}
      ${box('Aucun élément', mark('#fff', 'var(--nuit)', '0', 'Liste vide', 'var(--vert)'),
        sm('La liste est vide. Reviens au prochain créneau.') + sm('Liste vide'))}
      ${lead(foot)}`,
    actions: `<a class="btn" data-go="${list.go}">Retour à la liste</a>`,
  });
  const loading = (node, ctx, list, nav, foot) => ({
    node, title: list.title, back: { go: list.go, label: 'Retour' }, nav,
    html: `
      ${lead('Contexte : ' + ctx)}
      ${box('Chargement en cours', `
          <div class="stack-8" style="width:244px">
            <i class="skeleton" style="display:block;height:8px;width:210px;border-radius:4px"></i>
            <i class="skeleton" style="display:block;height:8px;width:160px;border-radius:4px"></i>
            <i class="skeleton" style="display:block;height:8px;width:190px;border-radius:4px"></i>
          </div>`,
        sm('Nous préparons ta liste. Encore un instant.') + sm('Chargement'))}
      ${lead(foot)}`,
    actions: `<a class="btn" data-go="${list.go}">Retour à la liste</a>`,
  });
  const offline = (node, ctx, list, nav, foot) => ({
    node, title: list.title, back: { go: list.go, label: 'Retour' }, nav,
    html: `
      ${lead('Contexte : ' + ctx)}
      ${box('Hors connexion', mark('var(--mangue)', 'var(--nuit)', '2', 'Actions en attente', 'var(--vert)'),
        sm('Hors connexion. Se reconnecter avant toute nouvelle action.') + sm('Hors connexion'))}
      ${lead(foot)}`,
    actions: `<a class="btn" data-go="${list.go}">Réessayer</a>`,
  });
  const error = (node, ctx, list, nav, foot) => ({
    node, title: list.title, back: { go: list.go, label: 'Retour' }, nav,
    html: `
      ${lead('Contexte : ' + ctx)}
      ${box('Un souci est survenu', mark('#c0392b', '#fff', '!', 'Liste indisponible', '#c0392b'),
        sm('Impossible de charger la liste. Réessaie dans un instant.') +
        `<a class="btn" data-go="${list.go}">Réessayer</a>` + sm('Erreur de chargement'))}
      ${lead(foot)}`,
    actions: `<a class="btn" data-go="${list.go}">Réessayer</a>`,
  });

  const shops = { go: '04-shops', title: 'Achats par vendeuse' };
  const offFoot = 'Garder colis et justificatifs. Rétablir le réseau, puis réessayer cette liste.';
  const errFoot = 'Réessayer. Si le problème persiste, contacter l’assistance terrain.';

  MP.add('preparateur', {
    /* Achats par vendeuse */
    'states-shops': idx('5:15280', 'Achats par vendeuse', shops, 'shops', 'shops'),
    'state-shops-empty': empty('5:15344', 'Achats par vendeuse', shops, 'shops',
      'Aucun élément dans achats par vendeuse. Vérifie le créneau assigné ou contacte l’aide.'),
    'state-shops-loading': loading('5:15410', 'Achats par vendeuse', shops, 'shops',
      'Chargement : achats par vendeuse. Revenir à la liste exemple ci-dessous.'),
    'state-shops-offline': offline('5:15475', 'Achats par vendeuse', shops, 'shops', offFoot),
    'state-shops-error': error('5:15541', 'Achats par vendeuse', shops, 'shops', errFoot),
  });

  const vendor = { go: '05-vendor', title: 'Articles de Mama Awa' };
  MP.add('preparateur', {
    /* Articles de Mama Awa */
    'states-vendor': idx('5:15609', 'Articles de Mama Awa', vendor, 'vendor', 'shops'),
    'state-vendor-empty': empty('5:15673', 'Articles de Mama Awa', vendor, 'shops',
      'Aucun élément dans articles de mama awa. Vérifie le créneau assigné ou contacte l’aide.'),
    'state-vendor-loading': loading('5:15739', 'Articles de Mama Awa', vendor, 'shops',
      'Chargement : articles de mama awa. Revenir à la liste exemple ci-dessous.'),
    'state-vendor-offline': offline('5:15804', 'Articles de Mama Awa', vendor, 'shops', offFoot),
    'state-vendor-error': error('5:15870', 'Articles de Mama Awa', vendor, 'shops', errFoot),
  });

  const baskets = { go: '12-baskets', title: 'Paniers du créneau' };
  MP.add('preparateur', {
    /* Paniers du créneau */
    'states-baskets': idx('5:15938', 'Paniers du créneau', baskets, 'baskets', 'baskets'),
    'state-baskets-empty': empty('5:16002', 'Paniers du créneau', baskets, 'baskets',
      'Aucun élément dans paniers du créneau. Vérifie le créneau assigné ou contacte l’aide.'),
    'state-baskets-loading': loading('5:16068', 'Paniers du créneau', baskets, 'baskets',
      'Chargement : paniers du créneau. Revenir à la liste exemple ci-dessous.'),
    'state-baskets-offline': offline('5:16133', 'Paniers du créneau', baskets, 'baskets', offFoot),
    'state-baskets-error': error('5:16199', 'Paniers du créneau', baskets, 'baskets', errFoot),
  });

  const summary = { go: '19-summary', title: 'Récapitulatif' };
  MP.add('preparateur', {
    /* Récapitulatif */
    'states-summary': idx('5:16267', 'Récapitulatif', summary, 'summary', 'slot'),
    'state-summary-empty': empty('5:16331', 'Récapitulatif', summary, 'slot',
      'Aucun élément dans récapitulatif. Vérifie le créneau assigné ou contacte l’aide.'),
    'state-summary-loading': loading('5:16397', 'Récapitulatif', summary, 'slot',
      'Chargement : récapitulatif. Revenir à la liste exemple ci-dessous.'),
    'state-summary-offline': offline('5:16462', 'Récapitulatif', summary, 'slot', offFoot),
    'state-summary-error': error('5:16528', 'Récapitulatif', summary, 'slot', errFoot),
  });
})();

/* Variantes d’achat (riz, poisson, oignons), SMS renvoyé, appel assistance */
MP.add('preparateur', {
  '06-rice': {
    node: '5:30136', title: 'Enregistrer l’achat', back: { go: '04-shops', label: 'Retour' }, nav: 'shops',
    html: `
      <p class="lead">Riz · Mama Esi · 12 kg</p>
      <div class="field">
        <label for="pf-rice-qty">Quantité réellement achetée</label>
        <input id="pf-rice-qty" class="input" value="12 kg" style="font-size:18px">
      </div>
      <div class="field">
        <label for="pf-rice-price">Prix total réellement payé</label>
        <input id="pf-rice-price" class="input" value="15 000 F CFA" style="font-size:18px">
      </div>
      <div class="fcard">
        <p class="fcard-title">Justificatif requis</p>
        <p class="fcard-text">Ajouter une photo du ticket OU de la marchandise avant d’enregistrer.</p>
      </div>
      <a class="btn secondary" data-go="07-rice">Ajouter photo justificative</a>`,
  },
  '07-rice': {
    node: '5:30190', title: 'Photo ajoutée', back: { go: '06-rice', label: 'Retour' }, nav: 'shops',
    html: `
      <p class="lead">Justificatif d’achat de démonstration</p>
      <div class="fcard">
        <p class="fcard-title">riz_2611.jpg</p>
        <p class="fcard-text">12 kg · 15 000 F CFA</p>
      </div>
      <a class="btn secondary" data-toast="Choisis une autre photo">Changer la photo</a>`,
    actions: `<a class="btn" data-go="04-shops">Enregistrer l’achat</a>`,
  },
  '06-fish': {
    node: '5:30239', title: 'Enregistrer l’achat', back: { go: '10-accepted', label: 'Retour' }, nav: 'shops',
    html: `
      <p class="lead">Poisson fumé validé · Mama Adjo</p>
      <div class="field">
        <label for="pf-fish-qty">Quantité réellement achetée</label>
        <input id="pf-fish-qty" class="input" value="0,5 kg" style="font-size:18px">
      </div>
      <div class="field">
        <label for="pf-fish-price">Prix total réellement payé</label>
        <input id="pf-fish-price" class="input" value="1 800 F CFA" style="font-size:18px">
      </div>
      <div class="fcard">
        <p class="fcard-title">Justificatif requis</p>
        <p class="fcard-text">Ajouter une photo du ticket OU de la marchandise avant d’enregistrer.</p>
      </div>
      <a class="btn secondary" data-go="07-fish">Ajouter photo justificative</a>`,
  },
  '07-fish': {
    node: '5:30293', title: 'Photo ajoutée', back: { go: '06-fish', label: 'Retour' }, nav: 'shops',
    html: `
      <p class="lead">Justificatif d’achat de démonstration</p>
      <div class="fcard">
        <img class="photo" src="assets/img/visuels/PHO-13.jpg" alt="Ticket d’achat : poisson" style="height:180px;border-radius:12px;object-fit:cover;object-position:center 30%" loading="lazy">
        <p class="fcard-title">ticket_poisson_2611.jpg</p>
        <p class="fcard-text">0,5 kg · 1 800 F CFA<br>Fichier ticket de démonstration sélectionné.</p>
      </div>
      <a class="btn secondary" data-toast="Choisis une autre photo">Changer la photo</a>`,
    actions: `<a class="btn" data-go="12-baskets">Enregistrer l’achat</a>`,
  },
  '02-sms-resent': {
    node: '5:37909', title: 'Nouveau code envoyé', back: { go: '01-login', label: 'Retour' }, nav: false,
    html: `
      <p class="lead">Un nouveau code de démonstration a été envoyé. Utilise le dernier code ci-dessous.</p>
      <div class="field">
        <label for="pf-sms2">Code SMS · 6 chiffres</label>
        <input id="pf-sms2" class="input" inputmode="numeric" maxlength="6" value="246810" style="font-size:18px">
      </div>
      <a class="btn secondary" data-toast="Nouveau code envoyé">Renvoyer le code</a>`,
    actions: `<a class="btn" data-go="03-slot">Valider le numéro</a>`,
  },
  'call-support': {
    node: '5:56003', title: 'Aperçu de l’appel', back: { go: '22-help', label: 'Retour' }, nav: 'account',
    html: `
      <p class="lead">Simulation uniquement. Aucun appel réel lancé.</p>
      <div class="fcard">
        <p class="fcard-title">Assistance terrain</p>
        <p class="fcard-text">Numéro d’exemple : +228 90 00 00 00<br>Dans le service réel, le téléphone s’ouvre uniquement pour le contact assigné.</p>
      </div>`,
    actions: `<a class="btn" data-go="22-help">Retour</a>`,
  },
  '06-onions': {
    node: '5:68986', title: 'Enregistrer l’achat', back: { go: '04-shops', label: 'Retour' }, nav: 'shops',
    html: `
      <p class="lead">Oignons · Mama Awa · 3 kg</p>
      <div class="field">
        <label for="pf-onion-qty">Quantité réellement achetée</label>
        <input id="pf-onion-qty" class="input" value="3 kg" style="font-size:18px">
      </div>
      <div class="field">
        <label for="pf-onion-price">Prix total réellement payé</label>
        <input id="pf-onion-price" class="input" value="3 000 F CFA" style="font-size:18px">
      </div>
      <div class="fcard">
        <p class="fcard-title">Justificatif requis</p>
        <p class="fcard-text">Ajouter une photo du ticket OU de la marchandise avant d’enregistrer.</p>
      </div>
      <a class="btn secondary" data-go="07-onions">Ajouter photo justificative</a>`,
  },
  '07-onions': {
    node: '5:69040', title: 'Photo ajoutée', back: { go: '06-onions', label: 'Retour' }, nav: 'shops',
    html: `
      <p class="lead">Justificatif d’achat de démonstration</p>
      <div class="fcard">
        <img class="photo" src="assets/img/visuels/PHO-12.jpg" alt="Ticket d’achat : oignons" style="height:180px;border-radius:12px;object-fit:cover;object-position:center 30%" loading="lazy">
        <p class="fcard-title">ticket_oignons_2611.jpg</p>
        <p class="fcard-text">3 kg · 3 000 F CFA<br>Fichier ticket de démonstration sélectionné.</p>
      </div>
      <a class="btn secondary" data-toast="Choisis une autre photo">Changer la photo</a>`,
    actions: `<a class="btn" data-go="05-vendor">Enregistrer l’achat</a>`,
  },
});
