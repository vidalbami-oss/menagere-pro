/* 06 · Opérations — web 1440 */

/* Composant Figma "listState" (Vide / Chargement / Hors connexion / Erreur), partagé par les écrans state-* */
function opsStateCards(list) {
  const card = (title, illu, text, extra = '') => `
        <div style="background:#fff;border:1px solid var(--bordure);border-radius:16px;padding:20px;display:flex;flex-direction:column;gap:12px;height:340px">
          <p class="fs18 sb" style="line-height:28px">${title}</p>
          <div style="background:var(--vert-pale);border-radius:12px;height:72px;padding:12px 16px;display:flex;align-items:center;gap:12px">${illu}</div>
          <p class="small">${text}</p>${extra}
        </div>`;
  const mark = (bg, color, txt, label, bar) => `
            <div style="width:48px;height:48px;border-radius:12px;background:${bg};color:${color};display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;flex:none">${txt}</div>
            <div class="stack-4" style="gap:6px;width:168px"><p class="small">${label}</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:${bar}"></i></div>`;
  const col = (label, inner, btn) => `
      <div style="display:flex;flex-direction:column">
        <p class="fs18 sb t-deep" style="line-height:28px;margin-bottom:14px">${label}</p>${inner}
        <a class="btn" style="margin-top:30px" data-go="${list}">${btn}</a>
      </div>`;
  return `
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,316px));gap:24px;margin-top:22px">
      ${col('Vide', card('Aucun élément', mark('#fff', 'var(--nuit)', '0', 'Liste vide', 'var(--vert)'), 'Votre liste est vide. Les nouveaux éléments apparaîtront ici.'), 'Réessayer')}
      ${col('Chargement', card('Chargement en cours', `
            <div class="stack-8" style="width:244px"><i class="skeleton" style="height:8px;width:210px;border-radius:4px"></i><i class="skeleton" style="height:8px;width:160px;border-radius:4px"></i><i class="skeleton" style="height:8px;width:190px;border-radius:4px"></i></div>`, 'Nous préparons votre liste. Encore un instant.'), 'Retour')}
      ${col('Hors connexion', card('Hors connexion', mark('var(--mangue)', 'var(--nuit)', '2', 'Actions en attente', 'var(--vert)'), 'Vérifiez votre connexion, puis réessayez de charger la liste.'), 'Réessayer')}
      ${col('Erreur', card('Chargement impossible', mark('var(--rouge)', '#fff', '!', 'Liste indisponible', 'var(--rouge)'), 'Réessayez. Si le problème persiste, contactez l’assistance.', `
          <a class="btn" data-go="${list}">Réessayer</a>`), 'Réessayer')}
    </div>
    <div class="filters" style="margin-top:40px">
      <a class="btn" data-go="${list}">Retour à la liste</a>
    </div>`;
}

