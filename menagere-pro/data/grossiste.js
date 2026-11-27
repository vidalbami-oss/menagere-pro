/* 03 · Grossiste — web 1440 (la vue mobile est le même écran en responsive) */

/* Gabarit commun des écrans « États de la liste » (G|FR|D|state-*) : 4 colonnes Vide / Chargement / Hors connexion / Erreur */
const grossisteListStates = (go, title) => {
  const card = 'background:#fff;border:1px solid var(--bordure);border-radius:16px;padding:20px;display:flex;flex-direction:column;gap:12px;min-height:340px';
  const illu = 'background:var(--vert-pale);border-radius:12px;height:72px;padding:12px 16px;display:flex;align-items:center;gap:12px;overflow:hidden';
  const mark = (bg, color) => `display:flex;align-items:center;justify-content:center;width:48px;height:48px;border-radius:12px;flex:none;background:${bg};color:${color};font-size:24px;font-weight:700;line-height:36px`;
  const bar = (bg) => `display:block;height:5px;width:140px;max-width:100%;border-radius:2px;background:${bg}`;
  const sk = (w) => `display:block;height:8px;width:${w}px;max-width:100%;border-radius:4px;background:var(--bordure)`;
  const col = (label, body, btn) => `<div class="stack-16"><p class="panel-title">${label}</p><div style="${card}">${body}</div>${btn}</div>`;
  return `
      <div class="page-title"><h1>${title}</h1></div>
      <p class="lead t-deep" style="line-height:24px">Vue des quatre états de cette liste · démonstration</p>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:24px;align-items:start;margin-top:22px">
        ${col('Vide', `<p class="h2" style="line-height:28px">Aucun élément</p>
          <div style="${illu}"><span style="${mark('#fff', 'var(--nuit)')}">0</span><div class="stack-4 grow" style="gap:6px"><p class="small">Liste vide</p><i style="${bar('var(--vert)')}"></i></div></div>
          <p class="small">Votre liste est vide. Les nouveaux éléments apparaîtront ici.</p>`, `<a class="btn" data-go="${go}">Réessayer</a>`)}
        ${col('Chargement', `<p class="h2" style="line-height:28px">Chargement en cours</p>
          <div style="${illu}" role="img" aria-label="Chargement de la liste"><div class="stack-8 grow"><i style="${sk(210)}"></i><i style="${sk(160)}"></i><i style="${sk(190)}"></i></div></div>
          <p class="small">Nous préparons votre liste. Encore un instant.</p>`, `<a class="btn" data-go="${go}">Retour</a>`)}
        ${col('Hors connexion', `<p class="h2" style="line-height:28px">Hors connexion</p>
          <div style="${illu}"><span style="${mark('var(--mangue)', 'var(--nuit)')}">2</span><div class="stack-4 grow" style="gap:6px"><p class="small">Actions en attente</p><i style="${bar('var(--vert)')}"></i></div></div>
          <p class="small">Vérifiez votre connexion, puis réessayez de charger la liste.</p>`, `<a class="btn" data-go="${go}">Réessayer</a>`)}
        ${col('Erreur', `<p class="h2" style="line-height:28px">Chargement impossible</p>
          <div style="${illu}"><span style="${mark('#c0392b', '#fff')}">!</span><div class="stack-4 grow" style="gap:6px"><p class="small">Liste indisponible</p><i style="${bar('#c0392b')}"></i></div></div>
          <p class="small">Réessayez. Si le problème persiste, contactez l’assistance.</p>
          <a class="btn" data-go="${go}">Réessayer</a>`, `<a class="btn" data-go="${go}">Réessayer</a>`)}
      </div>
      <div class="filters" style="margin-top:40px"><a class="btn" data-go="${go}">Retour à la liste</a></div>`;
};

