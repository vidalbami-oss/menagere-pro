/* Données du pilotage : état en mémoire, rempli uniquement par le serveur HQ (GET /api/state et flux temps réel).
   Aucune donnée fictive : tant que le serveur n'a pas répondu, les listes sont vides.
   Le reste de l'interface ne lit que PL.db et réagit à PL.on('change'). */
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

  /* ---------- État vide au démarrage ---------- */
  PL.db = { dossiers: [], commandes: [], feed: [], ruptures: [], chats: {}, listes: [], notifs: [], operateurs: [], audit: [], lots: [], majCatalogue: [], dispo: [], accuses: [], presence: { app: 0, pilotage: 0 }, conformite: { kyc: [], alertes: [], declarations: [], regles: [] } };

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
  const ROLE_LABEL = { menagere: 'Ménage', menage: 'Ménage', boutique: 'Boutique', boutiquier: 'Boutique', grossiste: 'Grossiste', preparateur: 'Préparateur', livreur: 'Livreur', operations: 'Opérations' };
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
  const STATUT = { verification: 'À vérifier', preparation: 'En préparation', prete: 'Prête au retrait', en_route: 'En route', arrive: 'Livreur arrivé', livree: 'Livrée' };
  PL.STATUT = STATUT;
})();
