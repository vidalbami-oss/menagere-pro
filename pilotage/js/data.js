/* Données du pilotage : état en mémoire, jeu de départ réaliste, intégration des événements de l'app,
   et simulateur. Remplacer seed() par un chargement API (GET /api/…) quand le back-end est prêt :
   le reste de l'interface ne lit que PL.db et réagit à PL.on('change'). */
(function () {
  const PL = (window.PL = window.PL || {});
  const A = 'assets/';
  const now = Date.now(), min = 60000;
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const uid = (p) => p + '-' + Math.random().toString(36).slice(2, 7).toUpperCase();
  const listeners = {};
  PL.on = (ev, fn) => { (listeners[ev] = listeners[ev] || []).push(fn); };
  PL.emit = (ev, x) => (listeners[ev] || []).forEach((fn) => fn(x));

  const COMMUNES = ['Cocody', 'Yopougon', 'Abobo', 'Adjamé', 'Marcory', 'Treichville', 'Koumassi', 'Plateau', 'Port-Bouët', 'Bingerville'];
  const PRENOMS = ['Awa', 'Fatou', 'Aya', 'Mariam', 'Adjoua', 'Rokia', 'Aminata', 'Affoué', 'Koffi', 'Moussa', 'Ibrahim', 'Yao', 'Kader', 'Yannick', 'Jean-Marc', 'Salif', 'Akissi', 'Bintou'];
  const NOMS = ['Traoré', 'Koné', 'Diabaté', 'Kouassi', 'N’Guessan', 'Ouattara', 'Coulibaly', 'Bamba', 'Yao', 'Gnagne', 'Cissé', 'Sanogo', 'Konan', 'Kouamé', 'Touré', 'Doumbia'];
  const person = () => `${pick(PRENOMS)} ${pick(NOMS)}`;
  const tel = () => `07 ${Math.floor(10 + Math.random() * 89)} ${Math.floor(10 + Math.random() * 89)} ${Math.floor(10 + Math.random() * 89)} ${Math.floor(10 + Math.random() * 89)}`;
  const ARTICLES = [['Riz parfumé · Sac 5 kg', 3500], ['Riz local · 1 kg', 550], ['Tomate fraîche · 1 kg', 1000], ['Oignon · 1 kg', 700], ['Huile végétale raffinée · 1 L', 1300], ['Sucre en poudre · 1 kg', 800], ['Lait en poudre · 400 g', 3000], ['Attiéké · Sachet', 200], ['Poisson fumé · Pièce', 1500], ['Piment frais · Tas', 200], ['Igname kponan · 1 kg', 600], ['Savon de ménage · Morceau', 250]];
  const LOTS = [['Riz parfumé brisé · Sac 25 kg', 14000], ['Huile végétale raffinée · Carton 12 × 1 L', 14800], ['Sucre en poudre · Sac 50 kg', 36000], ['Tomate fraîche · Caisse 25 kg', 20000], ['Oignon · Sac 25 kg', 14500], ['Lait en poudre · Carton 12 × 400 g', 34000], ['Concentré de tomate · Carton 24 boîtes', 15500]];

  /* ---------- Jeu de départ ---------- */
  function seed() {
    const db = { dossiers: [], commandes: [], feed: [], ruptures: [], chats: {}, listes: [], notifs: [], operateurs: [], audit: [], lots: [], majCatalogue: [], dispo: [], presence: { app: 0, pilotage: 0 } };
    const dos = (o) => db.dossiers.push(Object.assign({ id: uid('DOS'), statut: 'en_attente', source: 'simulation', checks: {} }, o));
    // grossistes : registre facultatif
    dos({ profil: 'grossiste', nom: 'Dépôt du Vivrier', responsable: 'Moussa Diabaté', tel: tel(), commune: 'Adjamé', adresse: 'Forum des marchés, allée B', geo: '5.36612, -4.02261 (± 18 m)', rccm: 'CI-ABJ-2019-B-14562', rccmVerifie: false, fichiers: { 'Registre du commerce': A + 'GRS-01.jpg', 'Pièce d’identité': null, 'Photo du dépôt': A + 'PHO-07.jpg' }, at: now - 46 * min });
    dos({ profil: 'grossiste', nom: 'Coopérative du Frais', responsable: 'Adjoua N’Guessan', tel: tel(), commune: 'Yopougon', adresse: 'Zone industrielle, après la station', geo: '5.33421, -4.08934 (± 30 m)', rccm: '', fichiers: { 'Pièce d’identité': null, 'Photo du dépôt': A + 'GRS-02.jpg' }, at: now - 95 * min });
    dos({ profil: 'grossiste', nom: 'Sodimac Distribution', responsable: 'Ibrahim Ouattara', tel: tel(), commune: 'Koumassi', adresse: 'Boulevard VGE', geo: '5.29811, -3.95102 (± 12 m)', rccm: 'CI-ABJ-2015-B-08811', rccmVerifie: true, statut: 'valide', fichiers: { 'Registre du commerce': A + 'GRS-01.jpg', 'Photo du dépôt': A + 'BAN-06.jpg' }, at: now - 3 * 1440 * min });
    // boutiques : photos + prix
    const arts = (n) => Array.from({ length: n }, () => { const [nom, ref] = pick(ARTICLES); const prix = Math.round(ref * (0.85 + Math.random() * 0.6) / 25) * 25; return { nom, prix, ref, photo: pick([A + 'PHO-03.jpg', A + 'PHO-05.jpg', A + 'SCR-07.jpg', A + 'SCR-10.jpg', null]), ok: null }; });
    dos({ profil: 'boutiquier', nom: 'Alimentation La Grâce', responsable: 'Fatou Koné', tel: tel(), commune: 'Cocody', adresse: 'Riviera 2, face pharmacie', fichiers: { 'Photo de la boutique': A + 'DEVANTURE.jpg' }, articles: arts(5), at: now - 22 * min });
    dos({ profil: 'boutiquier', nom: 'Chez Tantie Rose', responsable: 'Rokia Sanogo', tel: tel(), commune: 'Marcory', adresse: 'Zone 4, rue du marché', fichiers: { 'Photo de la boutique': A + 'DEVANTURE.jpg' }, articles: arts(3), at: now - 70 * min });
    dos({ profil: 'boutiquier', nom: 'Boutique Awa Traoré', responsable: 'Awa Traoré', tel: tel(), commune: 'Cocody', adresse: 'Riviera 2', statut: 'valide', fichiers: { 'Photo de la boutique': A + 'DEVANTURE.jpg' }, articles: arts(6), at: now - 9 * 1440 * min });
    // préparateurs
    dos({ profil: 'preparateur', nom: 'Aminata Bamba', tel: tel(), marche: 'Marché de Cocody', experience: '1 à 3 ans', fichiers: { 'Identité recto': null, 'Photo de soi': null, 'Justificatif de domicile': null }, at: now - 35 * min });
    dos({ profil: 'preparateur', nom: 'Salif Konan', tel: tel(), marche: 'Marché d’Adjamé', experience: 'Plus de 3 ans', fichiers: { 'Identité recto': null, 'Photo de soi': null }, at: now - 130 * min });
    // livreurs : vidéo de la moto
    dos({ profil: 'livreur', nom: 'Kader Cissé', tel: tel(), commune: 'Cocody', vehicule: 'Moto', immat: '4521 GH 01', permis: 'A-0098812', fichiers: { 'Vidéo de la moto': A + 'MOTO.jpg', 'Permis': null, 'Carte grise': null, 'Pièce d’identité': null }, videoDuree: 16, at: now - 18 * min });
    dos({ profil: 'livreur', nom: 'Yannick Gnagne', tel: tel(), commune: 'Yopougon', vehicule: 'Scooter', immat: '7810 KL 01', permis: 'A-0112930', fichiers: { 'Vidéo de la moto': A + 'MOTO.jpg', 'Permis': null, 'Carte grise': null, 'Pièce d’identité': null }, videoDuree: 4, at: now - 58 * min });
    dos({ profil: 'livreur', nom: 'Koffi Yao', tel: tel(), commune: 'Plateau', vehicule: 'Moto', immat: '1209 AB 01', permis: 'A-0076543', statut: 'valide', fichiers: { 'Vidéo de la moto': A + 'MOTO.jpg' }, videoDuree: 18, at: now - 20 * 1440 * min });
    // ménages : OTP + mot de passe
    // ménages : inscription par code SMS (sans mot de passe) + vérification facultative (photo, zone)
    [['Traoré', 'Awa', 'awa.traore@exemple.ci', 'Abidjan', true, { commune: 'Cocody', quartier: 'Riviera 2', repere: 'Portail bleu après la pharmacie' }],
     ['Koné', 'Aya', 'aya.kone@exemple.ci', 'Abidjan', false, { commune: 'Yopougon', quartier: 'Niangon' }],
     ['Coulibaly', 'Mariam', '', 'Abidjan', true, null],
     ['N’Guessan', 'Adjoua', 'adjoua.ng@exemple.ci', 'Bouaké', false, null],
     ['Bamba', 'Fatou', '', 'Abidjan', false, { commune: 'Marcory', quartier: 'Zone 4', repere: 'Face à la boulangerie' }],
     ['Kouassi', 'Rokia', 'rokia.k@exemple.ci', 'Grand-Bassam', false, null]]
      .forEach(([n, pr, mail, ville, photo, zone], i) => dos({ profil: 'menage', nomFamille: n, prenom: pr, nom: `${pr} ${n}`, email: mail, ville, tel: tel(), commune: zone ? zone.commune : '', otp: true, photo: photo ? 'avatar' : null, zone, statut: 'valide', fichiers: {}, at: now - (5 + i * 37) * min }));

    // commandes actives
    const st = ['verification', 'preparation', 'prete', 'en_route', 'arrive', 'livree'];
    for (let i = 0; i < 9; i++) {
      const s = st[i % st.length];
      db.commandes.push({ id: 'MP-' + (261127000 + 40 + i), client: pick(PRENOMS), quartier: pick(COMMUNES), montant: Math.round((3000 + Math.random() * 14000) / 25) * 25, statut: s, preparateur: pick(['Aminata B.', 'Salif K.', 'Bintou D.']), livreur: ['prete', 'en_route', 'arrive', 'livree'].includes(s) ? pick(['Kader C.', 'Koffi Y.', 'Ibrahim T.']) : '—', boutique: pick(['Alimentation La Grâce', 'Boutique Awa Traoré', 'Superette Riviera']), at: now - (8 + i * 11) * min, articles: 2 + (i % 5) });
    }
    // lots des grossistes
    LOTS.forEach(([nom, prix], i) => db.lots.push({ id: uid('LOT'), grossiste: pick(['Dépôt du Vivrier', 'Sodimac Distribution', 'Coopérative du Frais']), nom, prix, stock: [42, 8, 0, 120, 15, 3, 64][i], maj: now - (i * 23 + 4) * min }));
    // ruptures
    // suivi des remplacements : réponses des clients prévenus (acceptent / retirent)
    db.ruptures.push({ id: uid('RUP'), at: now - 14 * min, from: 'grossiste', auteur: 'Sodimac Distribution', item: 'Sucre en poudre · Sac 50 kg', repl: 'Sucre en morceaux · Carton 20 boîtes', touches: 12, acceptes: 7, retires: 2 });
    db.ruptures.push({ id: uid('RUP'), at: now - 31 * min, from: 'boutique', auteur: 'Alimentation La Grâce', item: 'Tomate fraîche · 1 kg', repl: 'Tomates en grappe · 1 kg', touches: 3, acceptes: 3, retires: 0 });
    db.ruptures.push({ id: uid('RUP'), at: now - 52 * min, from: 'grossiste', auteur: 'Dépôt du Vivrier', item: 'Oignon · Sac 25 kg', repl: '', touches: 5, acceptes: 0, retires: 2 });
    // disponibilités des articles en boutique (mises à jour en direct)
    db.dispo = [];
    [['Alimentation La Grâce', 'Tomate fraîche · 1 kg', 'epuise'], ['Alimentation La Grâce', 'Riz parfumé · Sac 5 kg', 'rayon'], ['Alimentation La Grâce', 'Huile végétale raffinée · 1 L', 'faible'],
     ['Boutique Awa Traoré', 'Lait en poudre · 400 g', 'rayon'], ['Boutique Awa Traoré', 'Sucre en poudre · 1 kg', 'faible'], ['Superette Riviera', 'Attiéké · Sachet', 'rayon'], ['Superette Riviera', 'Poisson fumé · Pièce', 'epuise']]
      .forEach(([boutique, article, statut], i) => db.dispo.push({ boutique, article, statut, maj: now - (i * 9 + 2) * min }));
    // listes magiques
    db.listes.push({ id: uid('LST'), client: 'Awa T.', mode: 'photo', text: '5 kg Riz, Huile, Oignons', photo: A + 'SCAN-exemple.jpg', at: now - 6 * min });
    db.listes.push({ id: uid('LST'), client: 'Mariam C.', mode: 'voice', text: 'deux kilos de tomates, un sac de cinq kilos de riz, une bouteille d’huile', at: now - 19 * min });
    db.listes.push({ id: uid('LST'), client: 'Aya K.', mode: 'write', text: '2 kg de tomates, 1 tas de piment frais, poulet de chair', at: now - 27 * min });
    db.listes.push({ id: uid('LST'), client: 'Adjoua N.', mode: 'scan', text: '3 boîtes de sardines, lait en poudre, pain', at: now - 44 * min });
    // chat anonyme
    db.chats['042.menagere-preparateur'] = [{ from: 'preparateur', text: 'Bonjour, les tomates sont finies. Je propose des tomates en grappe au même prix.', at: now - 12 * min }, { from: 'menagere', text: 'Oui, je valide le remplacement', at: now - 11 * min }];
    db.chats['042.livreur-menagere'] = [{ from: 'livreur', text: 'J’arrive dans 5 minutes', at: now - 4 * min }, { from: 'menagere', text: 'Appelle-moi au •• •• •• ••', at: now - 3 * min, masque: true }];
    db.chats['042.boutique-preparateur'] = [{ from: 'preparateur', text: 'Avez-vous du riz 5 kg ?', at: now - 25 * min }, { from: 'boutique', text: 'Oui, disponible en rayon', at: now - 24 * min }];
    // notifications reçues par les ménages
    db.notifs.push({ at: now - 12 * min, to: 'menagere', kind: 'validee', title: 'Ta commande est validée', text: 'Commande 042 en préparation.' });
    db.notifs.push({ at: now - 11 * min, to: 'menagere', kind: 'rupture', title: 'Tomate fraîche n’est plus disponible', text: 'Le préparateur propose : Tomates en grappe.' });
    db.notifs.push({ at: now - 4 * min, to: 'menagere', kind: 'route', title: 'Ton livreur est en route', text: 'Commande 042.' });
    // opérateurs
    db.operateurs = [
      { id: 'OP-1', nom: 'Sarah N’Guessan', role: 'Superviseure', zones: ['Toutes'], actif: true },
      { id: 'OP-2', nom: 'Didier Kouamé', role: 'Validation des dossiers', zones: ['Cocody', 'Plateau', 'Marcory'], actif: true },
      { id: 'OP-3', nom: 'Grâce Konan', role: 'Support et chat', zones: ['Yopougon', 'Abobo'], actif: true },
      { id: 'OP-4', nom: 'Hamed Touré', role: 'Logistique et livraisons', zones: ['Koumassi', 'Port-Bouët', 'Treichville'], actif: false },
    ];
    db.audit.push({ at: now - 2 * 1440 * min, operateur: 'Sarah N’Guessan', action: 'Dossier validé', cible: 'Sodimac Distribution (grossiste)', detail: 'Registre du commerce vérifié' });
    db.audit.push({ at: now - 50 * min, operateur: 'Didier Kouamé', action: 'Pièce demandée', cible: 'Chez Tantie Rose (boutique)', detail: 'Photo de la devanture floue' });
    // fil d'événements
    [['inscription', 'livreur', 'Nouveau dossier livreur', 'Kader Cissé · vidéo de la moto 16 s', 18], ['rupture', 'grossiste', 'Fin de stock', 'Sodimac Distribution · Sucre en poudre · Sac 50 kg', 14], ['commande', 'menagere', 'Commande validée', 'MP-261127042 · Awa · Cocody', 12], ['chat', 'menagere', 'Message (chat anonyme)', 'Client → Préparateur : Oui, je valide le remplacement', 11], ['liste_magique', 'menagere', 'Liste magique (photo)', 'Awa T. · 5 kg Riz, Huile, Oignons', 6]]
      .forEach(([type, role, title, text, m]) => db.feed.push({ id: uid('EV'), type, role, title, text, at: now - m * min, source: 'simulation' }));
    db.feed.sort((a, b) => b.at - a.at);
    // accusés de réception (sonnerie des commandes)
    db.accuses = [
      { id: 'livreur|042', role: 'livreur', commande: '042', statut: 'acceptee', delaiS: 12, at: now - 3 * min },
      { id: 'boutique|045', role: 'boutique', commande: '045', statut: 'sans_reponse', delaiS: 120, at: now - 7 * min },
      { id: 'preparateur|046', role: 'preparateur', commande: '046', statut: 'sonne', delaiS: null, at: now - 1 * min },
      { id: 'grossiste|MP-084', role: 'grossiste', commande: 'MP-084', statut: 'acceptee', delaiS: 31, at: now - 22 * min },
    ];
    return db;
  }
  PL.db = seed();

  /* ---------- Mode back-end : état réel fourni par GET /api/state ---------- */
  const ROLE_FR = { superviseur: 'Superviseure', validation: 'Validation des dossiers', support: 'Support et chat', logistique: 'Logistique et livraisons', conformite: 'Conformité (KYC · AML)', lecture: 'Lecture seule' };
  PL.loadState = function (st) {
    const keep = PL.db;
    PL.db = {
      dossiers: st.dossiers || [], commandes: st.commandes || [], ruptures: st.ruptures || [], dispo: st.dispo || [],
      majCatalogue: st.majCatalogue || [], lots: st.lots || [], listes: st.listes || [], notifs: st.notifs || [], chats: st.chats || {},
      accuses: st.accuses || [], feed: st.feed || [],
      operateurs: (st.operateurs || []).map((o) => ({ id: o.id, nom: o.nom, email: o.email, role: ROLE_FR[o.roleCode] || o.role, roleCode: o.roleCode, espaces: o.espaces, zones: o.zones, actif: o.actif })),
      audit: (st.audit || []).map((a) => ({ seq: a.seq, at: a.at, operateur: a.operateur, action: a.action, cible: a.cible, detail: a.detail })),
      presence: st.presence || keep.presence,
      conformite: st.conformite || { kyc: [], alertes: [], declarations: [], regles: [] },
    };
    PL.emit('change', 'state');
  };
  // événement reçu du serveur : ligne de fil immédiate (libellé calculé côté serveur), l'état suit
  PL.feedServer = function (ev) {
    const f = ev.feed || { title: ev.type, text: '', role: ev.role };
    if (PL.db.feed.some((x) => x.id === ev.id)) return;
    const e = { id: ev.id, type: ev.type === 'profil_menage' ? 'profil' : ev.type, role: f.role, title: f.title, text: f.text, at: ev.at, source: 'app', ref: ev.dossier };
    PL.db.feed.unshift(e); if (PL.db.feed.length > 300) PL.db.feed.length = 300;
    PL.emit('event', e); PL.emit('change', e.type);
  };
  PL.pushAudit = function (a) {
    if (PL.db.audit.some((x) => x.seq === a.seq)) return;
    PL.db.audit.unshift({ seq: a.seq, at: a.at, operateur: a.operateur, action: a.action, cible: a.cible, detail: a.detail });
    PL.emit('change', 'audit');
  };
  PL.ACCUSE = { sonne: 'Sonne', acceptee: 'Acceptée', coupee: 'Sonnerie coupée', sans_reponse: 'Sans réponse' };

  /* ---------- Fil d'événements ---------- */
  const ROLE_LABEL = { menagere: 'Ménage', menage: 'Ménage', boutique: 'Boutique', boutiquier: 'Boutique', grossiste: 'Grossiste', preparateur: 'Préparateur', livreur: 'Livreur', operations: 'Opérations', demo: 'Démo' };
  PL.ROLE_LABEL = ROLE_LABEL;
  function feed(type, role, title, text, source, ref) {
    const e = { id: uid('EV'), type, role, title, text, at: Date.now(), source, ref };
    PL.db.feed.unshift(e); if (PL.db.feed.length > 300) PL.db.feed.length = 300;
    PL.emit('event', e); PL.emit('change', type);
    return e;
  }
  PL.feed = feed;

  /* ---------- Événements venant de l'application (relais) ---------- */
  const nameOf = (d) => d.raison || d.boutique || [d.prenom, d.nom].filter(Boolean).join(' ') || 'Sans nom';
  PL.ingest = function (ev) {
    const d = ev.data || {}, src = ev.source || 'app';
    switch (ev.type) {
      case 'inscription': {
        const p = d.profil, x = d.data || {};
        const dossier = { id: uid('DOS'), profil: p, nom: nameOf(x), responsable: x.responsable || x.gerant || '', tel: x.tel ? String(x.tel).replace(/\D/g, '').replace(/(\d{2})(?=\d)/g, '$1 ') : '', commune: x.commune || '', adresse: x.adresse || '', geo: x.geo || '', rccm: x.rccm || '', marche: x.marche, experience: x.experience, vehicule: x.vehicule, immat: x.immat, permis: x.permis,
          articles: (x.articles || []).filter((a) => a.nom).map((a) => ({ nom: a.nom, prix: +String(a.prix).replace(/\D/g, ''), ref: refPrice(a.nom), photo: null, ok: null })),
          fichiers: Object.fromEntries(Object.values(d.fichiers || {}).map((n) => [n, null])), fichiersNoms: d.fichiers || {},
          otp: p === 'menage' ? !!x.otpOk : undefined, prenom: x.prenom, nomFamille: x.nom, email: x.email || '', ville: x.ville || '', photo: null, zone: null,
          statut: p === 'menage' ? 'valide' : 'en_attente', source: src, at: ev.at || Date.now(), checks: {} };
        PL.db.dossiers.unshift(dossier);
        feed('inscription', p, p === 'menage' ? 'Nouveau compte ménage' : `Nouveau dossier ${ROLE_LABEL[p].toLowerCase()}`, `${dossier.nom}${dossier.commune ? ' · ' + dossier.commune : ''}`, src, dossier.id);
        break;
      }
      case 'commande': PL.db.commandes.unshift({ id: d.id, client: d.client || 'Client', quartier: d.quartier || '', montant: d.total || 0, statut: 'verification', preparateur: '—', livreur: '—', boutique: '—', at: ev.at, articles: (d.items || []).length });
        feed('commande', 'menagere', 'Nouvelle commande', `${d.id} · ${d.client || ''}`, src, d.id); break;
      case 'commande_statut': { const o = PL.db.commandes.find((c) => c.id === d.id); if (o) o.statut = d.status; feed('commande', ev.role, 'Commande mise à jour', `${d.id} → ${d.status}`, src, d.id); break; }
      case 'rupture': {
        const item = d.item || d.title;
        // une même rupture prévient plusieurs personnes : on regroupe sur 2 minutes
        const same = PL.db.ruptures.find((r) => r.item === item && Math.abs(r.at - ev.at) < 120000);
        if (same) same.touches++; else PL.db.ruptures.unshift({ id: uid('RUP'), at: ev.at, from: ev.role || '', auteur: ROLE_LABEL[ev.role] || 'App', item, repl: d.repl || '', touches: 1, acceptes: 0, retires: 0, to: d.to });
        if (ev.role === 'boutique') setDispo('Boutique (app)', item, 'epuise');
        feed('rupture', ev.role, 'Article fini signalé', `${item}${d.repl ? ' → ' + d.repl : ''} (prévenu : ${ROLE_LABEL[d.to] || d.to})`, src); break;
      }
      case 'notification':
        PL.db.notifs.unshift({ at: ev.at, to: d.to, kind: d.kind, title: d.title, text: d.text });
        // réponse d'un client à un remplacement → suivi de la rupture correspondante
        if (d.kind === 'reponse' && /Remplacement accepté|Article retiré/.test(d.title)) {
          const r = PL.db.ruptures.find((x) => (d.text || '').toLowerCase().includes(String(x.repl || x.item).split(' · ')[0].toLowerCase())) || PL.db.ruptures[0];
          if (r) { if (/accepté/.test(d.title)) r.acceptes++; else r.retires++; }
        }
        feed('notification', d.to, `Notification · ${ROLE_LABEL[d.to] || d.to}`, `${d.title} · ${d.text}`, src); break;
      case 'chat': { const k = d.thread; (PL.db.chats[k] = PL.db.chats[k] || []).push({ from: d.from, text: d.text, at: ev.at, masque: /••/.test(d.text), demo: d.demo });
        feed('chat', d.from, 'Message (chat anonyme)', `${ROLE_LABEL[d.from]} : ${d.text}`, src, k); break; }
      case 'liste_magique': if (!d.text) break; {
        const last = PL.db.listes[0], client = d.client || 'Client (app)';
        if (last && last.source === 'app' && Date.now() - last.at < 60000) Object.assign(last, { text: d.text, mode: d.mode, at: ev.at, client, tel: d.tel });
        else PL.db.listes.unshift({ id: uid('LST'), client, tel: d.tel || '', mode: d.mode, text: d.text, at: ev.at, source: 'app' });
        // dernier mode utilisé, rattaché au compte du ménage (par le téléphone)
        const t = String(d.tel || '').replace(/\D/g, ''); const m = t && PL.db.dossiers.find((x) => x.profil === 'menage' && String(x.tel).replace(/\D/g, '') === t);
        if (m) { m.dernierMode = d.mode; m.modes = Object.assign({}, m.modes, { [d.mode]: ((m.modes || {})[d.mode] || 0) + 1 }); }
      }
        feed('liste_magique', 'menagere', `Liste magique (${MODE[d.mode] || d.mode})`, d.text.slice(0, 90), src); break;
      case 'liste_photo': { const l = PL.db.listes.find((x) => x.source === 'app') || (PL.db.listes.unshift({ id: uid('LST'), client: 'Client (app)', mode: 'photo', text: '', at: ev.at, source: 'app' }), PL.db.listes[0]); l.photo = d.image; l.mode = 'photo';
        feed('liste_magique', 'menagere', 'Photo de liste jointe', 'Pour le préparateur', src); break; }
      case 'profil_menage': {
        const t = String(d.tel || '').replace(/\D/g, '');
        let m = PL.db.dossiers.find((x) => x.profil === 'menage' && String(x.tel).replace(/\D/g, '') === t && t);
        if (!m) { m = { id: uid('DOS'), profil: 'menage', statut: 'valide', source: src, at: ev.at, checks: {}, fichiers: {}, tel: t.replace(/(\d{2})(?=\d)/g, '$1 ') }; PL.db.dossiers.unshift(m); }
        const hadPhoto = !!m.photo, hadZone = !!(m.zone && m.zone.commune);
        Object.assign(m, { prenom: d.prenom, nomFamille: d.nom, nom: [d.prenom, d.nom].filter(Boolean).join(' ') || m.nom, email: d.email || '', ville: d.ville || m.ville, otp: !!d.otp, photo: d.photo || null, zone: d.zone, commune: (d.zone && d.zone.commune) || m.commune, moment: d.moment, consigne: d.consigne, source: src });
        const what = [!hadPhoto && m.photo ? 'photo ajoutée' : '', !hadZone && m.zone && m.zone.commune ? 'zone renseignée' : ''].filter(Boolean).join(' · ') || 'profil mis à jour';
        feed('profil', 'menage', 'Vérification du profil ménage', `${m.nom} · ${what}`, src, m.id);
        break;
      }
      case 'session': feed('session', d.role, 'Connexion à l’application', `Profil : ${ROLE_LABEL[d.role] || 'accueil'}`, src); break;
      default: feed(ev.type, ev.role, ev.type, JSON.stringify(d).slice(0, 80), src);
    }
  };
  const MODE = { write: 'texte', scan: 'scan', voice: 'dictée', photo: 'photo' };
  PL.MODE = MODE;
  function refPrice(nom) { const n = nom.toLowerCase(); const a = ARTICLES.find(([x]) => n.includes(x.split(' · ')[0].toLowerCase().split(' ')[0])); return a ? a[1] : null; }

  function setDispo(boutique, article, statut) {
    const x = PL.db.dispo.find((y) => y.boutique === boutique && y.article === article);
    if (x) Object.assign(x, { statut, maj: Date.now() }); else PL.db.dispo.unshift({ boutique, article, statut, maj: Date.now() });
  }
  PL.DISPO = { rayon: 'En rayon', faible: 'Stock faible', epuise: 'Épuisé' };

  /* ---------- Simulateur : activité réaliste ---------- */
  const SIM = [
    () => { const role = pick(['grossiste', 'boutique', 'preparateur', 'livreur']), commande = String(40 + Math.floor(Math.random() * 60)).padStart(3, '0'); const st = Math.random() < 0.8 ? 'acceptee' : 'sans_reponse', delaiS = st === 'acceptee' ? 4 + Math.floor(Math.random() * 40) : 120;
      PL.db.accuses.unshift({ id: `${role}|${commande}`, role, commande, statut: st, delaiS, at: Date.now() }); PL.db.accuses.length = Math.min(PL.db.accuses.length, 200);
      feed('sonnerie', role, 'Accusé de réception', `${ROLE_LABEL[role]} · commande ${commande} · ${st === 'acceptee' ? `acceptée en ${delaiS} s` : 'sans réponse'}`, 'simulation'); },
    () => { const x = pick(PL.db.dispo); const next = { rayon: 'faible', faible: 'epuise', epuise: 'rayon' }[x.statut]; x.statut = next; x.maj = Date.now(); feed('dispo', 'boutique', 'Disponibilité mise à jour', `${x.boutique} · ${x.article} : ${PL.DISPO[next]}`, 'simulation'); },
    () => { const r = PL.db.ruptures.find((y) => y.repl && y.acceptes + y.retires < y.touches); if (!r) return; const ok = Math.random() < 0.75; if (ok) r.acceptes++; else r.retires++; feed('notification', 'menagere', ok ? 'Remplacement accepté' : 'Article retiré', `${r.item} → ${ok ? r.repl : 'retiré de la commande'}`, 'simulation'); },
    () => { const c = PL.db.commandes.find((o) => o.statut !== 'livree'); if (!c) return; const next = { verification: 'preparation', preparation: 'prete', prete: 'en_route', en_route: 'arrive', arrive: 'livree' }[c.statut]; c.statut = next; if (next === 'en_route' && c.livreur === '—') c.livreur = pick(['Kader C.', 'Koffi Y.']); feed('commande', next === 'en_route' || next === 'arrive' || next === 'livree' ? 'livreur' : 'preparateur', 'Commande mise à jour', `${c.id} · ${STATUT[next]}`, 'simulation', c.id); },
    () => { const id = 'MP-' + (261127000 + 60 + Math.floor(Math.random() * 900)); PL.db.commandes.unshift({ id, client: pick(PRENOMS), quartier: pick(COMMUNES), montant: Math.round((2500 + Math.random() * 15000) / 25) * 25, statut: 'verification', preparateur: '—', livreur: '—', boutique: pick(['Alimentation La Grâce', 'Boutique Awa Traoré']), at: Date.now(), articles: 2 + Math.floor(Math.random() * 6) }); feed('commande', 'menagere', 'Nouvelle commande', `${id} · ${PL.db.commandes[0].client} · ${PL.db.commandes[0].quartier}`, 'simulation', id); },
    () => { const l = pick(LOTS); PL.db.ruptures.unshift({ id: uid('RUP'), at: Date.now(), from: 'grossiste', auteur: pick(['Dépôt du Vivrier', 'Coopérative du Frais']), item: l[0], repl: '', touches: 2 + Math.floor(Math.random() * 14) }); const lot = PL.db.lots.find((x) => x.nom === l[0]); if (lot) { lot.stock = 0; lot.maj = Date.now(); } feed('rupture', 'grossiste', 'Fin de lot', l[0], 'simulation'); },
    () => { const [nom, ref] = pick(ARTICLES); const b = pick(['Alimentation La Grâce', 'Superette Riviera', 'Boutique Awa Traoré']); const prix = Math.round(ref * (0.9 + Math.random() * 0.5) / 25) * 25; PL.db.majCatalogue.unshift({ at: Date.now(), boutique: b, nom, avant: ref, apres: prix }); feed('catalogue', 'boutique', 'Prix modifié', `${b} · ${nom} : ${ref} F → ${prix} F`, 'simulation'); },
    () => { const k = pick(Object.keys(PL.db.chats)); const m = { from: k.includes('livreur') ? 'livreur' : 'preparateur', text: pick(['Commande prête', 'Je suis devant', 'Un article est fini, je propose un remplacement', 'J’arrive dans 5 minutes']), at: Date.now() }; PL.db.chats[k].push(m); feed('chat', m.from, 'Message (chat anonyme)', `${ROLE_LABEL[m.from]} : ${m.text}`, 'simulation', k); },
    () => { const p = pick(['livreur', 'boutiquier', 'preparateur']); const nom = p === 'boutiquier' ? pick(['Superette du Rond-point', 'Épicerie Bon Prix', 'Boutique du Carrefour']) : person(); PL.db.dossiers.unshift({ id: uid('DOS'), profil: p, nom, tel: tel(), commune: pick(COMMUNES), statut: 'en_attente', source: 'simulation', at: Date.now(), checks: {}, fichiers: p === 'livreur' ? { 'Vidéo de la moto': A + 'MOTO.jpg', 'Permis': null, 'Carte grise': null } : p === 'boutiquier' ? { 'Photo de la boutique': A + 'DEVANTURE.jpg' } : { 'Identité recto': null, 'Photo de soi': null }, articles: p === 'boutiquier' ? [{ nom: 'Riz parfumé · Sac 5 kg', prix: 3600, ref: 3500, photo: A + 'PHO-05.jpg', ok: null }] : undefined, vehicule: p === 'livreur' ? 'Moto' : undefined, videoDuree: p === 'livreur' ? 8 + Math.floor(Math.random() * 14) : undefined, marche: p === 'preparateur' ? 'Marché de Yopougon' : undefined }); feed('inscription', p, `Nouveau dossier ${ROLE_LABEL[p].toLowerCase()}`, nom, 'simulation', PL.db.dossiers[0].id); },
    () => { const n = person(); const [pr, nf] = n.split(' '); PL.db.dossiers.unshift({ id: uid('DOS'), profil: 'menage', nom: n, prenom: pr, nomFamille: nf, email: '', ville: pick(['Abidjan', 'Abidjan', 'Bouaké', 'Yamoussoukro']), tel: tel(), commune: '', otp: true, photo: null, zone: null, statut: 'valide', source: 'simulation', at: Date.now(), checks: {}, fichiers: {} }); feed('inscription', 'menage', 'Nouveau compte ménage', `${n} · code SMS validé`, 'simulation'); },
    () => { const t = pick(['3 sacs de riz, 2 L d’huile, sel', 'tomates, oignons, piment, gombo', 'lait en poudre, sucre, pain de mie']); PL.db.listes.unshift({ id: uid('LST'), client: pick(PRENOMS) + ' ' + pick(NOMS)[0] + '.', mode: pick(['write', 'voice', 'scan', 'photo']), text: t, at: Date.now() }); feed('liste_magique', 'menagere', `Liste magique (${MODE[PL.db.listes[0].mode]})`, t, 'simulation'); },
  ];
  const STATUT = { verification: 'À vérifier', preparation: 'En préparation', prete: 'Prête au retrait', en_route: 'En route', arrive: 'Livreur arrivé', livree: 'Livrée' };
  PL.STATUT = STATUT;
  let simT = 0;
  PL.simulate = function (on) {
    clearTimeout(simT);
    if (!on) return;
    const [a, b] = (window.PILOTAGE_CONFIG || {}).simulationEveryMs || [4000, 9000];
    const tick = () => { pick(SIM)(); simT = setTimeout(tick, a + Math.random() * (b - a)); };
    simT = setTimeout(tick, a);
  };
})();
