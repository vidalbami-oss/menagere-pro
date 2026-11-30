/* 05 · Livreur — inscription, documents, tournée, collecte, remise PIN, échecs, gains */

/* Carte « PIN saisi » + clavier PIN (Figma « Clavier PIN », touches @pin:…) */
const LIV_PIN_PAD = (id, value) => `
      <div class="fcard" style="gap:4px;padding:12px 16px">
        <label for="${id}" class="sb t-deep fs14">PIN saisi</label>
        <input id="${id}" inputmode="numeric" maxlength="4" value="${value}" style="width:100%;border:0;outline:none;padding:0;background:transparent;font-size:24px;font-weight:700;line-height:1.4">
      </div>
      <div style="display:grid;grid-template-columns:repeat(3,100px);gap:8px 10px;width:100%"
        data-pin-for="${id}">
        ${['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((k) => `<button type="button" data-k="${k}" style="height:56px;border-radius:12px;border:1px solid var(--bordure);background:#fff;font-size:24px;font-weight:600;color:var(--vert-profond);cursor:pointer">${k}</button>`).join('')}
        <button type="button" data-k="c" style="height:56px;border-radius:12px;border:1px solid var(--bordure);background:#fff;font-size:16px;font-weight:600;color:var(--vert-profond);cursor:pointer">Effacer</button>
        <button type="button" data-k="0" style="height:56px;border-radius:12px;border:1px solid var(--bordure);background:#fff;font-size:24px;font-weight:600;color:var(--vert-profond);cursor:pointer">0</button>
      </div>`;