MP.add('operations', {
  'dashboard': {
    node: '5:4870', title: 'Les opérations en direct', subtitle: 'Jeudi 26 novembre 2026 · Supervision Abidjan', nav: 'dashboard',
    html: `
      <div class="filters">
        <a class="btn secondary" data-go="districts">Quartier : tous</a>
        <a class="btn secondary" data-go="orders">Période : aujourd’hui</a>
        <a class="btn" data-go="alerts">6 alertes prioritaires</a>
      </div>
      <div class="kpis">
        <div class="kpi" style="border-radius:18px"><p class="kpi-label">Livraisons / tournées</p><p class="kpi-value">186 / 18</p><p class="kpi-note">142 livrées</p></div>
        <div class="kpi" style="border-radius:18px"><p class="kpi-label">Taux d’échec</p><p class="kpi-value">3,2 %</p><p class="kpi-note">Objectif &lt; 4 %</p></div>
        <div class="kpi" style="border-radius:18px"><p class="kpi-label">Taux de réachat</p><p class="kpi-value">72,4 %</p><p class="kpi-note">sur 30 jours</p></div>
        <div class="kpi" style="border-radius:18px"><p class="kpi-label">Panier moyen</p><p class="kpi-value">29 714 F</p><p class="kpi-note">+6,1 %</p></div>
        <div class="kpi" style="border-radius:18px"><p class="kpi-label">Commandes du jour</p><p class="kpi-value">214</p><p class="kpi-note">18 à confirmer</p></div>
        <div class="kpi" style="border-radius:18px"><p class="kpi-label">CA du jour</p><p class="kpi-value">6 358 796 F</p><p class="kpi-note">+11,8 %</p></div>
      </div>
      <div class="panel">
        <p class="panel-title">Commandes par jour · 7 jours</p>
        <div class="bars" style="height:98px;gap:28px" role="img" aria-label="Commandes par jour sur 7 jours, de 164 à 214">
          <i style="height:68.8px;max-width:120px;border-radius:6px" title="Ven. 20 · 172"></i>
          <i style="height:72.4px;max-width:120px;border-radius:6px" title="Sam. 21 · 181"></i>
          <i style="height:65.6px;max-width:120px;border-radius:6px" title="Dim. 22 · 164"></i>
          <i style="height:78.4px;max-width:120px;border-radius:6px" title="Lun. 23 · 196"></i>
          <i style="height:82px;max-width:120px;border-radius:6px" title="Mar. 24 · 205"></i>
          <i style="height:80.8px;max-width:120px;border-radius:6px" title="Mer. 25 · 202"></i>
          <i class="dark" style="height:85.6px;max-width:120px;border-radius:6px" title="Jeu. 26 · 214"></i>
        </div>
        <div class="bars small" style="gap:28px"><span class="grow" style="max-width:120px">Ven. 20</span><span class="grow" style="max-width:120px">Sam. 21</span><span class="grow" style="max-width:120px">Dim. 22</span><span class="grow" style="max-width:120px">Lun. 23</span><span class="grow" style="max-width:120px">Mar. 24</span><span class="grow" style="max-width:120px">Mer. 25</span><span class="grow" style="max-width:120px">Jeu. 26</span></div>
      </div>
      <div class="panel">
        <p class="panel-title">Tournées à surveiller</p>
        <div class="table" style="--cols:4">
          <div class="tr th"><div>Tournée</div><div>Progression</div><div>Retard</div><div>Livreur</div></div>
          <div class="tr" data-go="route"><div>T-08 · Cocody</div><div>9 / 14</div><div>+12 min</div><div>Fatou Bamba</div></div>
          <div class="tr" data-go="route"><div>T-12 · Yopougon</div><div>11 / 16</div><div>À l’heure</div><div>Koffi Yao</div></div>
        </div>
      </div>
      <div class="panel pale">Priorité : 2 paniers non acceptés depuis plus de 20 min · 1 paiement échoué · 3 réclamations ouvertes.</div>`,
  },

  /* Tournées */
  'routes': {
    node: '5:4930', title: 'Tournées en direct', subtitle: 'Jeudi 26 novembre 2026 · Supervision Abidjan', nav: 'routes',
    html: `
      <div class="filters">
        <a class="btn secondary" data-go="routes-map">Carte des tournées</a>
        <a class="btn secondary" data-go="districts">Quartier : tous</a>
        <a class="btn secondary" data-go="state-routes">États de la liste</a>
      </div>
      <div class="panel">
        <p class="panel-title">18 tournées en cours</p>
        <div class="table" style="--cols:5">
          <div class="tr th"><div>Tournée / quartier</div><div>Livreur</div><div>Arrêts livrés</div><div>Retard</div><div>Statut</div></div>
          <div class="tr" data-go="route"><div>T-08 · Cocody</div><div>Fatou Bamba</div><div>9 / 14</div><div>+12 min</div><div><span class="badge green">En route</span></div></div>
          <div class="tr" data-go="route"><div>T-12 · Yopougon</div><div>Koffi Yao</div><div>11 / 16</div><div>0 min</div><div><span class="badge green">En route</span></div></div>
          <div class="tr" data-go="route"><div>T-15 · Abobo</div><div>Aïcha Touré</div><div>8 / 12</div><div>+8 min</div><div><span class="badge green">En route</span></div></div>
          <div class="tr" data-go="route"><div>T-19 · Marcory</div><div>Issa Koné</div><div>0 / 10</div><div>0 min</div><div><span class="badge green">Prête</span></div></div>
        </div>
      </div>
      <div class="panel pale">Les positions et horaires affichés sont des données d’exemple, non un suivi GPS réel.</div>`,
  },

  /* Tournée — détail, contact, réattribution */
  'route': {
    node: '5:4990', title: 'Tournée T-08 · Cocody', subtitle: 'Jeudi 26 novembre 2026 · Supervision Abidjan',
    html: `
      <div class="panel pale">T-08 · Fatou Bamba · +225 07 88 41 23 09 · Véhicule CI 4582 AB · 9/14 arrêts · Retard 12 min.</div>
      <div class="panel">
        <p class="panel-title">Arrêts de la tournée</p>
        <div class="table" style="--cols:4">
          <div class="tr th"><div>Arrêt</div><div>Boutique</div><div>Horaire prévu</div><div>Statut</div></div>
          <div class="tr" data-go="reassign"><div>09</div><div>Chez Mariam</div><div>10:54</div><div><span class="badge deep">Livrée</span></div></div>
          <div class="tr" data-go="reassign"><div>10</div><div>Boutique Awa Traoré</div><div>11:20</div><div><span class="badge green">En route</span></div></div>
          <div class="tr" data-go="reassign"><div>11</div><div>Mini-market Soro</div><div>11:40</div><div><span class="badge green">Prête</span></div></div>
          <div class="tr" data-go="reassign"><div>12</div><div>Épicerie Diallo</div><div>12:00</div><div><span class="badge green">Prête</span></div></div>
        </div>
      </div>
      <div class="filters">
        <a class="btn" data-go="contact">Joindre le livreur</a>
        <a class="btn secondary" data-go="reassign">Réattribuer un arrêt</a>
      </div>`,
  },

  'contact': {
    node: '5:5050', title: 'Joindre le livreur', subtitle: 'Jeudi 26 novembre 2026 · Supervision Abidjan',
    html: `
      <div class="panel">
        <div class="grid2" style="gap:12px">
          <div class="field"><label>Livreuse de T-08</label><input class="input" style="width:320px;max-width:100%" value="Fatou Bamba"></div>
          <div class="field"><label>Téléphone</label><input class="input" type="tel" style="width:320px;max-width:100%" value="+225 07 88 41 23 09"></div>
          <div class="field"><label>Message</label><textarea class="input" rows="2" style="min-height:0;height:auto;resize:none">Bonjour, confirmez votre arrivée au prochain arrêt.</textarea></div>
        </div>
      </div>
      <div class="panel pale">Aperçu de communication : aucun appel ni message réel n’est envoyé depuis ce prototype.</div>
      <div class="filters">
        <a class="btn" data-go="contact-call">Appel · simulation</a>
        <a class="btn secondary" data-go="contact-message">Message · simulation</a>
        <a class="btn secondary" data-go="route">Retour à la tournée</a>
      </div>`,
  },

  'reassign': {
    node: '5:5110', title: 'Réattribuer un arrêt', subtitle: 'Jeudi 26 novembre 2026 · Supervision Abidjan',
    html: `
      <div class="panel">
        <div class="grid2" style="gap:12px">
          <div class="field"><label>Arrêt à réattribuer</label><input class="input" style="width:320px;max-width:100%" value="10 · Boutique Awa Traoré"></div>
          <div class="field"><label>Tournée actuelle</label><input class="input" style="width:320px;max-width:100%" value="T-08 · Fatou Bamba"></div>
          <div class="field"><label>Nouvelle tournée</label><input class="input" style="width:320px;max-width:100%" value="T-12 · Koffi Yao"></div>
          <div class="field"><label>Motif obligatoire</label><input class="input" style="width:320px;max-width:100%" value="Retard de la tournée T-08"></div>
        </div>
      </div>
      <div class="panel pale">T-12 dispose de 2 places. L’arrêt sera retiré de T-08 et ajouté à T-12.</div>
      <div class="filters">
        <a class="btn" data-go="reassigned">Confirmer la réattribution</a>
        <a class="btn secondary" data-go="route">Annuler</a>
      </div>`,
  },

  'reassigned': {
    node: '5:5170', title: 'Arrêt réattribué', subtitle: 'Jeudi 26 novembre 2026 · Supervision Abidjan',
    html: `
      <div class="panel pale">L’arrêt Boutique Awa Traoré est réattribué à T-12 · Koffi Yao. La boutique et les deux livreurs sont informés dans cette simulation.</div>
      <div class="filters">
        <a class="btn" data-go="routes">Revenir aux tournées</a>
      </div>`,
  },

  /* Alertes */
  'alerts': {
    node: '5:5230', title: 'Alertes à traiter', subtitle: 'Jeudi 26 novembre 2026 · Supervision Abidjan', nav: 'alerts',
    html: `
      <div class="filters">
        <a class="btn secondary" data-go="alerts-filter">Toutes les priorités</a>
        <a class="btn secondary" data-go="state-alerts">États de la liste</a>
      </div>
      <div class="panel">
        <p class="panel-title">6 alertes ouvertes</p>
        <div class="table" style="--cols:4">
          <div class="tr th"><div>Alerte</div><div>Référence</div><div>Ancienneté</div><div>Priorité</div></div>
          <div class="tr" data-go="alert"><div>Panier non accepté</div><div>MP-084</div><div>23 min</div><div>Haute</div></div>
          <div class="tr" data-go="alert"><div><span class="badge red">Livraison ratée</span></div><div>MP-076</div><div>18 min</div><div>Haute</div></div>
          <div class="tr" data-go="alert"><div>Réclamation produit</div><div>MP-069</div><div>42 min</div><div>Normale</div></div>
          <div class="tr" data-go="alert"><div>Paiement échoué</div><div>MP-063</div><div>12 min</div><div>Haute</div></div>
        </div>
      </div>`,
  },

  'alert': {
    node: '5:5290', title: 'Panier non accepté · 23 min', subtitle: 'Jeudi 26 novembre 2026 · Supervision Abidjan',
    html: `
      <div class="panel pale">MP-261126-084 · Panier non accepté depuis 23 minutes · Boutique Awa Traoré · Grossiste Sodimac Distribution.</div>
      <div class="panel">
        <p class="panel-title">Historique de l’alerte</p>
        <div class="table" style="--cols:2">
          <div class="tr th"><div>Heure</div><div>Événement</div></div>
          <div class="tr"><div>10:00</div><div>Commande reçue</div></div>
          <div class="tr"><div>10:20</div><div>Seuil de 20 minutes dépassé</div></div>
          <div class="tr"><div>10:23</div><div>Alerte ouverte</div></div>
        </div>
      </div>
      <div class="filters">
        <a class="btn" data-go="resolve">Traiter l’alerte</a>
        <a class="btn secondary" data-go="refund">Rembourser</a>
        <a class="btn secondary" data-go="reassign">Réattribuer</a>
      </div>`,
  },

  'resolve': {
    node: '5:5350', title: 'Traiter cette alerte', subtitle: 'Jeudi 26 novembre 2026 · Supervision Abidjan',
    html: `
      <div class="panel">
        <div class="grid2" style="gap:12px">
          <div class="field"><label>Action retenue</label><input class="input" style="width:320px;max-width:100%" value="Relancer le grossiste"></div>
          <div class="field"><label>Note de traitement</label><textarea class="input" rows="2" style="min-height:0;height:auto;resize:none">Stock confirmé par téléphone. Préparation sous 10 min.</textarea></div>
        </div>
      </div>
      <div class="filters">
        <a class="btn" data-go="resolved">Enregistrer le traitement</a>
        <a class="btn secondary" data-go="alert">Retour à l’alerte</a>
      </div>`,
  },

  'resolved': {
    node: '5:5410', title: 'Alerte traitée', subtitle: 'Jeudi 26 novembre 2026 · Supervision Abidjan',
    html: `
      <div class="panel pale">Alerte traitée par Sarah N’Guessan à 10 h 27. La relance est consignée dans l’historique.</div>
      <div class="filters">
        <a class="btn" data-go="alerts">Retour aux alertes</a>
      </div>`,
  },

  /* Commandes */
  'orders': {
    node: '5:5470', title: 'Toutes les commandes', subtitle: 'Jeudi 26 novembre 2026 · Supervision Abidjan', nav: 'orders',
    html: `
      <div class="panel">
        <div class="field" style="width:532px;max-width:100%"><label>Recherche téléphone ou numéro</label><input class="input" type="search" style="width:320px;max-width:100%" value="MP-261126-084 / +225 07 11 24 65 80"></div>
      </div>
      <div class="filters">
        <a class="btn" data-go="order">Rechercher</a>
        <a class="btn secondary" data-go="state-orders">États de la liste</a>
      </div>
      <div class="panel">
        <p class="panel-title">214 commandes aujourd’hui</p>
        <div class="table" style="--cols:5">
          <div class="tr th"><div>Commande</div><div>Boutique</div><div>Téléphone</div><div>Statut</div><div>Montant</div></div>
          <div class="tr" data-go="order"><div>MP-084</div><div>Boutique Awa Traoré</div><div>07 11 24 65 80</div><div><span class="badge orange">À confirmer</span></div><div>42 500 F</div></div>
          <div class="tr" data-go="order"><div>MP-083</div><div>Chez Mariam</div><div>07 45 32 10 82</div><div><span class="badge orange">En préparation</span></div><div>28 000 F</div></div>
          <div class="tr" data-go="order"><div>MP-076</div><div>Épicerie Diallo</div><div>05 82 66 10 12</div><div><span class="badge red">Livraison ratée</span></div><div>18 500 F</div></div>
          <div class="tr" data-go="order"><div>MP-063</div><div>Marché Adama</div><div>01 40 15 88 21</div><div><span class="badge red">Annulée</span></div><div>32 000 F</div></div>
        </div>
      </div>`,
  },

  'order': {
    node: '5:5530', title: 'Commande MP-261126-084', subtitle: 'Jeudi 26 novembre 2026 · Supervision Abidjan',
    html: `
      <div class="panel pale">MP-261126-084 · Boutique Awa Traoré · Sodimac Distribution · 42 500 F · Livraison 500 F · Paiement reçu 43 000 F.</div>
      <div class="panel">
        <p class="panel-title">Historique complet</p>
        <div class="table" style="--cols:3">
          <div class="tr th"><div>Heure</div><div>Événement</div><div>Acteur</div></div>
          <div class="tr"><div>10:00</div><div><span class="badge dark">Reçue</span></div><div>Awa Traoré</div></div>
          <div class="tr"><div>10:01</div><div>Paiement accepté</div><div>Mobile Money</div></div>
          <div class="tr"><div>10:23</div><div>À confirmer · relance</div><div>Sarah N’Guessan</div></div>
        </div>
      </div>
      <div class="filters">
        <a class="btn secondary" data-go="cancel">Annuler la commande</a>
        <a class="btn" data-go="refund">Rembourser</a>
        <a class="btn secondary" data-go="alert">Voir l’alerte</a>
      </div>`,
  },
  /* Annulation */
  'cancel': {
    node: '5:5590', title: 'Annuler la commande', subtitle: 'Jeudi 26 novembre 2026 · Supervision Abidjan',
    html: `
      <div class="panel">
        <div class="row wrap" style="gap:12px;align-items:flex-start">
          <div class="field" style="width:532px"><label>Commande</label><input class="input" style="width:320px" value="MP-261126-084"></div>
          <div class="field" style="width:532px"><label>Motif obligatoire</label><textarea class="input" rows="2" style="min-height:0;height:auto;resize:none">Demande de la boutique avant préparation</textarea></div>
          <div class="field" style="width:532px"><label>Note client</label><textarea class="input" rows="2" style="min-height:0;height:auto;resize:none">Commande en doublon confirmée par téléphone.</textarea></div>
        </div>
      </div>
      <div class="panel pale">Cette action fera passer la commande au statut Annulée. Le remboursement est une étape distincte.</div>
      <div class="filters">
        <a class="btn" data-go="cancelled">Confirmer l’annulation</a>
        <a class="btn secondary" data-go="order">Conserver la commande</a>
      </div>`,
  },
  'cancelled': {
    node: '5:5650', title: 'Commande annulée', subtitle: 'Jeudi 26 novembre 2026 · Supervision Abidjan',
    html: `
      <div class="panel pale">MP-261126-084 est annulée. Motif : demande de la boutique. Le remboursement de 43 000 F reste à traiter.</div>
      <div class="filters">
        <a class="btn" data-go="refund">Traiter le remboursement</a>
        <a class="btn secondary" data-go="orders">Retour aux commandes</a>
      </div>`,
  },
  /* Remboursement */
  'refund': {
    node: '5:5710', title: 'Rembourser une commande', subtitle: 'Jeudi 26 novembre 2026 · Supervision Abidjan',
    html: `
      <div class="panel">
        <div class="row wrap" style="gap:12px;align-items:flex-start">
          <div class="field" style="width:532px"><label>Montant payé</label><input class="input" style="width:320px" value="43 000 F"></div>
          <div class="field" style="width:532px"><label>Montant à rembourser</label><input class="input" style="width:320px" value="43 000 F"></div>
          <div class="field" style="width:532px"><label>Motif obligatoire</label><input class="input" style="width:320px" value="Annulation à la demande du client"></div>
          <div class="field" style="width:532px"><label>Moyen initial</label><input class="input" style="width:320px" value="Mobile Money · +225 07 11 24 65 80"></div>
        </div>
      </div>
      <div class="panel pale">Simulation uniquement. Aucun mouvement d’argent ni appel à un prestataire de paiement.</div>
      <div class="filters">
        <a class="btn" style="width:300px" data-go="refunded">Confirmer le remboursement</a>
        <a class="btn secondary" data-go="order">Annuler</a>
      </div>`,
  },
  'refunded': {
    node: '5:5770', title: 'Remboursement simulé', subtitle: 'Jeudi 26 novembre 2026 · Supervision Abidjan',
    html: `
      <div class="panel pale">Remboursement de 43 000 F simulé · REF-20261126-012 · Sarah N’Guessan · 26/11/2026 à 10 h 34.</div>
      <div class="filters">
        <a class="btn" data-go="orders">Retour aux commandes</a>
      </div>`,
  },

  /* Quartiers */
  'districts': {
    node: '5:5830', title: 'Quartiers et créneaux', subtitle: 'Jeudi 26 novembre 2026 · Supervision Abidjan', nav: 'districts',
    html: `
      <div class="filters">
        <a class="btn" data-go="district">Ouvrir un quartier</a>
        <a class="btn secondary" data-go="state-districts">États de la liste</a>
      </div>
      <div class="panel">
        <p class="panel-title">Zones desservies</p>
        <div class="table" style="--cols:4">
          <div class="tr th"><div>Quartier</div><div>Couverture</div><div>Créneaux</div><div>Boutiques actives</div></div>
          <div class="tr" data-go="district"><div>Cocody</div><div>Ouvert</div><div>3</div><div>86</div></div>
          <div class="tr" data-go="district"><div>Yopougon</div><div>Ouvert</div><div>3</div><div>104</div></div>
          <div class="tr" data-go="district"><div>Abobo</div><div>Ouvert</div><div>2</div><div>68</div></div>
          <div class="tr" data-go="district"><div>Bingerville</div><div>À ouvrir</div><div>0</div><div>12</div></div>
        </div>
      </div>`,
  },
  'district': {
    node: '5:5890', title: 'Cocody · Zone ouverte', subtitle: 'Jeudi 26 novembre 2026 · Supervision Abidjan',
    html: `
      <div class="panel pale">Cocody · Livraison active · 86 boutiques · 6 grossistes · 8 livreurs · Frais : 500 F · Minimum : 5 000 F.</div>
      <div class="panel">
        <div class="row wrap" style="gap:12px;align-items:flex-start">
          <div class="field" style="width:532px"><label>État du quartier</label><input class="input" style="width:320px" value="Ouvert aux commandes"></div>
          <div class="field" style="width:532px"><label>Responsable de zone</label><input class="input" style="width:320px" value="Sarah N’Guessan"></div>
          <div class="field" style="width:532px"><label>Heure limite</label><input class="input" style="width:320px" value="18:00"></div>
          <div class="field" style="width:532px"><label>Capacité quotidienne</label><input class="input" style="width:320px" value="120 arrêts"></div>
        </div>
      </div>
      <div class="filters">
        <a class="btn" data-go="slots">Voir les créneaux</a>
        <a class="btn secondary" data-go="shops">Boutiques actives</a>
        <a class="btn secondary" data-go="saved">Enregistrer l’ouverture</a>
      </div>`,
  },
  'slots': {
    node: '5:5950', title: 'Créneaux de livraison', subtitle: 'Jeudi 26 novembre 2026 · Supervision Abidjan',
    html: `
      <div class="panel">
        <p class="panel-title">Cocody · créneaux du jour</p>
        <div class="table" style="--cols:4">
          <div class="tr th"><div>Créneau</div><div>Capacité</div><div>Réservations</div><div>Disponibilité</div></div>
          <div class="tr"><div>08:00–11:00</div><div>40</div><div>38</div><div>Ouvert</div></div>
          <div class="tr"><div>11:00–14:00</div><div>40</div><div>32</div><div>Ouvert</div></div>
          <div class="tr"><div>14:00–17:00</div><div>40</div><div>40</div><div>Complet</div></div>
        </div>
      </div>
      <div class="panel">
        <div class="row wrap" style="gap:12px;align-items:flex-start">
          <div class="field" style="width:532px"><label>Créneau à modifier</label><input class="input" style="width:320px" value="11:00–14:00"></div>
          <div class="field" style="width:532px"><label>Capacité maximale</label><input class="input" style="width:320px" value="40 arrêts"></div>
        </div>
      </div>
      <div class="filters">
        <a class="btn" data-go="saved">Enregistrer le créneau</a>
        <a class="btn secondary" data-go="shops">Voir les boutiques</a>
      </div>`,
  },
  'shops': {
    node: '5:6010', title: 'Boutiques actives · Cocody', subtitle: 'Jeudi 26 novembre 2026 · Supervision Abidjan',
    html: `
      <div class="panel">
        <p class="panel-title">86 boutiques actives à Cocody</p>
        <div class="table" style="--cols:4">
          <div class="tr th"><div>Boutique</div><div>Responsable</div><div>Dernière commande</div><div>Statut</div></div>
          <div class="tr" data-go="shop-documents"><div>Boutique Awa Traoré</div><div>Awa Traoré</div><div>26/11/2026</div><div>Active</div></div>
          <div class="tr" data-go="shop-documents"><div>Chez Mariam</div><div>Mariam Diarra</div><div>26/11/2026</div><div>Active</div></div>
          <div class="tr" data-go="shop-documents"><div>Mini-market Soro</div><div>Adama Soro</div><div>25/11/2026</div><div>Active</div></div>
          <div class="tr" data-go="shop-documents"><div>Épicerie Diallo</div><div>Mamadou Diallo</div><div>24/11/2026</div><div>Active</div></div>
        </div>
      </div>
      <div class="filters">
        <a class="btn secondary" data-go="district">Retour au quartier</a>
      </div>`,
  },

  /* Validation des comptes */
  'validation': {
    node: '5:6070', title: 'Validation des comptes', subtitle: 'Jeudi 26 novembre 2026 · Supervision Abidjan', nav: 'validation',
    html: `
      <div class="filters">
        <a class="btn secondary" data-go="validation-shop">Boutiques · 12</a>
        <a class="btn secondary" data-go="documents">Grossistes · 4</a>
        <a class="btn secondary" data-go="validation-courier">Livreurs / préparateurs</a>
        <a class="btn secondary" data-go="state-validation">États de la liste</a>
      </div>
      <div class="panel">
        <p class="panel-title">28 dossiers à examiner</p>
        <div class="table" style="--cols:5">
          <div class="tr th"><div>Compte</div><div>Rôle</div><div>Référence</div><div>Dépôt</div><div>Pièces</div></div>
          <div class="tr" data-go="documents"><div>Sodimac Distribution</div><div>Grossiste</div><div>SD-18452</div><div>25/11/2026</div><div>2 documents</div></div>
          <div class="tr" data-go="shop-documents"><div>Boutique Awa Traoré</div><div>Boutique</div><div>BT-02814</div><div>26/11/2026</div><div>3 documents</div></div>
          <div class="tr" data-go="courier-documents"><div>Fatou Bamba</div><div>Livreuse</div><div>LV-01420</div><div>26/11/2026</div><div>3 documents</div></div>
          <div class="tr" data-go="loader-documents"><div>Ibrahim Coulibaly</div><div>Préparateur</div><div>PR-00218</div><div>26/11/2026</div><div>2 documents</div></div>
        </div>
      </div>`,
  },
  'documents': {
    node: '5:6130', title: 'Pièces du dossier', subtitle: 'Jeudi 26 novembre 2026 · Supervision Abidjan',
    html: `
      <div class="panel pale">Sodimac Distribution · Grossiste · SD-18452 · Moussa Diabaté · Cocody · +225 07 48 22 16 90.</div>
      <div class="panel">
        <p class="panel-title">Contrôle des justificatifs</p>
        <div class="table" style="--cols:3">
          <div class="tr th"><div>Document</div><div>Détail</div><div>Contrôle</div></div>
          <div class="tr" data-go="document-preview"><div>RCCM.pdf</div><div>CI-ABJ-2024-B-18452</div><div>Lisible · concordant</div></div>
          <div class="tr" data-go="document-preview"><div>depot.jpg</div><div>Rue des Jardins, Cocody</div><div>Adresse à confirmer</div></div>
        </div>
      </div>
      <div class="filters">
        <a class="btn" data-go="approve">Valider le compte</a>
        <a class="btn secondary" data-go="decision">Refuser avec motif</a>
        <a class="btn secondary" data-go="suspend">Suspendre</a>
      </div>`,
  },
  /* Validation comptes · décision */
  'decision': {
    node: '5:6190', title: 'Décision de validation', subtitle: 'Jeudi 26 novembre 2026 · Supervision Abidjan',
    html: `
      <div class="panel">
        <div class="row wrap" style="gap:12px;align-items:flex-start">
          <div class="field" style="width:532px"><label>Décision</label>
            <select class="input" style="width:320px"><option selected>Refus · justificatif incomplet</option><option>Validation après contrôle</option></select>
          </div>
          <div class="field" style="width:532px"><label>Motif obligatoire</label><textarea class="input" rows="2" style="min-height:0;height:auto;resize:none">Photo du dépôt illisible ; adresse non vérifiable.</textarea></div>
          <div class="field" style="width:532px"><label>Message au demandeur</label><textarea class="input" rows="2" style="min-height:0;height:auto;resize:none">Veuillez fournir une photo nette avec votre adresse visible.</textarea></div>
        </div>
      </div>
      <div class="filters">
        <a class="btn" data-go="rejected-confirm">Confirmer le refus</a>
        <a class="btn secondary" data-go="approve">Valider après contrôle</a>
        <a class="btn secondary" data-go="documents">Retour aux pièces</a>
      </div>`,
  },
  'reviewed': {
    node: '5:6250', title: 'Décision enregistrée', subtitle: 'Jeudi 26 novembre 2026 · Supervision Abidjan',
    html: `
      <div class="panel pale">La décision est enregistrée avec sa date, son auteur et le motif. Le demandeur reçoit une notification dans cette simulation.</div>
      <div class="filters">
        <a class="btn" data-go="validation">Retour aux dossiers</a>
      </div>`,
  },

  /* Paramètres */
  'settings': {
    node: '5:6310', title: 'Paramètres de service', subtitle: 'Jeudi 26 novembre 2026 · Supervision Abidjan', nav: 'settings',
    html: `
      <div class="panel">
        <div class="row wrap" style="gap:12px;align-items:flex-start">
          <div class="field" style="width:532px"><label>Frais de livraison</label><input class="input" style="width:320px" value="500 F"></div>
          <div class="field" style="width:532px"><label>Minimum de commande</label><input class="input" style="width:320px" value="5 000 F"></div>
          <div class="field" style="width:532px"><label>Commission grossiste (%)</label><input class="input" style="width:320px" value="À définir"></div>
          <div class="field" style="width:532px"><label>Commission plateforme (%)</label><input class="input" style="width:320px" value="À définir"></div>
        </div>
      </div>
      <div class="panel pale">Aucun taux de commission n’est présupposé. Renseignez uniquement les taux contractuellement validés.</div>
      <div class="filters">
        <a class="btn" data-go="saved">Enregistrer les paramètres</a>
        <a class="btn secondary" data-go="notifications">Notifications</a>
      </div>`,
  },
  'notifications': {
    node: '5:6370', title: 'Notifications en français', subtitle: 'Jeudi 26 novembre 2026 · Supervision Abidjan',
    html: `
      <div class="panel">
        <div class="row wrap" style="gap:12px;align-items:flex-start">
          <div class="field" style="width:532px"><label>Événement</label><input class="input" style="width:320px" value="Commande prête"></div>
          <div class="field" style="width:532px"><label>Titre</label><input class="input" style="width:320px" value="Votre commande est prête"></div>
          <div class="field" style="width:532px"><label>Message</label><textarea class="input" rows="2" style="min-height:0;height:auto;resize:none">Votre commande {numero} est prête pour la livraison.</textarea></div>
        </div>
      </div>
      <div class="panel pale">La variable {numero} est un exemple de substitution. Aucun message réel n’est envoyé.</div>
      <div class="filters">
        <a class="btn" data-go="saved">Enregistrer les messages</a>
        <a class="btn secondary" data-go="notification-preview">Aperçu notification</a>
      </div>`,
  },
  'saved': {
    node: '5:6430', title: 'Paramètres enregistrés', subtitle: 'Jeudi 26 novembre 2026 · Supervision Abidjan',
    html: `
      <div class="panel pale">Vos modifications ont été enregistrées dans cette simulation. Les nouveaux paramètres sont visibles dans le récapitulatif du service.</div>
      <div class="filters">
        <a class="btn" data-go="settings">Retour aux paramètres</a>
        <a class="btn secondary" data-go="districts">Retour aux quartiers</a>
      </div>`,
  },
  'suspend': {
    node: '5:6490', title: 'Suspendre un compte', subtitle: 'Jeudi 26 novembre 2026 · Supervision Abidjan',
    html: `
      <div class="panel">
        <div class="row wrap" style="gap:12px;align-items:flex-start">
          <div class="field" style="width:532px"><label>Compte concerné</label><input class="input" style="width:320px" value="Sodimac Distribution · SD-18452"></div>
          <div class="field" style="width:532px"><label>Motif obligatoire</label><textarea class="input" rows="2" style="min-height:0;height:auto;resize:none">Contrôle documentaire complémentaire</textarea></div>
          <div class="field" style="width:532px"><label>Durée / réexamen</label><input class="input" style="width:320px" value="48 h · réexamen le 28/11/2026"></div>
        </div>
      </div>
      <div class="panel pale">La suspension bloque les nouvelles commandes. Les commandes déjà en cours restent suivies par les opérations.</div>
      <div class="filters">
        <a class="btn" data-go="suspended">Confirmer la suspension</a>
        <a class="btn secondary" data-go="documents">Conserver le compte actif</a>
      </div>`,
  },

  /* Écrans complémentaires */
  'routes-map': {
    node: '5:35697', title: 'Carte des tournées · exemple', nav: 'routes',
    html: `
      <p class="p t-deep">T-08 : Cocody · 9/14 livraisons · +12 min. T-12 : Yopougon · 11/16 · à l’heure. Carte schématique, sans localisation réelle.</p>
      <a data-go="route" style="position:relative;display:block;width:100%;max-width:1088px;aspect-ratio:1088/420;overflow:hidden;container-type:inline-size" aria-label="Ouvrir la tournée T-08">
        <img src="assets/img/route-map-d9b284d7.svg" alt="Carte schématique des tournées" style="position:absolute;inset:0;width:100%;height:100%">
        <img src="assets/img/route-map-roads-c03d3533.svg" alt="" style="position:absolute;left:-0.25%;top:-2.78%;width:100.49%;height:104.93%;max-width:none">
        <img src="assets/img/route-line-cocody-a95b0529.svg" alt="" style="position:absolute;left:14.71%;top:53.57%;width:69.39%;height:20.24%">
        <img src="assets/img/route-line-yopougon-ec7f918a.svg" alt="" style="position:absolute;left:27.57%;top:16.67%;width:46.88%;height:17.85%">
        <img src="assets/img/route-stops-cocody-549276e9.svg" alt="" style="position:absolute;left:13.6%;top:50.71%;width:71.6%;height:25.96%">
        <img src="assets/img/route-stops-yopougon-7dc16c9e.svg" alt="" style="position:absolute;left:26.65%;top:14.29%;width:48.72%;height:22.61%">
        <span class="sb" style="position:absolute;left:8.27%;top:51.2%;color:#000;font-size:clamp(11px,1.66cqi,18px);white-space:nowrap">T-08 · Cocody</span>
        <span class="sb" style="position:absolute;left:52.39%;top:9.5%;color:#000;font-size:clamp(11px,1.66cqi,18px);white-space:nowrap">T-12 · Yopougon</span>
      </a>
      <div class="filters">
        <a class="btn" data-go="routes">Retour</a>
      </div>`,
  },
  'contact-call': {
    node: '5:35821', title: 'Appel au livreur · simulation',
    html: `
      <p class="p t-deep">Fatou Bamba · +225 07 88 41 23 09. Aucun appel téléphonique réel n’est établi.</p>
      <div class="filters">
        <a class="btn" data-go="contact">Retour</a>
      </div>`,
  },
  'contact-message': {
    node: '5:35888', title: 'Message préparé · simulation',
    html: `
      <p class="p t-deep">Bonjour, confirmez votre arrivée au prochain arrêt. Aperçu seulement : aucun SMS envoyé.</p>
      <div class="filters">
        <a class="btn" data-go="contact">Retour</a>
      </div>`,
  },
  'alerts-filter': {
    node: '5:35955', title: 'Alertes prioritaires', nav: 'alerts',
    html: `
      <p class="p t-deep">3 alertes hautes : 2 paniers non acceptés &gt; 20 minutes ; 1 paiement échoué.</p>
      <div class="panel">
        <p class="panel-title">3 alertes prioritaires</p>
        <div class="table" style="--cols:4">
          <div class="tr th"><div>Alerte</div><div>Référence</div><div>Ancienneté</div><div>Priorité</div></div>
          <div class="tr" data-go="alert"><div>Panier non accepté</div><div>MP-084</div><div>23 min</div><div>Haute</div></div>
          <div class="tr" data-go="alert"><div><span class="badge red">Livraison ratée</span></div><div>MP-076</div><div>18 min</div><div>Haute</div></div>
          <div class="tr" data-go="alert"><div>Paiement échoué</div><div>MP-063</div><div>12 min</div><div>Haute</div></div>
        </div>
      </div>
      <div class="filters">
        <a class="btn" data-go="alerts">Retour</a>
      </div>`,
  },
  'validation-shop': {
    node: '5:36118', title: 'Dossiers boutiques', nav: 'validation',
    html: `
      <p class="p t-deep">12 dossiers : identité, numéro de téléphone, photo de la boutique et adresse à vérifier.</p>
      <div class="filters" style="gap:20px">
        <a class="btn" data-go="validation">Retour</a>
        <a class="btn" data-go="shop-documents">Examiner un dossier</a>
      </div>`,
  },
  'validation-courier': {
    node: '5:36243', title: 'Livreurs et préparateurs', nav: 'validation',
    html: `
      <p class="p t-deep">12 dossiers : 7 livreurs, 5 préparateurs. Vérifiez identité, contact et pièces requises avant de décider.</p>
      <div class="filters" style="gap:20px">
        <a class="btn" data-go="validation">Retour</a>
        <a class="btn" data-go="courier-documents">Examiner un dossier</a>
        <a class="btn secondary" style="width:280px" data-go="loader-documents">Dossier préparateur</a>
      </div>`,
  },
  'document-preview': {
    node: '5:36368', title: 'Aperçu des justificatifs',
    html: `
      <p class="p t-deep">RCCM : CI-ABJ-2024-B-18452. Nom : Sodimac Distribution. Adresse du dépôt à confirmer sur la seconde pièce.</p>
      <div class="filters">
        <a class="btn" data-go="documents">Retour</a>
      </div>`,
  },
  'approve': {
    node: '5:36456', title: 'Compte validé', nav: 'validation',
    html: `
      <p class="p t-deep">Sodimac Distribution est validée. Décision par Sarah N’Guessan, le 26/11/2026 à 10 h 42.</p>
      <div class="filters">
        <a class="btn" data-go="validation">Retour</a>
      </div>`,
  },
  'rejected-confirm': {
    node: '5:36579', title: 'Compte refusé avec motif', nav: 'validation',
    html: `
      <p class="p t-deep">Motif transmis : photo du dépôt illisible. Le demandeur peut soumettre une nouvelle pièce.</p>
      <div class="filters">
        <a class="btn" data-go="validation">Retour</a>
      </div>`,
  },
  'notification-preview': {
    node: '5:36702', title: 'Aperçu du message',
    html: `
      <p class="p t-deep">Votre commande MP-084 est prête pour la livraison. Aucun envoi réel.</p>
      <div class="filters">
        <a class="btn" data-go="notifications">Retour</a>
      </div>`,
  },
  'suspended': {
    node: '5:36770', title: 'Compte suspendu', nav: 'validation',
    html: `
      <p class="p t-deep">Sodimac Distribution · Nouvelles commandes bloquées · Réexamen le 28/11/2026 · Commandes en cours conservées.</p>
      <div class="filters">
        <a class="btn" data-go="validation">Retour</a>
      </div>`,
  },

  /* États des listes (sans barre latérale) */
  'state-routes': {
    node: '5:36893', title: 'Tournées en direct · États de la liste', side: false,
    html: `
      <p class="p t-deep">Vue des quatre états de cette liste · démonstration</p>${opsStateCards('routes')}`,
  },
  'state-alerts': {
    node: '5:37069', title: 'Alertes à traiter · États de la liste', side: false,
    html: `
      <p class="p t-deep">Vue des quatre états de cette liste · démonstration</p>${opsStateCards('alerts')}`,
  },
  'state-orders': {
    node: '5:37232', title: 'Toutes les commandes · États de la liste', side: false,
    html: `
      <p class="p t-deep">Vue des quatre états de cette liste · démonstration</p>${opsStateCards('orders')}`,
  },
  'state-districts': {
    node: '5:37408', title: 'Quartiers et créneaux · États de la liste', side: false,
    html: `
      <p class="p t-deep">Vue des quatre états de cette liste · démonstration</p>${opsStateCards('districts')}`,
  },
  'state-validation': {
    node: '5:37571', title: 'Validation des comptes · États de la liste', side: false,
    html: `
      <p class="p t-deep">Vue des quatre états de cette liste · démonstration</p>${opsStateCards('validation')}`,
  },

  /* Dossiers par rôle : boutique, livreur, préparateur */
  'shop-documents': {
    node: '5:69220', title: 'Pièces du dossier', subtitle: 'Jeudi 26 novembre 2026 · Supervision Abidjan',
    html: `
      <div class="panel pale">Boutique Awa Traoré · boutique · BT-02814 · Moussa Diabaté · Cocody · +225 07 48 22 16 90.</div>
      <div class="panel">
        <p class="panel-title">Contrôle des justificatifs</p>
        <div class="table" style="--cols:3">
          <div class="tr th"><div>Document</div><div>Détail</div><div>Contrôle</div></div>
          <div class="tr" data-go="document-preview"><div>CNI.pdf</div><div>BT-02814</div><div>Lisible · concordant</div></div>
          <div class="tr" data-go="document-preview"><div>photo_boutique.jpg</div><div>Rue des Jardins, Cocody</div><div>Adresse à confirmer</div></div>
        </div>
      </div>
      <div class="filters">
        <a class="btn" data-go="shop-approve">Valider le compte</a>
        <a class="btn secondary" data-go="shop-decision">Refuser avec motif</a>
        <a class="btn secondary" data-go="reviewed">Suspendre</a>
      </div>`,
  },
  'shop-decision': {
    node: '5:69315', title: 'Décision de validation', subtitle: 'Jeudi 26 novembre 2026 · Supervision Abidjan',
    html: `
      <div class="panel">
        <div class="row wrap" style="gap:12px;align-items:flex-start">
          <div class="field" style="width:532px"><label>Décision</label>
            <select class="input" style="width:320px"><option selected>Refus · justificatif incomplet</option><option>Validation après contrôle</option></select>
          </div>
          <div class="field" style="width:532px"><label>Motif obligatoire</label><textarea class="input" rows="2" style="min-height:0;height:auto;resize:none">Photo du dépôt illisible ; adresse non vérifiable.</textarea></div>
          <div class="field" style="width:532px"><label>Message au demandeur</label><textarea class="input" rows="2" style="min-height:0;height:auto;resize:none">Veuillez fournir une photo nette avec votre adresse visible.</textarea></div>
        </div>
      </div>
      <div class="filters">
        <a class="btn" data-go="reviewed">Confirmer le refus</a>
        <a class="btn secondary" data-go="shop-approve">Valider après contrôle</a>
        <a class="btn secondary" data-go="shop-documents">Retour aux pièces</a>
      </div>`,
  },
  'shop-approve': {
    node: '5:69396', title: 'Compte validé', nav: 'validation',
    html: `
      <p class="p t-deep">Boutique Awa Traoré est validée. Décision par Sarah N’Guessan, le 26/11/2026 à 10 h 42.</p>
      <div class="filters">
        <a class="btn" data-go="validation">Retour</a>
      </div>`,
  },
  'courier-documents': {
    node: '5:69458', title: 'Pièces du dossier', subtitle: 'Jeudi 26 novembre 2026 · Supervision Abidjan',
    html: `
      <div class="panel pale">Fatou Bamba · livreuse · LV-01420 · Moussa Diabaté · Cocody · +225 07 48 22 16 90.</div>
      <div class="panel">
        <p class="panel-title">Contrôle des justificatifs</p>
        <div class="table" style="--cols:3">
          <div class="tr th"><div>Document</div><div>Détail</div><div>Contrôle</div></div>
          <div class="tr" data-go="document-preview"><div>CNI.pdf</div><div>LV-01420</div><div>Lisible · concordant</div></div>
          <div class="tr" data-go="document-preview"><div>permis.pdf</div><div>Rue des Jardins, Cocody</div><div>Adresse à confirmer</div></div>
        </div>
      </div>
      <div class="filters">
        <a class="btn" data-go="courier-approve">Valider le compte</a>
        <a class="btn secondary" data-go="courier-decision">Refuser avec motif</a>
        <a class="btn secondary" data-go="reviewed">Suspendre</a>
      </div>`,
  },
  'courier-decision': {
    node: '5:69553', title: 'Décision de validation', subtitle: 'Jeudi 26 novembre 2026 · Supervision Abidjan',
    html: `
      <div class="panel">
        <div class="row wrap" style="gap:12px;align-items:flex-start">
          <div class="field" style="width:532px"><label>Décision</label>
            <select class="input" style="width:320px"><option selected>Refus · justificatif incomplet</option><option>Validation après contrôle</option></select>
          </div>
          <div class="field" style="width:532px"><label>Motif obligatoire</label><textarea class="input" rows="2" style="min-height:0;height:auto;resize:none">Photo du dépôt illisible ; adresse non vérifiable.</textarea></div>
          <div class="field" style="width:532px"><label>Message au demandeur</label><textarea class="input" rows="2" style="min-height:0;height:auto;resize:none">Veuillez fournir une photo nette avec votre adresse visible.</textarea></div>
        </div>
      </div>
      <div class="filters">
        <a class="btn" data-go="reviewed">Confirmer le refus</a>
        <a class="btn secondary" data-go="courier-approve">Valider après contrôle</a>
        <a class="btn secondary" data-go="courier-documents">Retour aux pièces</a>
      </div>`,
  },
  'courier-approve': {
    node: '5:69634', title: 'Compte validé', nav: 'validation',
    html: `
      <p class="p t-deep">Fatou Bamba est validée. Décision par Sarah N’Guessan, le 26/11/2026 à 10 h 42.</p>
      <div class="filters">
        <a class="btn" data-go="validation">Retour</a>
      </div>`,
  },
  'loader-documents': {
    node: '5:69696', title: 'Pièces du dossier', subtitle: 'Jeudi 26 novembre 2026 · Supervision Abidjan',
    html: `
      <div class="panel pale">Ibrahim Coulibaly · préparateur · PR-00218 · Moussa Diabaté · Cocody · +225 07 48 22 16 90.</div>
      <div class="panel">
        <p class="panel-title">Contrôle des justificatifs</p>
        <div class="table" style="--cols:3">
          <div class="tr th"><div>Document</div><div>Détail</div><div>Contrôle</div></div>
          <div class="tr" data-go="document-preview"><div>CNI.pdf</div><div>PR-00218</div><div>Lisible · concordant</div></div>
          <div class="tr" data-go="document-preview"><div>attestation.pdf</div><div>Rue des Jardins, Cocody</div><div>Adresse à confirmer</div></div>
        </div>
      </div>
      <div class="filters">
        <a class="btn" data-go="loader-approve">Valider le compte</a>
        <a class="btn secondary" data-go="loader-decision">Refuser avec motif</a>
        <a class="btn secondary" data-go="reviewed">Suspendre</a>
      </div>`,
  },
  'loader-decision': {
    node: '5:69791', title: 'Décision de validation', subtitle: 'Jeudi 26 novembre 2026 · Supervision Abidjan',
    html: `
      <div class="panel">
        <div class="row wrap" style="gap:12px;align-items:flex-start">
          <div class="field" style="width:532px"><label>Décision</label>
            <select class="input" style="width:320px"><option selected>Refus · justificatif incomplet</option><option>Validation après contrôle</option></select>
          </div>
          <div class="field" style="width:532px"><label>Motif obligatoire</label><textarea class="input" rows="2" style="min-height:0;height:auto;resize:none">Photo du dépôt illisible ; adresse non vérifiable.</textarea></div>
          <div class="field" style="width:532px"><label>Message au demandeur</label><textarea class="input" rows="2" style="min-height:0;height:auto;resize:none">Veuillez fournir une photo nette avec votre adresse visible.</textarea></div>
        </div>
      </div>
      <div class="filters">
        <a class="btn" data-go="reviewed">Confirmer le refus</a>
        <a class="btn secondary" data-go="loader-approve">Valider après contrôle</a>
        <a class="btn secondary" data-go="loader-documents">Retour aux pièces</a>
      </div>`,
  },
  'loader-approve': {
    node: '5:69872', title: 'Compte validé', nav: 'validation',
    html: `
      <p class="p t-deep">Ibrahim Coulibaly est validée. Décision par Sarah N’Guessan, le 26/11/2026 à 10 h 42.</p>
      <div class="filters">
        <a class="btn" data-go="validation">Retour</a>
      </div>`,
  },
});