MP.add('grossiste', {
  'dashboard': {
    node: '5:3525', title: 'Votre activité, en clair', subtitle: 'Jeudi 26 novembre 2026 · Votre réseau de boutiques', nav: 'dashboard',
    html: `
      <div class="filters">
        <a class="btn secondary" data-go="statements">Période : ce mois</a>
        <a class="btn secondary" data-go="orders">Quartier : tous</a>
        <a class="btn secondary" data-go="catalog">Produit : tous</a>
      </div>
      <div class="kpis">
        <div class="kpi"><p class="kpi-label">CA aujourd’hui</p><p class="kpi-value">1 248 000 F</p><p class="kpi-note">+12,4 %</p></div>
        <div class="kpi"><p class="kpi-label">CA semaine / mois</p><p class="kpi-value">7,84 M / 28,6 M F</p><p class="kpi-note">+8,2 %</p></div>
        <div class="kpi"><p class="kpi-label">Commandes du jour</p><p class="kpi-value">42</p><p class="kpi-note">6 à confirmer</p></div>
        <div class="kpi"><p class="kpi-label">Boutiques actives</p><p class="kpi-value">86</p><p class="kpi-note">sur 104 clientes</p></div>
        <div class="kpi"><p class="kpi-label">Commande moyenne</p><p class="kpi-value">29 714 F</p><p class="kpi-note">ce mois</p></div>
        <div class="kpi"><p class="kpi-label">Commissions du mois</p><p class="kpi-value">À définir</p><p class="kpi-note">Prochain : 30 nov.</p></div>
      </div>
      <div class="panel">
        <p class="panel-title">Chiffre d’affaires · 30 jours</p>
        <div class="bars" style="height:104px;gap:10px" role="img" aria-label="Chiffre d’affaires sur 30 jours, de 620 000 F à 1 248 000 F">
          ${[47.7,54.6,52.3,58.5,63.8,60.8,68.5,55.4,67.7,72.3,70,75.4,66.2,78.5,74.6,84.6,75.4,81.5,87.7,83.1,90.8,80.8,86.2,93.1,89.2,91.5,95.4,90,85.4].map((h, i) => `<i style="height:${h}px;max-width:26px;border-radius:4px" title="J${i + 1}"></i>`).join('')}
          <i class="dark" style="height:96px;max-width:26px;border-radius:4px" title="J30 · 1 248 000 F"></i>
        </div>
        <div class="row-between small" style="max-width:520px"><span>28 oct.</span><span>11 nov.</span><span>26 nov. · milliers F</span></div>
      </div>
      <div class="panel">
        <p class="panel-title">Commandes par tournée et quartier</p>
        <div class="table" style="--cols:4">
          <div class="tr th"><div>Tournée / quartier</div><div>Commandes</div><div>Statut</div><div>Total</div></div>
          <div class="tr" data-go="orders"><div>T-08 · Cocody</div><div>14</div><div><span class="badge orange">À confirmer</span></div><div>416 000 F</div></div>
          <div class="tr" data-go="orders"><div>T-12 · Yopougon</div><div>16</div><div><span class="badge orange">En préparation</span></div><div>472 000 F</div></div>
        </div>
      </div>
      <a class="panel pale" data-go="inactive">Meilleure vente : riz parfumé (48 sacs) · Rupture : sucre 50 kg · 8 boutiques sans commande depuis 14 jours.</a>`,
  },

  /* Inscription entreprise (barre latérale réduite à « Compte et aide ») */
  'register': {
    node: '5:3301', title: 'Inscription entreprise', subtitle: 'Jeudi 26 novembre 2026 · Votre réseau de boutiques',
    html: `
      <div class="panel">
        <div class="grid2" style="gap:12px">
          <div class="field"><label for="g-reg-1">Raison sociale</label><input id="g-reg-1" class="input" style="max-width:320px" value="Sodimac Distribution"></div>
          <div class="field"><label for="g-reg-2">RCCM</label><input id="g-reg-2" class="input" style="max-width:320px" value="CI-ABJ-2024-B-18452"></div>
          <div class="field"><label for="g-reg-3">Adresse du dépôt</label><input id="g-reg-3" class="input" style="max-width:320px" value="Rue des Jardins, Cocody"></div>
          <div class="field"><label for="g-reg-4">Quartiers desservis</label><input id="g-reg-4" class="input" style="max-width:320px" value="Cocody · Yopougon · Abobo"></div>
          <div class="field"><label for="g-reg-5">Contact responsable</label><textarea id="g-reg-5" class="input" rows="2" style="min-height:0;height:auto;resize:none">Moussa Diabaté · +225 07 48 22 16 90</textarea></div>
          <div class="field"><label for="g-reg-6">Justificatifs</label><input id="g-reg-6" class="input" style="max-width:320px" value="RCCM.pdf · depot.jpg"></div>
        </div>
      </div>
      <div class="panel pale">Vos documents restent confidentiels. Le contrôle est effectué sous 24 à 48 heures.</div>
      <div class="filters"><a class="btn" data-go="pending">Déposer mon dossier</a></div>
      <img class="photo" style="height:180px;border-radius:18px" src="assets/img/visuels/PHO-07.jpg" alt="Dépôt et produits frais du marché">`,
  },
  'pending': {
    node: '5:3357', title: 'Validation en cours', subtitle: 'Jeudi 26 novembre 2026 · Votre réseau de boutiques',
    html: `
      <div class="panel pale">Votre dossier SD-18452 a bien été reçu. Aucune vente avant validation.</div>
      <div class="panel">
        <p class="panel-title">Votre dossier</p>
        <div class="table" style="--cols:2">
          <div class="tr th"><div>Pièce</div><div>État</div></div>
          <div class="tr"><div>RCCM.pdf</div><div>Vérifié</div></div>
          <div class="tr"><div>depot.jpg</div><div>En cours de contrôle</div></div>
        </div>
      </div>
      <div class="filters">
        <a class="btn" data-go="approved">Voir la décision</a>
        <a class="btn secondary" data-go="rejected">Compléter le dossier</a>
      </div>`,
  },
  'approved': {
    node: '5:3413', title: 'Entreprise validée', subtitle: 'Jeudi 26 novembre 2026 · Votre réseau de boutiques',
    html: `
      <div class="panel pale">Votre entreprise est validée. Vous pouvez recevoir les commandes de vos boutiques clientes.</div>
      <div class="filters"><a class="btn" data-go="dashboard">Accéder à mon espace</a></div>
      <img class="photo" style="height:180px;border-radius:18px" src="assets/img/visuels/PHO-07.jpg" alt="Dépôt et produits frais du marché">`,
  },
  'rejected': {
    node: '5:3469', title: 'Justificatif à compléter', subtitle: 'Jeudi 26 novembre 2026 · Votre réseau de boutiques',
    html: `
      <div class="panel pale">Le justificatif du dépôt est illisible. Veuillez transmettre une photo nette avec l’adresse visible.</div>
      <div class="panel">
        <div class="field"><label for="g-rej-1">Nouveau justificatif</label><input id="g-rej-1" class="input" style="max-width:320px" value="depot_cocody.jpg"></div>
      </div>
      <div class="filters">
        <a class="btn" data-go="pending">Renvoyer pour validation</a>
        <a class="btn secondary" data-go="account">Contacter l’assistance</a>
      </div>`,
  },

  /* Commandes */
  'orders': {
    node: '5:3581', title: 'Commandes du jour', subtitle: 'Jeudi 26 novembre 2026 · Votre réseau de boutiques', nav: 'orders',
    html: `
      <div class="filters">
        <a class="btn" data-go="order">T-08 · Cocody · 14</a>
        <a class="btn secondary" data-go="order">T-12 · Yopougon · 16</a>
        <a class="btn secondary" data-go="state-orders">États de la liste</a>
      </div>
      <div class="panel">
        <p class="panel-title">42 commandes · regroupées par tournée</p>
        <div class="table" style="--cols:5">
          <div class="tr th"><div>Commande</div><div>Boutique cliente</div><div>Quartier / tournée</div><div>Statut</div><div>Montant</div></div>
          <div class="tr" data-go="order"><div>MP-084</div><div>Boutique Awa Traoré</div><div>Cocody · T-08</div><div><span class="badge orange">À confirmer</span></div><div>42 500 F</div></div>
          <div class="tr" data-go="order"><div>MP-083</div><div>Chez Mariam</div><div>Cocody · T-08</div><div><span class="badge orange">En préparation</span></div><div>28 000 F</div></div>
          <div class="tr" data-go="order"><div>MP-082</div><div>Épicerie Koné</div><div>Yopougon · T-12</div><div><span class="badge green">Prête</span></div><div>36 500 F</div></div>
          <div class="tr" data-go="order"><div>MP-081</div><div>Marché Adama</div><div>Abobo · T-15</div><div><span class="badge deep">Livrée</span></div><div>51 000 F</div></div>
        </div>
      </div>
      <div class="panel pale">T-08 : départ 10 h 30 · 2 commandes à confirmer · 12 déjà prêtes.</div>`,
  },
  'order': {
    node: '5:3637', title: 'Commande MP-261126-084', subtitle: 'Jeudi 26 novembre 2026 · Votre réseau de boutiques',
    html: `
      <span class="badge orange">À confirmer</span>
      <div class="panel pale">Boutique Awa Traoré · Cocody Riviera 2 · +225 07 11 24 65 80 · T-08 · Livraison 11 h–13 h.</div>
      <div class="panel">
        <p class="panel-title">Produits commandés</p>
        <div class="table" style="--cols:4">
          <div class="tr th"><div>Produit</div><div>Quantité</div><div>Prix unitaire</div><div>Total</div></div>
          <div class="tr"><div>Riz parfumé</div><div>2 sacs</div><div>17 500 F</div><div>35 000 F</div></div>
          <div class="tr"><div>Tomates fraîches</div><div>1 caisse</div><div>7 500 F</div><div>7 500 F</div></div>
        </div>
      </div>
      <div class="filters">
        <a class="btn" data-go="confirmed">Confirmer la commande</a>
        <a class="btn secondary" data-go="adjust">Ajuster une quantité</a>
      </div>`,
  },
  'adjust': {
    node: '5:3693', title: 'Ajuster une quantité', subtitle: 'Jeudi 26 novembre 2026 · Votre réseau de boutiques',
    html: `
      <div class="panel">
        <div class="grid2" style="gap:12px">
          <div class="field"><label for="g-adj-1">Produit concerné</label><input id="g-adj-1" class="input" style="max-width:320px" value="Tomates fraîches · caisse 10 kg"></div>
          <div class="field"><label for="g-adj-2">Quantité commandée</label><input id="g-adj-2" class="input" style="max-width:320px" value="1 caisse"></div>
          <div class="field"><label for="g-adj-3">Quantité disponible</label><input id="g-adj-3" class="input" style="max-width:320px" value="0 caisse"></div>
          <div class="field"><label for="g-adj-4">Motif obligatoire</label><input id="g-adj-4" class="input" style="max-width:320px" value="Rupture au dépôt"></div>
        </div>
      </div>
      <div class="panel pale">Nouveau total : 35 000 F au lieu de 42 500 F. La boutique sera informée de la quantité ajustée.</div>
      <div class="filters">
        <a class="btn" data-go="confirmed-adjust">Confirmer l’ajustement</a>
        <a class="btn secondary" data-go="order">Retour à la commande</a>
      </div>`,
  },
  'confirmed': {
    node: '5:3749', title: 'Commande confirmée', subtitle: 'Jeudi 26 novembre 2026 · Votre réseau de boutiques',
    html: `
      <span class="badge orange">En préparation</span>
      <div class="panel pale">Commande confirmée. Le cas échéant, la quantité ajustée et son motif sont transmis à la boutique.</div>
      <div class="panel">
        <p class="panel-title">Prochaines étapes logistiques</p>
        <div class="table" style="--cols:2">
          <div class="tr th"><div>Étape</div><div>Responsable</div></div>
          <div class="tr"><div>Préparer les produits</div><div>Sodimac Distribution</div></div>
          <div class="tr"><div>Charger la tournée T-08</div><div>Ibrahim Coulibaly</div></div>
        </div>
      </div>
      <div class="filters">
        <a class="btn" data-go="load">Ouvrir le bon</a>
        <a class="btn secondary" data-go="orders">Toutes les commandes</a>
      </div>`,
  },
  'load': {
    node: '5:3805', title: 'Bon de chargement', subtitle: 'Jeudi 26 novembre 2026 · Votre réseau de boutiques',
    html: `
      <div class="panel pale">BON T-08 · 26/11/2026 · Cocody · Départ 10 h 30 · Chargement : Ibrahim Coulibaly.</div>
      <div class="panel">
        <p class="panel-title">Produits à charger · 14 commandes</p>
        <div class="table" style="--cols:3">
          <div class="tr th"><div>Produit</div><div>Quantité totale</div><div>Contrôle</div></div>
          <div class="tr"><div>Riz parfumé · 25 kg</div><div>18 sacs</div><div>À compter</div></div>
          <div class="tr"><div>Huile végétale raffinée · 12 L</div><div>9 cartons</div><div>À compter</div></div>
          <div class="tr"><div>Tomates · 10 kg</div><div>6 caisses</div><div>À compter</div></div>
        </div>
      </div>
      <div class="filters">
        <a class="btn" data-go="load-print">Imprimer · simulation</a>
        <a class="btn" data-go="tracking">Marquer chargée</a>
      </div>
      <p class="small" style="white-space:pre-wrap">Signature préparateur : __________________    Signature livreur : __________________</p>`,
  },
  'tracking': {
    node: '5:3861', title: 'Suivi de la tournée T-08', subtitle: 'Jeudi 26 novembre 2026 · Votre réseau de boutiques',
    html: `
      <span class="badge green">En route</span>
      <div class="panel pale">Chargée à 10 h 22 · T-08 · Livreuse : Fatou Bamba · 9/14 arrêts livrés · Arrivée prévue 12 h 15.</div>
      <div class="panel">
        <p class="panel-title">Progression des livraisons</p>
        <div class="table" style="--cols:3">
          <div class="tr th"><div>Boutique</div><div>Horaire</div><div>Statut</div></div>
          <div class="tr" data-go="delivered"><div>Boutique Awa Traoré</div><div>11:20</div><div><span class="badge green">En route</span></div></div>
          <div class="tr" data-go="delivered"><div>Chez Mariam</div><div>10:54</div><div><span class="badge deep">Livrée</span></div></div>
          <div class="tr" data-go="delivered"><div>Mini-market Soro</div><div>10:42</div><div><span class="badge deep">Livrée</span></div></div>
        </div>
      </div>
      <div class="filters">
        <a class="btn" data-go="delivered">Voir la preuve de livraison</a>
        <a class="btn secondary" data-go="orders">Retour aux commandes</a>
      </div>`,
  },
  'delivered': {
    node: '5:3917', title: 'Livraison confirmée', subtitle: 'Jeudi 26 novembre 2026 · Votre réseau de boutiques',
    html: `
      <span class="badge deep">Livrée</span>
      <div class="panel pale">MP-261126-084 livrée le 26 novembre à 11 h 23. Réception confirmée par Awa Traoré.</div>
      <div class="panel">
        <p class="panel-title">Récapitulatif</p>
        <div class="table" style="--cols:2">
          <div class="tr th"><div>Référence</div><div>Valeur</div></div>
          <div class="tr"><div>T-08 · Cocody</div><div>14 arrêts</div></div>
          <div class="tr"><div>Total initial</div><div>42 500 F</div></div>
          <div class="tr"><div>Ajustement éventuel</div><div>−7 500 F</div></div>
        </div>
      </div>
      <div class="filters">
        <a class="btn" data-go="tracking">Retour au suivi</a>
        <a class="btn secondary" data-go="statements">Voir mes relevés</a>
      </div>`,
  },

  /* Catalogue */
  'catalog': {
    node: '5:3973', title: 'Votre catalogue de gros', subtitle: 'Jeudi 26 novembre 2026 · Votre réseau de boutiques', nav: 'catalog',
    html: `
      <div class="filters">
        <a class="btn" data-go="import">Importer Excel</a>
        <a class="btn secondary" data-go="schedule">Jours de livraison</a>
        <a class="btn secondary" data-go="state-catalog">États de la liste</a>
      </div>
      <div class="panel">
        <p class="panel-title">124 produits · 4 ruptures</p>
        <div class="table" style="--cols:5">
          <div class="tr th" style="align-items:start"><div class="stack"><span>Produit</span><img src="assets/img/visuels/PHO-05.jpg" alt="Sac de riz" style="width:56px;height:56px;border-radius:10px;object-fit:cover"></div><div>Prix de gros</div><div>Palier</div><div>Minimum</div><div>Disponibilité</div></div>
          <div class="tr" data-go="price"><div>Riz parfumé · sac 25 kg</div><div>17 500 F</div><div>5 sacs : 17 000 F</div><div>1 sac</div><div>48 sacs disponibles</div></div>
          <div class="tr" data-go="price" style="align-items:start"><div class="stack"><span>Huile végétale raffinée · carton 12 L</span><img src="assets/img/visuels/SCR-07.jpg" alt="Carton d’huile 12 × 1 L" style="width:56px;height:56px;border-radius:10px;object-fit:cover"></div><div>16 800 F</div><div>3 cartons : 16 200 F</div><div>1 carton</div><div>22 cartons disponibles</div></div>
          <div class="tr" data-go="price"><div>Tomates fraîches · caisse 10 kg</div><div>7 500 F</div><div>4 caisses : 7 000 F</div><div>1 caisse</div><div>12 caisses disponibles</div></div>
          <div class="tr" data-go="price"><div>Sucre blanc · sac 50 kg</div><div>29 000 F</div><div>3 sacs : 28 500 F</div><div>1 sac</div><div>Rupture temporaire</div></div>
        </div>
      </div>
      <div class="filters">
        <a class="btn secondary" data-go="price">Modifier le prix du riz</a>
        <a class="btn secondary" data-go="unavailable">Tomates : rupture</a>
      </div>`,
  },
  'import': {
    node: '5:4029', title: 'Importer votre catalogue', subtitle: 'Jeudi 26 novembre 2026 · Votre réseau de boutiques',
    html: `
      <div class="panel">
        <div class="grid2" style="gap:12px">
          <div class="field"><label for="g-imp-1">Modèle Excel</label><input id="g-imp-1" class="input" style="max-width:320px" value="catalogue_modele.xlsx"></div>
          <div class="field"><label for="g-imp-2">Fichier sélectionné</label><input id="g-imp-2" class="input" style="max-width:320px" value="catalogue_novembre.xlsx · 28 Ko"></div>
        </div>
      </div>
      <div class="panel pale">Colonnes requises : produit, unité, prix de gros, minimum, palier, stock. Import simulé, sans connexion externe.</div>
      <div class="filters">
        <a class="btn" data-go="template">Télécharger le modèle</a>
        <a class="btn" data-go="preview">Charger le fichier</a>
      </div>`,
  },
  'preview': {
    node: '5:4085', title: 'Aperçu avant import', subtitle: 'Jeudi 26 novembre 2026 · Votre réseau de boutiques',
    html: `
      <div class="panel pale">Aperçu : 124 lignes lues · 122 valides · 2 à corriger. Aucun changement n’a encore été appliqué.</div>
      <div class="panel">
        <p class="panel-title">Échantillon du fichier</p>
        <div class="table" style="--cols:4">
          <div class="tr th"><div>Ligne</div><div>Produit</div><div>Prix</div><div>Résultat</div></div>
          <div class="tr" data-go="errors"><div>2</div><div>Riz parfumé</div><div>17 500 F</div><div>Valide</div></div>
          <div class="tr" data-go="errors"><div>18</div><div>Huile végétale raffinée</div><div>−100 F</div><div>Prix invalide</div></div>
          <div class="tr" data-go="errors"><div>42</div><div>Tomates</div><div>7 500 F</div><div>Unité manquante</div></div>
        </div>
      </div>
      <div class="filters">
        <a class="btn" data-go="errors">Corriger les 2 erreurs</a>
        <a class="btn secondary" data-go="success">Importer les lignes valides</a>
      </div>`,
  },
  'errors': {
    node: '5:4141', title: 'Corriger le fichier', subtitle: 'Jeudi 26 novembre 2026 · Votre réseau de boutiques',
    html: `
      <div class="panel">
        <div class="grid2" style="gap:12px">
          <div class="field"><label for="g-err-1">Ligne 18 · Prix positif requis</label><input id="g-err-1" class="input" style="max-width:320px" value="16 800 F"></div>
          <div class="field"><label for="g-err-2">Ligne 42 · Unité manquante</label><input id="g-err-2" class="input" style="max-width:320px" value="Caisse 10 kg"></div>
        </div>
      </div>
      <div class="panel pale">Corrigez chaque cellule indiquée, puis relancez le contrôle. Vous pouvez revenir à l’aperçu sans importer.</div>
      <div class="filters">
        <a class="btn" data-go="success">Contrôler et importer</a>
        <a class="btn secondary" data-go="preview">Revenir à l’aperçu</a>
      </div>`,
  },
  'success': {
    node: '5:4197', title: 'Catalogue mis à jour', subtitle: 'Jeudi 26 novembre 2026 · Votre réseau de boutiques',
    html: `
      <div class="panel pale">124 produits contrôlés et mis à jour. Les boutiques voient désormais votre catalogue actualisé. Simulation de démonstration.</div>
      <div class="filters"><a class="btn" data-go="catalog">Voir le catalogue</a></div>`,
  },
  'price': {
    node: '5:4253', title: 'Modifier le prix de gros', subtitle: 'Jeudi 26 novembre 2026 · Votre réseau de boutiques',
    html: `
      <div class="panel">
        <div class="grid2" style="gap:12px">
          <div class="field"><label for="g-pri-1">Produit</label><input id="g-pri-1" class="input" style="max-width:320px" value="Riz parfumé · sac 25 kg"></div>
          <div class="field"><label for="g-pri-2">Prix de gros</label><input id="g-pri-2" class="input" style="max-width:320px" value="17 500 F"></div>
          <div class="field"><label for="g-pri-3">Minimum de commande</label><input id="g-pri-3" class="input" style="max-width:320px" value="1 sac"></div>
          <div class="field"><label for="g-pri-4">Palier et prix</label><input id="g-pri-4" class="input" style="max-width:320px" value="5 sacs · 17 000 F"></div>
        </div>
      </div>
      <div class="panel pale">Le nouveau prix s’appliquera aux prochaines commandes. Les commandes déjà confirmées ne changent pas.</div>
      <div class="filters">
        <a class="btn" data-go="success">Enregistrer le prix</a>
        <a class="btn secondary" data-go="unavailable">Déclarer une rupture</a>
      </div>`,
  },
  'schedule': {
    node: '5:4309', title: 'Vos jours de livraison', subtitle: 'Jeudi 26 novembre 2026 · Votre réseau de boutiques',
    html: `
      <div class="panel">
        <p class="panel-title">Livraisons par quartier</p>
        <div class="table" style="--cols:3">
          <div class="tr th"><div>Quartier</div><div>Jours</div><div>Limite commande</div></div>
          <div class="tr"><div>Cocody</div><div>Lundi · mercredi · vendredi</div><div>18:00</div></div>
          <div class="tr"><div>Yopougon</div><div>Mardi · jeudi · samedi</div><div>17:00</div></div>
          <div class="tr"><div>Abobo</div><div>Mardi · vendredi</div><div>17:00</div></div>
        </div>
      </div>
      <div class="panel">
        <div class="grid2" style="gap:12px">
          <div class="field"><label for="g-sch-1">Quartier à modifier</label><input id="g-sch-1" class="input" style="max-width:320px" value="Cocody"></div>
          <div class="field"><label for="g-sch-2">Jours sélectionnés</label><input id="g-sch-2" class="input" style="max-width:320px" value="Lundi · mercredi · vendredi"></div>
        </div>
      </div>
      <div class="filters"><a class="btn" data-go="success">Enregistrer les jours</a></div>`,
  },

  /* Boutiques clientes */
  'shops': {
    node: '5:4365', title: 'Vos boutiques clientes', subtitle: 'Jeudi 26 novembre 2026 · Votre réseau de boutiques', nav: 'shops',
    html: `
      <div class="filters">
        <a class="btn secondary" data-go="inactive">Sans commande · 14 jours</a>
        <a class="btn secondary" data-go="shops-filter">Quartier : tous</a>
        <a class="btn secondary" data-go="state-shops">États de la liste</a>
      </div>
      <div class="panel">
        <p class="panel-title">104 boutiques · vos clientes uniquement</p>
        <div class="table" style="--cols:4">
          <div class="tr th"><div>Boutique cliente</div><div>Quartier</div><div>Dernière commande</div><div>Total du mois</div></div>
          <div class="tr" data-go="shop"><div>Boutique Awa Traoré</div><div>Cocody</div><div>26/11/2026</div><div>485 000 F</div></div>
          <div class="tr" data-go="shop"><div>Chez Mariam</div><div>Cocody</div><div>26/11/2026</div><div>326 500 F</div></div>
          <div class="tr" data-go="shop"><div>Épicerie Koné</div><div>Yopougon</div><div>24/11/2026</div><div>418 000 F</div></div>
          <div class="tr" data-go="shop"><div>Marché Adama</div><div>Abobo</div><div>08/11/2026</div><div>95 000 F</div></div>
        </div>
      </div>`,
  },
  'shop': {
    node: '5:4421', title: 'Boutique Awa Traoré', subtitle: 'Jeudi 26 novembre 2026 · Votre réseau de boutiques',
    html: `
      <div class="panel pale">Votre cliente depuis février 2025 · Cocody Riviera 2 · Awa Traoré · +225 07 11 24 65 80.</div>
      <div class="panel">
        <p class="panel-title">Historique des commandes</p>
        <div class="table" style="--cols:4">
          <div class="tr th"><div>Commande</div><div>Date</div><div>Statut</div><div>Total</div></div>
          <div class="tr" data-go="order"><div>MP-084</div><div>26/11/2026</div><div><span class="badge orange">À confirmer</span></div><div>42 500 F</div></div>
          <div class="tr" data-go="order"><div>MP-061</div><div>23/11/2026</div><div><span class="badge deep">Livrée</span></div><div>58 000 F</div></div>
          <div class="tr" data-go="order"><div>MP-032</div><div>20/11/2026</div><div><span class="badge deep">Livrée</span></div><div>35 000 F</div></div>
        </div>
      </div>
      <div class="panel">
        <p class="panel-title">Produits habituels</p>
        <div class="table" style="--cols:2">
          <div class="tr th"><div>Produit</div><div>Rythme</div></div>
          <div class="tr"><div>Riz parfumé</div><div>2 sacs / semaine</div></div>
          <div class="tr"><div>Huile végétale raffinée</div><div>1 carton / semaine</div></div>
        </div>
      </div>`,
  },

  /* Relevés */
  'statements': {
    node: '5:4477', title: 'Ventes et versements', subtitle: 'Jeudi 26 novembre 2026 · Votre réseau de boutiques', nav: 'statements',
    html: `
      <div class="filters">
        <a class="btn secondary" data-go="statements-filter">Novembre 2026</a>
        <a class="btn" data-go="export">Exporter Excel / PDF</a>
        <a class="btn secondary" data-go="state-statements">États de la liste</a>
      </div>
      <div class="panel pale">Ventes du mois : 28 600 000 F · Commission : à définir contractuellement · Prochain versement : 30 novembre.</div>
      <div class="panel">
        <p class="panel-title">Ventes, commissions et versements</p>
        <div class="table" style="--cols:4">
          <div class="tr th"><div>Période</div><div>Ventes</div><div>Commission</div><div>Versement</div></div>
          <div class="tr"><div>Nov. 2026</div><div>28 600 000 F</div><div>À définir</div><div>Prévu le 30/11</div></div>
          <div class="tr"><div>Oct. 2026</div><div>25 840 000 F</div><div>À définir</div><div>Effectué le 02/11</div></div>
          <div class="tr"><div>Sept. 2026</div><div>24 120 000 F</div><div>À définir</div><div>Effectué le 01/10</div></div>
        </div>
      </div>`,
  },
  'export': {
    node: '5:4533', title: 'Relevé mensuel prêt', subtitle: 'Jeudi 26 novembre 2026 · Votre réseau de boutiques',
    html: `
      <div class="panel pale">Votre relevé de novembre est prêt en Excel et PDF. Les exports présentés sont des simulations visuelles.</div>
      <div class="filters">
        <a class="btn" data-go="export-excel">Excel · simulation</a>
        <a class="btn secondary" data-go="export-pdf">PDF · simulation</a>
        <a class="btn secondary" data-go="statements">Retour aux relevés</a>
      </div>`,
  },

  /* Équipe */
  'team': {
    node: '5:4589', title: 'Votre équipe commerciale', subtitle: 'Jeudi 26 novembre 2026 · Votre réseau de boutiques', nav: 'team',
    html: `
      <div class="filters">
        <a class="btn" data-go="add">Ajouter un vendeur</a>
        <a class="btn secondary" data-go="state-team">États de la liste</a>
      </div>
      <div class="panel">
        <p class="panel-title">Accès à votre entreprise</p>
        <div class="table" style="--cols:4">
          <div class="tr th"><div>Membre</div><div>Commandes</div><div>Catalogue</div><div>Finances</div></div>
          <div class="tr" data-go="add"><div>Moussa Diabaté</div><div>Voir / confirmer</div><div>Gérer</div><div>Voir</div></div>
          <div class="tr" data-go="add"><div>Aminata Touré</div><div>Voir / confirmer</div><div>Aucun accès</div><div>Aucun accès</div></div>
          <div class="tr" data-go="add"><div>Karim Koné</div><div>Voir</div><div>Gérer</div><div>Aucun accès</div></div>
        </div>
      </div>`,
  },
  'add': {
    node: '5:4645', title: 'Ajouter un vendeur', subtitle: 'Jeudi 26 novembre 2026 · Votre réseau de boutiques',
    html: `
      <div class="panel">
        <div class="grid2" style="gap:12px">
          <div class="field"><label for="g-add-1">Nom et prénom</label><input id="g-add-1" class="input" style="max-width:320px" value="Aminata Touré"></div>
          <div class="field"><label for="g-add-2">Téléphone professionnel</label><input id="g-add-2" class="input" style="max-width:320px" inputmode="tel" value="+225 07 89 22 34 10"></div>
          <div class="field"><label for="g-add-3">Commandes · voir / confirmer</label><input id="g-add-3" class="input" style="max-width:320px" value="Voir : oui · Confirmer : oui"></div>
          <div class="field"><label for="g-add-4">Catalogue / finances</label><input id="g-add-4" class="input" style="max-width:320px" value="Gérer : non · Voir argent : non"></div>
        </div>
      </div>
      <div class="panel pale">Les droits sont distincts. Le vendeur n’a aucun accès aux boutiques d’un autre grossiste.</div>
      <div class="stack-8 small" style="background:var(--vert-pale);padding:12px 16px;color:#000;line-height:22px">
        <p>Voir les commandes : autorisé</p>
        <p>Confirmer les commandes : autorisé</p>
        <p>Gérer le catalogue : non autorisé</p>
        <p>Voir l’argent : non autorisé</p>
      </div>
      <div class="filters">
        <a class="btn" data-go="member">Confirmer les accès</a>
        <a class="btn secondary" data-go="team">Annuler</a>
      </div>`,
  },
  'member': {
    node: '5:4701', title: 'Vendeur ajouté', subtitle: 'Jeudi 26 novembre 2026 · Votre réseau de boutiques',
    html: `
      <div class="panel pale">Aminata Touré a été ajoutée. Droits : voir et confirmer les commandes ; catalogue et finances masqués.</div>
      <div class="filters"><a class="btn" data-go="team">Retour à l’équipe</a></div>`,
  },

  /* Compte et aide */
  'account': {
    node: '5:4757', title: 'Compte et aide', subtitle: 'Jeudi 26 novembre 2026 · Votre réseau de boutiques', nav: 'account',
    html: `
      <div class="panel">
        <div class="grid2" style="gap:12px">
          <div class="field"><label for="g-acc-1">Entreprise</label><input id="g-acc-1" class="input" style="max-width:320px" value="Sodimac Distribution"></div>
          <div class="field"><label for="g-acc-2">Responsable</label><input id="g-acc-2" class="input" style="max-width:320px" value="Moussa Diabaté"></div>
          <div class="field"><label for="g-acc-3">Langue de l’interface</label><select id="g-acc-3" class="input" style="max-width:320px"><option selected>Français</option></select></div>
          <div class="field"><label for="g-acc-4">Assistance</label><textarea id="g-acc-4" class="input" readonly rows="2" style="min-height:0;height:auto;resize:none">support@menagere.pro · +225 27 22 44 80 10</textarea></div>
        </div>
      </div>
      <div class="panel pale">Pour corriger votre RCCM ou contester un refus, contactez notre équipe avec votre référence SD-18452.</div>
      <div class="filters">
        <a class="btn secondary" data-go="register">Voir mon dossier</a>
        <a class="btn secondary" data-go="help">Centre d’aide</a>
      </div>
      <div class="filters">
        <a class="btn secondary" style="width:300px" data-go="shops">Boutiques clientes</a>
        <a class="btn secondary" style="width:300px" data-go="statements">Relevés et versements</a>
        <a class="btn secondary" style="width:300px" data-go="team">Équipe et droits</a>
      </div>`,
  },
  'unavailable': {
    node: '5:4813', title: 'Produit indisponible', subtitle: 'Jeudi 26 novembre 2026 · Votre réseau de boutiques',
    html: `
      <div class="panel pale">Tomates fraîches : disponibilité passée à « rupture ». Vos boutiques ne peuvent plus en commander. Les commandes en cours sont conservées.</div>
      <div class="filters">
        <a class="btn" data-go="success">Rétablir la disponibilité</a>
        <a class="btn secondary" data-go="catalog">Retour au catalogue</a>
      </div>`,
  },

  /* Écrans complémentaires (impression, modèles, filtres, exports, aide) */
  'load-print': {
    node: '5:34221', title: 'Bon prêt à imprimer', pageTitle: false,
    html: `
      <div class="page-title"><h1>Bon prêt à imprimer</h1></div>
      <p class="lead t-deep" style="line-height:24px">Aperçu imprimable T-08 prêt. Impression simulée ; aucun document envoyé à une imprimante.</p>
      <div class="panel">
        <p class="panel-title">Produits à charger · 14 commandes</p>
        <div class="table" style="--cols:3">
          <div class="tr th"><div>Produit</div><div>Quantité totale</div><div>Contrôle</div></div>
          <div class="tr"><div>Riz parfumé · 25 kg</div><div>18 sacs</div><div>À compter</div></div>
          <div class="tr"><div>Huile végétale raffinée · 12 L</div><div>9 cartons</div><div>À compter</div></div>
          <div class="tr"><div>Tomates · 10 kg</div><div>6 caisses</div><div>À compter</div></div>
        </div>
      </div>
      <div class="filters" style="padding:8px 0"><a class="btn" data-go="load">Retour</a></div>`,
  },
  'template': {
    node: '5:34347', title: 'Modèle Excel disponible', pageTitle: false,
    html: `
      <div class="page-title"><h1>Modèle Excel disponible</h1></div>
      <p class="lead t-deep" style="line-height:24px">catalogue_modele.xlsx · Colonnes : produit, unité, prix, minimum, palier, stock. Téléchargement simulé.</p>
      <div class="filters" style="padding:8px 0;gap:20px">
        <a class="btn" data-go="import">Retour</a>
        <a class="btn" data-go="preview">Charger un fichier</a>
      </div>`,
  },
  'shops-filter': {
    node: '5:34410', title: 'Boutiques de Cocody', pageTitle: false, nav: 'shops',
    html: `
      <div class="page-title"><h1>Boutiques de Cocody</h1></div>
      <p class="lead t-deep" style="line-height:24px">Filtre : Cocody · 38 boutiques clientes · 4 sans commande depuis 14 jours.</p>
      <div class="panel">
        <p class="panel-title">38 boutiques clientes · Cocody</p>
        <div class="table" style="--cols:4">
          <div class="tr th"><div>Boutique cliente</div><div>Quartier</div><div>Dernière commande</div><div>Total du mois</div></div>
          <div class="tr" data-go="shop"><div>Boutique Awa Traoré</div><div>Cocody</div><div>26/11/2026</div><div>485 000 F</div></div>
          <div class="tr" data-go="shop"><div>Chez Mariam</div><div>Cocody</div><div>26/11/2026</div><div>326 500 F</div></div>
        </div>
      </div>
      <div class="filters" style="padding:8px 0"><a class="btn" data-go="shops">Retour</a></div>`,
  },
  'statements-filter': {
    node: '5:34570', title: 'Relevé d’octobre 2026', pageTitle: false, nav: 'statements',
    html: `
      <div class="page-title"><h1>Relevé d’octobre 2026</h1></div>
      <p class="lead t-deep" style="line-height:24px">Ventes : 25 840 000 F · Commission : à définir · Versement effectué le 2 novembre.</p>
      <div class="panel">
        <p class="panel-title">Ventes, commissions et versements</p>
        <div class="table" style="--cols:4">
          <div class="tr th"><div>Période</div><div>Ventes</div><div>Commission</div><div>Versement</div></div>
          <div class="tr"><div>Oct. 2026</div><div>25 840 000 F</div><div>À définir</div><div>Effectué le 02/11</div></div>
        </div>
      </div>
      <div class="filters" style="padding:8px 0"><a class="btn" data-go="statements">Retour</a></div>`,
  },
  'export-excel': {
    node: '5:34712', title: 'Export Excel terminé', pageTitle: false,
    html: `
      <div class="page-title"><h1>Export Excel terminé</h1></div>
      <p class="lead t-deep" style="line-height:24px">releve_novembre_2026.xlsx · 124 lignes · Simulation sans téléchargement réel.</p>
      <div class="filters" style="padding:8px 0"><a class="btn" data-go="export">Retour</a></div>`,
  },
  'export-pdf': {
    node: '5:34770', title: 'Export PDF terminé', pageTitle: false,
    html: `
      <div class="page-title"><h1>Export PDF terminé</h1></div>
      <p class="lead t-deep" style="line-height:24px">releve_novembre_2026.pdf · 8 pages · Simulation sans téléchargement réel.</p>
      <div class="filters" style="padding:8px 0"><a class="btn" data-go="export">Retour</a></div>`,
  },
  'help': {
    node: '5:34828', title: 'Comment pouvons-nous vous aider ?', pageTitle: false, nav: 'account',
    html: `
      <div class="page-title"><h1>Comment pouvons-nous vous aider ?</h1></div>
      <p class="lead t-deep" style="line-height:24px">Commande : ouvrez le détail puis ajustez la quantité. Catalogue : importez le modèle Excel. Dossier refusé : remplacez la pièce indiquée. Assistance : +225 27 22 44 80 10.</p>
      <div class="filters" style="padding:8px 0"><a class="btn" data-go="account">Retour</a></div>`,
  },

  /* États de liste (sans barre latérale) */
  'state-orders': {
    node: '5:34891', title: 'Commandes du jour · États de la liste', pageTitle: false, side: false,
    html: grossisteListStates('orders', 'Commandes du jour · États de la liste'),
  },
  'state-catalog': {
    node: '5:35063', title: 'Votre catalogue de gros · États de la liste', pageTitle: false, side: false,
    html: grossisteListStates('catalog', 'Votre catalogue de gros · États de la liste'),
  },
  'state-shops': {
    node: '5:35236', title: 'Vos boutiques clientes · États de la liste', pageTitle: false, side: false,
    html: grossisteListStates('shops', 'Vos boutiques clientes · États de la liste'),
  },
  'state-team': {
    node: '5:35396', title: 'Votre équipe commerciale · États de la liste', pageTitle: false, side: false,
    html: grossisteListStates('team', 'Votre équipe commerciale · États de la liste'),
  },
  'state-statements': {
    node: '5:35545', title: 'Ventes et versements · États de la liste', pageTitle: false, side: false,
    html: grossisteListStates('statements', 'Ventes et versements · États de la liste'),
  },

  /* Variantes ajoutées */
  'confirmed-adjust': {
    node: '5:68599', title: 'Commande confirmée', subtitle: 'Jeudi 26 novembre 2026 · Votre réseau de boutiques',
    html: `
      <span class="badge orange">En préparation</span>
      <div class="panel pale">Quantité ajustée : tomates 1 → 0 caisse. Motif : rupture au dépôt. Nouveau total : 35 000 F. La boutique a été informée.</div>
      <div class="panel">
        <p class="panel-title">Prochaines étapes logistiques</p>
        <div class="table" style="--cols:2">
          <div class="tr th"><div>Étape</div><div>Responsable</div></div>
          <div class="tr"><div>Préparer les produits</div><div>Sodimac Distribution</div></div>
          <div class="tr"><div>Charger la tournée T-08</div><div>Ibrahim Coulibaly</div></div>
        </div>
      </div>
      <div class="filters">
        <a class="btn" data-go="load">Ouvrir le bon</a>
        <a class="btn secondary" data-go="orders">Toutes les commandes</a>
      </div>`,
  },
  'inactive': {
    node: '5:77204', title: 'Boutiques sans commande · 14 jours', pageTitle: false, nav: 'shops',
    html: `
      <div class="page-title"><h1>Boutiques sans commande · 14 jours</h1></div>
      <p class="lead t-deep" style="line-height:24px">8 clientes à relancer · Exemple : Marché Adama, Abobo · Dernière commande le 08/11/2026.</p>
      <div class="panel">
        <p class="panel-title">Relance des boutiques clientes</p>
        <div class="table" style="--cols:4">
          <div class="tr th" style="border-bottom:0"><div>Boutique cliente</div><div>Quartier</div><div>Dernière commande</div><div>Total du mois</div></div>
          <div class="tr" style="border-bottom:0"><div>Marché Adama</div><div>Abobo</div><div>08/11/2026</div><div>95 000 F</div></div>
        </div>
      </div>
      <div class="filters" style="padding:8px 0"><a class="btn" data-go="shops">Retour</a></div>`,
  },
});