// clavier PIN : écouteur délégué (pas de onclick en ligne, compatible avec la politique de sécurité du site)
if (typeof document !== 'undefined') document.addEventListener('click', (e) => {
  const pad = e.target.closest('[data-pin-for]'), b = pad && e.target.closest('button[data-k]'); if (!b) return;
  const i = document.getElementById(pad.dataset.pinFor); if (!i) return;
  const k = b.dataset.k; i.value = k === 'c' ? '' : (i.value === '0' ? '' : i.value + k).slice(0, 4) || k;
});
MP.add('livreur', {
  /* Inscription & documents */
  '01-phone': {
    node: '5:8659', title: 'Devenir livreur', nav: false,
    html: `
      <p class="lead">Créer un compte. Les documents doivent être validés avant toute tournée.</p>
      <img class="photo" src="assets/img/visuels/livreur-vite-frais.png" alt="Livreur à moto au marché" style="height:260px;border-radius:16px;object-position:center top" loading="lazy">
      <div class="field"><label for="l-phone">Numéro de téléphone</label><input id="l-phone" class="input" style="font-size:18px" type="tel" value="+228 91 23 45 67"></div>
      <div class="fcard">
        <p class="fcard-title">Collectes assignées</p>
        <p class="fcard-text">Grossiste ou boutique. Aucun accès aux clients non assignés.</p>
      </div>`,
    actions: `<a class="btn" data-go="02-sms">Recevoir le code SMS</a>`,
  },

  '02-sms': {
    node: '5:8729', title: 'Confirmer le numéro', back: { go: '01-phone', label: 'Retour' }, nav: false,
    html: `
      <p class="lead">SMS au +228 91 23 45 67. Démonstration sans envoi réel.</p>
      <div class="field"><label for="l-sms">Code SMS · 6 chiffres</label><input id="l-sms" class="input" style="font-size:18px" inputmode="numeric" maxlength="6" value="135790"></div>
      <a class="btn secondary" data-go="02-sms-resent">Renvoyer le SMS</a>`,
    actions: `<a class="btn" data-go="03-id">Valider mon numéro</a>`,
  },

  '03-id': {
    node: '5:8798', title: 'Pièce d’identité', back: { go: '02-sms', label: 'Retour' }, nav: false,
    html: `
      <p class="lead">Étape 1 sur 3 · numéro vérifié</p>
      <div class="fcard">
        <p class="fcard-title">Aucun fichier ajouté</p>
        <p class="fcard-text">Importer une photo lisible du document entier. Aucune vraie identité affichée.</p>
      </div>
      <a class="btn secondary" data-go="04-id-ready">Importer la pièce d’identité</a>`,
  },

  '04-id-ready': {
    node: '5:8866', title: 'Pièce ajoutée', back: { go: '03-id', label: 'Retour' }, nav: false,
    html: `
      <p class="lead">Étape 1 sur 3 · fichier simulé</p>
      <div class="fcard">
        <p class="fcard-title">identite_demo.jpg</p>
        <p class="fcard-text">Fichier sélectionné, prêt à transmettre. Aucune pièce réelle dans ce prototype.</p>
        <span class="badge dark">Reçue</span>
      </div>
      <a class="btn secondary" data-go="03-id">Remplacer le fichier</a>`,
    actions: `<a class="btn" data-go="05-license">Continuer vers le permis</a>`,
  },

  '05-license': {
    node: '5:8936', title: 'Permis de conduire', back: { go: '04-id-ready', label: 'Retour' }, nav: false,
    html: `
      <p class="lead">Étape 2 sur 3</p>
      <div class="fcard">
        <p class="fcard-title">Aucun permis ajouté</p>
        <p class="fcard-text">Importer le permis lisible avec sa date de validité. Contrôle avant activation.</p>
      </div>
      <a class="btn secondary" data-go="06-license-ready">Importer le permis</a>`,
  },

  '06-license-ready': {
    node: '5:9004', title: 'Permis ajouté', back: { go: '05-license', label: 'Retour' }, nav: false,
    html: `
      <p class="lead">Étape 2 sur 3 · fichier simulé</p>
      <div class="fcard">
        <p class="fcard-title">permis_demo.jpg</p>
        <p class="fcard-text">Document de démonstration sélectionné.</p>
        <span class="badge dark">Reçue</span>
      </div>
      <a class="btn secondary" data-go="05-license">Remplacer le permis</a>`,
    actions: `<a class="btn" data-go="07-bike">Continuer vers la moto</a>`,
  },

  '07-bike': {
    node: '5:9074', title: 'Photo de la moto', back: { go: '06-license-ready', label: 'Retour' }, nav: false,
    html: `
      <p class="lead">Étape 3 sur 3</p>
      <div class="fcard">
        <p class="fcard-title">Aucune photo ajoutée</p>
        <p class="fcard-text">Photographier la moto entière et sa plaque lisible. Aucune personne obligatoire.</p>
      </div>
      <a class="btn secondary" data-go="08-bike-ready">Importer la photo moto</a>`,
  },

  '08-bike-ready': {
    node: '5:9142', title: 'Photo moto ajoutée', back: { go: '07-bike', label: 'Retour' }, nav: false,
    html: `
      <p class="lead">Étape 3 sur 3 · fichier simulé</p>
      <div class="fcard">
        <img class="photo" src="assets/img/visuels/MOTO.jpg" alt="Photo de la moto" style="height:150px;border-radius:12px" loading="lazy">
        <p class="fcard-title">moto_demo.jpg</p>
        <p class="fcard-text">Photo sélectionnée pour validation. Aucun vrai document conservé.</p>
        <span class="badge dark">Reçue</span>
      </div>
      <a class="btn secondary" data-go="07-bike">Remplacer la photo</a>`,
    actions: `<a class="btn" data-go="09-pending">Soumettre mon dossier</a>`,
  },

  '09-pending': {
    node: '5:9212', title: 'Validation en cours', back: { go: '08-bike-ready', label: 'Retour' }, nav: false,
    html: `
      <p class="lead">Dossier reçu · 26 novembre à 08:10</p>
      <div class="fcard">
        <p class="fcard-title">Attendre la validation</p>
        <p class="fcard-text">Identité, permis et moto en contrôle. Pas de tournée avant approbation.</p>
        <span class="badge orange">À confirmer</span>
      </div>
      <a class="btn secondary" data-go="10-approved">Démo : dossier validé</a>`,
    actions: `<a class="btn" data-toast="Dossier complet · contrôle en cours">Voir mon dossier</a>`,
  },

  '10-approved': {
    node: '5:9282', title: 'Compte validé', back: { go: '09-pending', label: 'Retour' }, nav: 'tour',
    html: `
      <p class="lead">Identité · permis · moto approuvés</p>
      <div class="fcard">
        <p class="fcard-title">Tu peux commencer</p>
        <p class="fcard-text">Passe disponible pour recevoir une proposition. Seules tes missions assignées sont visibles.</p>
        <span class="badge green">Prête</span>
      </div>`,
    actions: `<a class="btn" data-go="11-home">Aller à l’accueil</a>`,
  },

  /* Accueil */
  '11-home': {
    node: '5:9350', title: 'Bonjour Kodjo', back: { go: '30-account', label: 'Retour' }, nav: 'home',
    html: `
      <p class="lead">Compte validé · tu es indisponible</p>
      <div class="fcard">
        <p class="fcard-title">0 F CFA aujourd’hui</p>
        <p class="fcard-text">Passe disponible pour une nouvelle proposition. Suis ta mission assignée dans l’onglet Tournée.</p>
      </div>
      <a class="btn secondary" data-go="27-earnings">Voir mes gains</a>`,
    actions: `<a class="btn" data-go="12-online">Je suis disponible</a>`,
  },

  '12-online': {
    node: '5:9418', title: 'Tu es disponible', back: { go: '11-home', label: 'Retour' }, nav: 'home',
    html: `
      <p class="lead">Reste près de ton point de départ.</p>
      <div class="fcard">
        <p class="fcard-title">Recherche de tournée</p>
        <p class="fcard-text">Les propositions apparaîtront ici.<br>Gains du jour : 0 F CFA</p>
        <span class="badge green">Prête</span>
      </div>
      <a class="btn secondary" data-go="13-offer">Démo : tournée reçue</a>`,
    actions: `<a class="btn" data-go="11-home">Passer indisponible</a>`,
  },

  /* Tournée */
  '13-offer': {
    node: '5:9488', title: 'Une tournée pour toi', back: { go: '12-online', label: 'Retour' }, nav: 'tour',
    html: `
      <p class="lead">Bè · quartier assigné</p>
      <div class="fcard">
        <p class="fcard-title">1 500 F CFA de gain</p>
        <p class="fcard-text">2 arrêts : 1 collecte + 1 client<br>Départ 11:30 · environ 35 min</p>
        <span class="badge dark">Reçue</span>
      </div>
      <div class="fcard">
        <p class="fcard-title">Collecte grossiste</p>
        <p class="fcard-text">Dépôt Bè → Abla<br>Espèces à encaisser : 4 800 F CFA</p>
      </div>
      <a class="btn secondary" data-go="12-online">Refuser la tournée</a>`,
    actions: `<a class="btn" data-go="14-tour">Accepter la tournée</a>`,
  },

  '14-tour': {
    node: '5:9561', title: 'Ma tournée', back: { go: '12-online', label: 'Retour' }, nav: 'tour',
    html: `
      <p class="lead">Bè · 2 arrêts dans l’ordre</p>
      <a class="fcard" data-go="16-collect">
        <p class="fcard-title">1 · Dépôt Bè</p>
        <p class="fcard-text">Collecte grossiste · 11:30<br>1 colis A01 · code 583204</p>
        <span class="badge green">Prête</span>
      </a>
      <a class="fcard" data-go="18-stop">
        <p class="fcard-title">2 · Abla</p>
        <p class="fcard-text">Livraison · 11:50<br>Portail bleu, près de la pharmacie</p>
        <span class="badge green">En route</span>
      </a>
      <a class="btn secondary" data-go="15-map">Voir la carte schématique</a>
      <a class="btn secondary" data-go="states-tour">États de la liste</a>`,
    actions: `<a class="btn" data-go="16-collect">Aller à la collecte</a>`,
  },

  '15-map': {
    node: '5:9638', title: 'Aperçu du trajet', back: { go: '14-tour', label: 'Retour' }, nav: 'tour',
    html: `
      <p class="lead">Schéma indicatif, pas une carte géographique certifiée.</p>
      <img src="assets/img/schema-indicatif-45bf7a34.svg" width="320" height="190" alt="Schéma du trajet du dépôt Bè jusqu’à Abla">
      <p class="h2 t-deep">1 · Dépôt Bè → 2 · Abla</p>
      <div class="fcard">
        <p class="fcard-title">Trajet estimé · 20 min</p>
        <p class="fcard-text">Confirmer le repère avec Abla. Ce schéma n’utilise pas de GPS réel.</p>
      </div>`,
    actions: `<a class="btn" data-go="18-stop">Voir l’arrêt client</a>`,
  },

  /* Collecte */
  '16-collect': {
    node: '5:9710', title: 'Collecte grossiste', back: { go: '14-tour', label: 'Retour' }, nav: 'tour',
    html: `
      <p class="lead">Dépôt Bè · départ 11:30</p>
      <img class="photo" src="assets/img/visuels/PHO-15.jpg" alt="Panier scellé" style="height:120px;border-radius:12px" loading="lazy">
      <div class="fcard">
        <p class="fcard-title">Colis A01 · Abla</p>
        <p class="fcard-text">1 panier scellé · 4 800 F CFA<br>Vérifier l’étiquette et l’état du colis.</p>
        <span class="badge green">Prête</span>
      </div>
      <div class="fcard">
        <p class="fcard-title">583204</p>
        <p class="fcard-text">Code collecte à montrer au responsable. Ne pas partager le code SMS.</p>
      </div>
      <a class="btn secondary" data-go="16-retail">Exemple : collecte boutique</a>
      <a class="btn secondary" data-go="states-parcels">États de la liste</a>`,
    actions: `<a class="btn" data-go="17-collected">Confirmer les colis reçus</a>`,
  },

  '16-retail': {
    node: '5:9785', title: 'Collecte boutique', back: { go: '16-collect', label: 'Retour' }, nav: 'tour',
    html: `
      <p class="lead">Boutique du quartier · mission assignée</p>
      <div class="fcard">
        <p class="fcard-title">Colis A01 · Abla</p>
        <p class="fcard-text">1 panier scellé. Même contrôle que chez le grossiste.</p>
        <span class="badge green">Prête</span>
      </div>
      <div class="fcard">
        <p class="fcard-title">583204</p>
        <p class="fcard-text">Montrer ce code à la boutique assignée. Aucun accès aux autres clients.</p>
      </div>
      <a class="btn secondary" data-go="states-retail">États de la liste</a>`,
    actions: `<a class="btn" data-go="17-collected">Confirmer les colis reçus</a>`,
  },

  '17-collected': {
    node: '5:9858', title: 'Colis récupéré', back: { go: '14-tour', label: 'Retour' }, nav: 'tour',
    html: `
      <p class="lead">A01 · collecte confirmée à 11:32</p>
      <div class="fcard">
        <p class="fcard-title">1 colis à livrer</p>
        <p class="fcard-text">Garde le panier fermé. Prochaine étape : Abla, portail bleu.</p>
        <span class="badge green">En route</span>
      </div>`,
    actions: `<a class="btn" data-go="18-stop">Partir chez Abla</a>`,
  },

  /* Remise client */
  '18-stop': {
    node: '5:12454', title: 'Livrer à Abla', back: { go: '14-tour', label: 'Retour' }, nav: 'tour',
    html: `
      <p class="lead">Arrêt client assigné · A01</p>
      <div class="fcard">
        <p class="fcard-title">Portail bleu</p>
        <p class="fcard-text">Bè, près de la pharmacie<br>Arrivée prévue : 11:50</p>
        <span class="badge green">En route</span>
      </div>
      <div class="fcard">
        <p class="fcard-title">Encaisser 4 800 F CFA</p>
        <p class="fcard-text">Espèces à prendre avant de valider le PIN.</p>
      </div>
      <a class="btn secondary" data-go="call-client">Appeler Abla</a>
      <a class="btn secondary" data-go="15-map">Itinéraire schématique</a>
      <a class="btn secondary" data-go="22-failure">Signaler un échec</a>`,
    actions: `<a class="btn" data-go="19-pin">Remettre avec le PIN</a>`,
  },

  '19-pin': {
    node: '5:12507', title: 'PIN de remise', back: { go: '18-stop', label: 'Retour' }, nav: 'tour',
    html: `
      <p class="lead">PIN d’Abla · 4 chiffres<br>Démo : 4826</p>
      ${LIV_PIN_PAD('l-pin', '0')}`,
    actions: `<a class="btn" data-go="21-delivered">Valider la remise</a>`,
  },

  '20-pin-error': {
    node: '5:12576', title: 'PIN incorrect', back: { go: '18-stop', label: 'Retour' }, nav: 'tour',
    html: `
      <p class="lead">Livraison non validée. Garde le colis.</p>
      <div class="fcard">
        <p class="fcard-title">Redemander le PIN</p>
        <p class="fcard-text">Vérifie les 4 chiffres avec Abla. Si le problème continue, contacte l’assistance.</p>
      </div>
      <a class="btn secondary" data-go="call-support">Contacter l’assistance</a>`,
    actions: `<a class="btn" data-go="19-pin">Réessayer le PIN</a>`,
  },

  '21-delivered': {
    node: '5:12620', title: 'Livraison réussie', back: { go: '14-tour', label: 'Retour' }, nav: 'tour',
    html: `
      <p class="lead">A01 remis à Abla · 11:52</p>
      <div class="fcard">
        <p class="fcard-title">4 800 F CFA encaissés</p>
        <p class="fcard-text">PIN confirmé. Tous les arrêts sont terminés.</p>
        <span class="badge deep">Livrée</span>
      </div>`,
    actions: `<a class="btn" data-go="26-end">Terminer la tournée</a>`,
  },

  /* Échec de livraison */
  '22-failure': {
    node: '5:12664', title: 'Pourquoi cet échec ?', back: { go: '18-stop', label: 'Retour' }, nav: 'tour',
    html: `
      <p class="lead">Garde le colis. Choisis un motif, puis ajoute une photo obligatoire.</p>
      <a class="btn secondary" data-go="proof-absent">Client absent</a>
      <a class="btn secondary" data-go="proof-address">Adresse introuvable</a>
      <a class="btn secondary" data-go="proof-refused">Client refuse le colis</a>
      <a class="btn secondary" data-go="proof-other">Autre motif</a>`,
  },

  '25-failed': {
    node: '5:12711', title: 'Échec enregistré', back: { go: '14-tour', label: 'Retour' }, nav: 'tour',
    html: `
      <p class="lead">A01 reste sous ta responsabilité.</p>
      <div class="fcard">
        <p class="fcard-title">1 colis à retourner</p>
        <p class="fcard-text">Motif et photo enregistrés.<br>Aucun autre client assigné.<br>Retour au dépôt Bè avant 12:30.</p>
        <span class="badge red" style="background:#c0392b">Livraison ratée</span>
      </div>
      <div class="fcard">
        <p class="fcard-title">Aucune espèce encaissée</p>
        <p class="fcard-text">Si des espèces ont été reçues, contacter l’assistance avant clôture.</p>
      </div>`,
    actions: `<a class="btn" data-go="26-end-failed">Confirmer retour au dépôt</a>`,
  },

  /* Fin de tournée */
  '26-end': {
    node: '5:12758', title: 'Tournée terminée', back: { go: '14-tour', label: 'Retour' }, nav: 'tour',
    html: `
      <p class="lead">Bè · 26 novembre</p>
      <div class="fcard">
        <p class="fcard-title">1 livrée · 0 ratée</p>
        <p class="fcard-text">Aucun colis à retourner.</p>
        <span class="badge deep">Livrée</span>
      </div>
      <div class="fcard">
        <p class="fcard-title">4 800 F CFA à reverser</p>
        <p class="fcard-text">Espèces encaissées : 4 800<br>Gain : 1 500 F CFA<br>Ne pas déduire le gain des espèces.</p>
      </div>`,
    actions: `<a class="btn" data-go="27-earnings">Voir mes gains</a>`,
  },

  '26-end-failed': {
    node: '5:12805', title: 'Tournée clôturée', back: { go: '25-failed', label: 'Retour' }, nav: 'tour',
    html: `
      <p class="lead">Retour A01 confirmé au dépôt Bè</p>
      <div class="fcard">
        <p class="fcard-title">0 livrée · 1 ratée</p>
        <p class="fcard-text">1 colis retourné au dépôt.</p>
        <span class="badge red" style="background:#c0392b">Livraison ratée</span>
      </div>
      <div class="fcard">
        <p class="fcard-title">0 F CFA à reverser</p>
        <p class="fcard-text">Gain proposé : 1 500 F CFA<br>Gain acquis : 0 F CFA<br>Contacter l’aide pour contester.</p>
      </div>`,
    actions: `<a class="btn" data-go="11-home">Retour à l’accueil</a>`,
  },

  /* Gains */
  '27-earnings': {
    node: '5:12852', title: 'Mes gains du jour', back: { go: '26-end', label: 'Retour' }, nav: 'earnings',
    html: `
      <p class="lead">Jeudi 26 novembre · exemple après réussite</p>
      <div class="fcard">
        <p class="fcard-title">1 500 F CFA</p>
        <p class="fcard-text">1 tournée réussie · paie en attente<br>Espèces séparées : 4 800 F CFA</p>
        <span class="badge orange">À confirmer</span>
      </div>
      <div class="fcard">
        <p class="fcard-title">11:52 · Tournée Bè</p>
        <p class="fcard-text">+1 500 F CFA · 1 livraison</p>
        <span class="badge deep">Livrée</span>
      </div>
      <a class="btn secondary" data-go="28-week">Cette semaine</a>
      <a class="btn secondary" data-go="29-history">Historique des paiements</a>
      <a class="btn secondary" data-go="states-earnings">États de la liste</a>`,
    actions: `<a class="btn" data-go="11-home-earned">Revenir à l’accueil</a>`,
  },

  '28-week': {
    node: '5:12907', title: 'Gains de la semaine', back: { go: '27-earnings', label: 'Retour' }, nav: 'earnings',
    html: `
      <p class="lead">23–29 novembre</p>
      <div class="fcard">
        <p class="fcard-title">9 000 F CFA</p>
        <p class="fcard-text">Lun. 3 000 · Mar. 3 000<br>Mer. 1 500 · Jeu. 1 500<br>6 tournées réussies</p>
      </div>
      <a class="btn secondary" data-go="states-week">États de la liste</a>`,
    actions: `<a class="btn" data-go="29-history">Voir les paiements</a>`,
  },

  '29-history': {
    node: '5:12951', title: 'Historique de paie', back: { go: '27-earnings', label: 'Retour' }, nav: 'earnings',
    html: `
      <p class="lead">Les gains sont distincts des espèces clients.</p>
      <div class="fcard">
        <p class="fcard-title">7 500 F CFA versés</p>
        <p class="fcard-text">25 novembre · paiement mobile<br>Référence : PAY-261125</p>
        <span class="badge deep">Livrée</span>
      </div>
      <div class="fcard">
        <p class="fcard-title">1 500 F CFA en attente</p>
        <p class="fcard-text">26 novembre · prochaine paie le 27</p>
        <span class="badge orange">À confirmer</span>
      </div>
      <a class="btn secondary" data-go="states-history">États de la liste</a>`,
    actions: `<a class="btn" data-go="27-earnings">Voir les gains du jour</a>`,
  },

  /* Compte & aide */
  '30-account': {
    node: '5:13002', title: 'Mon compte livreur', back: { go: '11-home', label: 'Retour' }, nav: 'account',
    html: `
      <p class="lead">Kodjo · +228 91 23 45 67</p>
      <div class="fcard">
        <p class="fcard-title">Compte validé</p>
        <p class="fcard-text">Identité, permis et moto approuvés. Collectes grossiste ou boutique assignées uniquement. Aucun client non assigné.</p>
      </div>
      <a class="btn secondary" data-go="10-approved">État de validation</a>
      <a class="btn secondary" data-go="31-help">Aide</a>
      <a class="btn secondary" data-go="01-phone">Se déconnecter</a>`,
  },

  '31-help': {
    node: '5:13052', title: 'Aide terrain', back: { go: '30-account', label: 'Retour' }, nav: 'account',
    html: `
      <p class="lead">Assistance · 07:00–18:00</p>
      <div class="fcard">
        <p class="fcard-title">Garder le colis en sécurité</p>
        <p class="fcard-text">PIN bloqué, adresse ou espèces : contacter l’assistance. Ne pas laisser le colis sans remise confirmée.</p>
      </div>
      <a class="btn secondary" data-go="call-support">Appeler l’assistance</a>`,
    actions: `<a class="btn" data-go="30-account">Retour au compte</a>`,
  },

  /* Preuves d’échec (motif + photo obligatoire) */
  'proof-absent': {
    node: '5:13139', title: 'Justifier l’échec', back: { go: '22-failure', label: 'Retour' }, nav: 'tour',
    html: `
      <p class="lead">Client absent · A01</p>
      <div class="field"><label for="l-proof-absent">Motif détaillé obligatoire</label><input id="l-proof-absent" class="input" style="font-size:18px" value="Appel sans réponse à 11:50."></div>
      <div class="fcard">
        <p class="fcard-title">Photo obligatoire manquante</p>
        <p class="fcard-text">Aucun fichier. Photographier le repère ou le colis, sans personne. Impossible de confirmer sans photo.</p>
      </div>
      <a class="btn secondary" data-go="proof-ready-absent">Ajouter la photo de preuve</a>`,
  },

  'proof-ready-absent': {
    node: '5:13187', title: 'Preuve ajoutée', back: { go: 'proof-absent', label: 'Retour' }, nav: 'tour',
    html: `
      <p class="lead">Client absent · A01</p>
      <div class="fcard">
        <p class="fcard-title">preuve_absent_2611.jpg</p>
        <p class="fcard-text">Appel sans réponse à 11:50.<br>Photo de démonstration sélectionnée. Aucune espèce encaissée.</p>
        <span class="badge dark">Reçue</span>
      </div>
      <a class="btn secondary" data-go="proof-absent">Remplacer la photo</a>`,
    actions: `<a class="btn" data-go="25-failed">Enregistrer l’échec</a>`,
  },

  'proof-address': {
    node: '5:13233', title: 'Justifier l’échec', back: { go: '22-failure', label: 'Retour' }, nav: 'tour',
    html: `
      <p class="lead">Adresse introuvable · A01</p>
      <div class="field"><label for="l-proof-address">Motif détaillé obligatoire</label><input id="l-proof-address" class="input" style="font-size:18px" value="Repère non trouvé après appel."></div>
      <div class="fcard">
        <p class="fcard-title">Photo obligatoire manquante</p>
        <p class="fcard-text">Aucun fichier. Photographier le repère ou le colis, sans personne. Impossible de confirmer sans photo.</p>
      </div>
      <a class="btn secondary" data-go="proof-ready-address">Ajouter la photo de preuve</a>`,
  },

  'proof-ready-address': {
    node: '5:13281', title: 'Preuve ajoutée', back: { go: 'proof-address', label: 'Retour' }, nav: 'tour',
    html: `
      <p class="lead">Adresse introuvable · A01</p>
      <div class="fcard">
        <p class="fcard-title">preuve_address_2611.jpg</p>
        <p class="fcard-text">Repère non trouvé après appel.<br>Photo de démonstration sélectionnée. Aucune espèce encaissée.</p>
        <span class="badge dark">Reçue</span>
      </div>
      <a class="btn secondary" data-go="proof-address">Remplacer la photo</a>`,
    actions: `<a class="btn" data-go="25-failed">Enregistrer l’échec</a>`,
  },

  'proof-refused': {
    node: '5:13327', title: 'Justifier l’échec', back: { go: '22-failure', label: 'Retour' }, nav: 'tour',
    html: `
      <p class="lead">Client refuse le colis · A01</p>
      <div class="field"><label for="l-proof-refused">Motif détaillé obligatoire</label><textarea id="l-proof-refused" class="input" rows="2" style="min-height:0;height:auto;resize:none">Le client refuse la remise du panier.</textarea></div>
      <div class="fcard">
        <p class="fcard-title">Photo obligatoire manquante</p>
        <p class="fcard-text">Aucun fichier. Photographier le repère ou le colis, sans personne. Impossible de confirmer sans photo.</p>
      </div>
      <a class="btn secondary" data-go="proof-ready-refused">Ajouter la photo de preuve</a>`,
  },

  'proof-ready-refused': {
    node: '5:13375', title: 'Preuve ajoutée', back: { go: 'proof-refused', label: 'Retour' }, nav: 'tour',
    html: `
      <p class="lead">Client refuse le colis · A01</p>
      <div class="fcard">
        <p class="fcard-title">preuve_refused_2611.jpg</p>
        <p class="fcard-text">Le client refuse la remise du panier.<br>Photo de démonstration sélectionnée. Aucune espèce encaissée.</p>
        <span class="badge dark">Reçue</span>
      </div>
      <a class="btn secondary" data-go="proof-refused">Remplacer la photo</a>`,
    actions: `<a class="btn" data-go="25-failed">Enregistrer l’échec</a>`,
  },

  'proof-other': {
    node: '5:13421', title: 'Justifier l’échec', back: { go: '22-failure', label: 'Retour' }, nav: 'tour',
    html: `
      <p class="lead">Autre motif · A01</p>
      <div class="field"><label for="l-proof-other">Motif détaillé obligatoire</label><textarea id="l-proof-other" class="input" rows="2" style="min-height:0;height:auto;resize:none">Accès bloqué par des travaux au portail.</textarea></div>
      <div class="fcard">
        <p class="fcard-title">Photo obligatoire manquante</p>
        <p class="fcard-text">Aucun fichier. Photographier le repère ou le colis, sans personne. Impossible de confirmer sans photo.</p>
      </div>
      <a class="btn secondary" data-go="proof-ready-other">Ajouter la photo de preuve</a>`,
  },

  'proof-ready-other': {
    node: '5:13469', title: 'Preuve ajoutée', back: { go: 'proof-other', label: 'Retour' }, nav: 'tour',
    html: `
      <p class="lead">Autre motif · A01</p>
      <div class="fcard">
        <p class="fcard-title">preuve_other_2611.jpg</p>
        <p class="fcard-text">Accès bloqué par des travaux au portail.<br>Photo de démonstration sélectionnée. Aucune espèce encaissée.</p>
        <span class="badge dark">Reçue</span>
      </div>
      <a class="btn secondary" data-go="proof-other">Remplacer la photo</a>`,
    actions: `<a class="btn" data-go="25-failed">Enregistrer l’échec</a>`,
  },

  /* Variantes */
  '02-sms-resent': {
    node: '5:38007', title: 'Nouveau code envoyé', back: { go: '01-phone', label: 'Retour' }, nav: false,
    html: `
      <p class="lead">Un nouveau code de démonstration a été envoyé. Utilise le dernier code ci-dessous.</p>
      <div class="field"><label for="l-sms2">Code SMS · 6 chiffres</label><input id="l-sms2" class="input" style="font-size:18px" inputmode="numeric" maxlength="6" value="135790"></div>
      <a class="btn secondary" data-toast="Nouveau code SMS envoyé">Renvoyer le SMS</a>`,
    actions: `<a class="btn" data-go="03-id">Valider mon numéro</a>`,
  },

  '11-home-earned': {
    node: '5:38058', title: 'Bonjour Kodjo', back: { go: '30-account', label: 'Retour' }, nav: 'home',
    html: `
      <p class="lead">Compte validé · indisponible · tournée terminée</p>
      <div class="fcard">
        <p class="fcard-title">1 500 F CFA aujourd’hui</p>
        <p class="fcard-text">1 livraison réussie. Espèces à reverser : 4 800 F CFA. Passe disponible pour une nouvelle proposition.</p>
      </div>
      <a class="btn secondary" data-go="27-earnings">Voir mes gains</a>`,
    actions: `<a class="btn" data-go="12-online">Je suis disponible</a>`,
  },

  /* Aperçus d’appel (simulation) */
  'call-support': {
    node: '5:56099', title: 'Aperçu de l’appel', back: { go: '31-help', label: 'Retour' }, nav: 'account',
    html: `
      <p class="lead">Simulation uniquement. Aucun appel réel lancé.</p>
      <div class="fcard">
        <p class="fcard-title">Assistance terrain</p>
        <p class="fcard-text">Numéro d’exemple : +228 90 00 00 00<br>Dans le service réel, le téléphone s’ouvre uniquement pour le contact assigné.</p>
      </div>`,
    actions: `<a class="btn" data-go="back">Retour</a>`,
  },

  'call-client': {
    node: '5:56149', title: 'Aperçu de l’appel', back: { go: '18-stop', label: 'Retour' }, nav: 'account',
    html: `
      <p class="lead">Simulation uniquement. Aucun appel réel lancé.</p>
      <div class="fcard">
        <p class="fcard-title">Abla</p>
        <p class="fcard-text">Numéro d’exemple : +228 90 00 00 00<br>Dans le service réel, le téléphone s’ouvre uniquement pour le contact assigné.</p>
      </div>`,
    actions: `<a class="btn" data-go="18-stop">Retour</a>`,
  },
});
