/* Événements de l'application : validation → déduplication → journal (events) → projection dans les tables.
   Même événement reçu deux fois (nouvel essai, double canal) : ignoré grâce à l'identifiant unique. */
const crypto = require('crypto');
const { all, get, run, tx, json } = require('./db');
const { signedFileUrl, inScope } = require('./security');
const aml = require('./aml');

const s = (v, n = 200) => (v == null ? null : String(v).slice(0, n));
const int = (v) => { const n = Math.round(+String(v == null ? '' : v).replace(/[^\d.-]/g, '')); return Number.isFinite(n) ? n : 0; };
const digits = (t) => String(t || '').replace(/\D/g, '').slice(-10);
const fmtTel = (t) => digits(t).replace(/(\d{2})(?=\d)/g, '$1 ');
const PROFILS = ['menage', 'boutiquier', 'grossiste', 'preparateur', 'livreur'];
const MODES = ['write', 'photo', 'scan', 'voice'];
const ROLE_PROFIL = { menagere: 'menage', boutique: 'boutiquier', grossiste: 'grossiste', preparateur: 'preparateur', livreur: 'livreur' };

/* ---------- Validation (contrat d'entrée) ---------- */
const TYPES = {
  inscription: (d) => PROFILS.includes(d.profil) && d.data && typeof d.data === 'object',
  profil_menage: (d) => digits(d.tel).length >= 8,
  commande: (d) => !!d.id,
  commande_statut: (d) => !!d.id && !!d.status,
  rupture: (d) => !!(d.item || d.title),
  notification: (d) => !!d.title,
  chat: (d) => !!d.thread && !!d.from && !!d.text,
  liste_magique: (d) => MODES.includes(d.mode),
  liste_photo: () => true,
  prix: (d) => !!d.boutique && !!d.article && d.apres != null,
  dispo: (d) => !!d.boutique && !!d.article && ['rayon', 'faible', 'epuise'].includes(d.statut),
  lot: (d) => !!d.grossiste && !!d.nom,
  session: () => true,
  // vérification d'identité (KYC) envoyée depuis l'application
  kyc: (d) => PROFILS.includes(d.profil) && digits(d.tel).length >= 8,
  // sonnerie des commandes : sonne → acceptee | coupee | sans_reponse
  sonnerie: (d) => ['grossiste', 'boutique', 'preparateur', 'livreur'].includes(d.role) && !!d.commande && ['sonne', 'acceptee', 'coupee', 'sans_reponse'].includes(d.statut),
};
function validate(e) {
  if (!e || typeof e !== 'object') return 'événement invalide';
  if (!TYPES[e.type]) return `type inconnu : ${e.type}`;
  if (!TYPES[e.type](e.data || {})) return `données incomplètes pour ${e.type}`;
  if (JSON.stringify(e.data || {}).length > 600000) return 'événement trop volumineux';
  return null;
}

/* ---------- Réception ---------- */
function receive(e, source) {
  const err = validate(e); if (err) return { ok: false, error: err };
  const ev = { id: s(e.id, 80) || crypto.randomUUID(), type: e.type, role: s(e.role, 20), source, at: +e.at || Date.now(), data: e.data || {} };
  return tx(() => {
    const r = run('INSERT OR IGNORE INTO events (id, type, role, source, at, received_at, data) VALUES (?,?,?,?,?,?,?)', ev.id, ev.type, ev.role, ev.source, ev.at, Date.now(), JSON.stringify(ev.data));
    if (!r.changes) return { ok: true, duplicate: true };
    ev.seq = Number(r.lastInsertRowid);
    project(ev);
    ev.amlAlertes = aml.evaluate(ev); // règles anti-blanchiment, dans la même transaction
    return { ok: true, event: ev };
  });
}

/* ---------- Projection ---------- */
const dossierId = (evId) => 'DOS-' + crypto.createHash('sha1').update(evId).digest('hex').slice(0, 10).toUpperCase();
function upsertDossier(id, profil, nom, tel, commune, at) {
  run(`INSERT INTO dossiers (id, profil, statut, nom, tel, commune, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?)
       ON CONFLICT(id) DO UPDATE SET nom = excluded.nom, tel = excluded.tel, commune = COALESCE(excluded.commune, dossiers.commune), updated_at = excluded.updated_at`,
  id, profil, profil === 'menage' ? 'valide' : 'en_attente', nom, tel, commune, at, at);
}
const GEO = /(-?\d+\.\d+),\s*(-?\d+\.\d+)(?:\s*\(±\s*(\d+))?/;
function linkFiles(dossier, ids) { Object.entries(ids || {}).forEach(([, fid]) => run('UPDATE fichiers SET dossier_ref = ? WHERE id = ?', dossier, s(fid, 40))); }

function project(ev) {
  const d = ev.data, at = ev.at;
  switch (ev.type) {
    case 'inscription': {
      const x = d.data, p = d.profil, ids = d.fichiersIds || {};
      if (p === 'menage') { menage({ nom: x.nom, prenom: x.prenom, email: x.email, ville: x.ville, tel: x.tel, otp: !!x.otpOk }, at); break; }
      const id = dossierId(ev.id);
      const nom = p === 'grossiste' ? x.raison : p === 'boutiquier' ? x.boutique : [x.prenom, x.nom].filter(Boolean).join(' ');
      upsertDossier(id, p, s(nom || 'Sans nom', 120), digits(x.tel), s(x.commune, 60), at);
      linkFiles(id, ids);
      if (p === 'grossiste') {
        const g = GEO.exec(x.geo || '') || [];
        run('INSERT OR REPLACE INTO grossistes (dossier_id, raison_sociale, responsable, adresse, geo_lat, geo_lng, geo_precision_m, rccm) VALUES (?,?,?,?,?,?,?,?)',
          id, s(x.raison, 120), s(x.responsable, 120), s(x.adresse), g[1] ? +g[1] : null, g[2] ? +g[2] : null, g[3] ? +g[3] : null, s(x.rccm, 60) || null);
      } else if (p === 'boutiquier') {
        run('INSERT OR REPLACE INTO boutiques (dossier_id, nom, gerant, adresse, photo_file_id) VALUES (?,?,?,?,?)', id, s(x.boutique, 120), s(x.gerant, 120), s(x.adresse), s(ids.photo_boutique, 40) || null);
        (x.articles || []).filter((a) => a && a.nom).slice(0, 200).forEach((a, i) => run('INSERT INTO articles (dossier_id, nom, prix, prix_reference, photo_file_id) VALUES (?,?,?,?,?)', id, s(a.nom, 120), int(a.prix), refPrice(a.nom), s(ids['art_' + i], 40) || null));
      } else if (p === 'preparateur') run('INSERT OR REPLACE INTO preparateurs (dossier_id, marche, experience) VALUES (?,?,?)', id, s(x.marche, 80), s(x.experience, 40));
      else if (p === 'livreur') run('INSERT OR REPLACE INTO livreurs (dossier_id, vehicule, immatriculation, permis, video_file_id, video_duree_s) VALUES (?,?,?,?,?,?)', id, ['Moto', 'Scooter', 'Vélo'].includes(x.vehicule) ? x.vehicule : null, s(x.immat, 30), s(x.permis, 40), s(ids.video_moto, 40) || null, d.videoDuree ? +d.videoDuree : null);
      ev.dossier = id;
      // identité du professionnel (étape « Identité » de l'inscription) → KYC + criblage
      if (x.pieceNum || x.pieceType) ev.kyc = aml.upsertKyc({ profil: p, tel: x.tel, nom: p === 'grossiste' ? x.responsable : p === 'boutiquier' ? x.gerant : [x.prenom, x.nom].filter(Boolean).join(' '), naissance: x.naissance, nationalite: x.nationalite, pieceType: x.pieceType, pieceNum: x.pieceNum, expiration: x.expiration, ppe: x.ppe, ppeFonction: x.ppeFonction, fonds: x.fonds, geste: x.geste, consentement: !!x.consentKyc, fichiersIds: { piece: ids.id_doc || ids.id_recto, selfie: ids.selfie } }, at, { dossier: id, raison: x.raison || x.boutique });
      break;
    }
    case 'kyc': ev.kyc = aml.upsertKyc(d, at, { dossier: d.profil === 'menage' ? 'MEN-' + digits(d.tel) : null }); break;
    case 'profil_menage': ev.dossier = menage(d, at); break;
    case 'commande':
      run(`INSERT INTO commandes (id, client, quartier, montant, statut, articles, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?)
           ON CONFLICT(id) DO UPDATE SET montant = excluded.montant, updated_at = excluded.updated_at`, s(d.id, 40), s(d.client, 80), s(d.quartier, 80), int(d.total), 'verification', (d.items || []).length, at, at);
      break;
    case 'commande_statut': run('UPDATE commandes SET statut = ?, updated_at = ? WHERE id = ?', s(d.status, 30), at, s(d.id, 40)); break;
    case 'rupture': {
      const item = s(d.item || d.title, 160);
      const same = get('SELECT id FROM ruptures WHERE item = ? AND ABS(at - ?) < 120000', item, at);
      if (same) run('UPDATE ruptures SET prevenus = prevenus + 1 WHERE id = ?', same.id);
      else run('INSERT INTO ruptures (id, at, from_role, auteur, item, remplacement) VALUES (?,?,?,?,?,?)', 'RUP-' + ev.seq, at, s(ev.role, 20), s(d.auteur || ev.role, 80), item, s(d.repl, 160) || null);
      if (ev.role === 'boutique') run('INSERT OR REPLACE INTO disponibilites (boutique, article, statut, updated_at) VALUES (?,?,?,?)', s(d.boutique || 'Boutique (app)', 120), item, 'epuise', at);
      break;
    }
    case 'notification': {
      run('INSERT INTO notifications (at, to_role, kind, title, text) VALUES (?,?,?,?,?)', at, s(d.to, 20) || '', s(d.kind, 20), s(d.title, 160), s(d.text, 400));
      if (d.kind === 'reponse' && /Remplacement accepté|Article retiré/.test(d.title || '')) {
        const txt = String(d.text || '').toLowerCase();
        const r = all('SELECT * FROM ruptures ORDER BY at DESC LIMIT 50').find((x) => txt.includes(String(x.remplacement || x.item).split(' · ')[0].toLowerCase()));
        if (r) run(`UPDATE ruptures SET ${/accepté/.test(d.title) ? 'acceptes = acceptes + 1' : 'retires = retires + 1'} WHERE id = ?`, r.id);
      }
      break;
    }
    case 'chat': run('INSERT INTO chat_messages (thread, from_role, text, masque, at) VALUES (?,?,?,?,?)', s(d.thread, 60), s(d.from, 20), s(d.text, 1000), /••/.test(d.text) ? 1 : 0, at); break;
    case 'liste_magique': {
      const tel = digits(d.tel), last = get("SELECT id FROM listes_magiques WHERE COALESCE(menage_tel, '') = ? AND at > ? ORDER BY at DESC LIMIT 1", tel, at - 60000);
      if (last) run('UPDATE listes_magiques SET texte = ?, mode = ?, budget = ?, client = COALESCE(?, client), at = ? WHERE id = ?', s(d.text, 2000), d.mode, int(d.budget) || null, s(d.client, 80), at, last.id);
      else run('INSERT INTO listes_magiques (id, menage_tel, client, mode, texte, budget, at) VALUES (?,?,?,?,?,?,?)', 'LST-' + ev.seq, tel || null, s(d.client, 80) || 'Client (app)', d.mode, s(d.text, 2000), int(d.budget) || null, at);
      if (tel) run('UPDATE menages SET dernier_mode = ? WHERE tel = ?', d.mode, tel);
      break;
    }
    case 'liste_photo': { const l = get('SELECT id FROM listes_magiques ORDER BY at DESC LIMIT 1'); if (l && d.image && String(d.image).length < 600000) run("UPDATE listes_magiques SET photo = ?, mode = 'photo' WHERE id = ?", d.image, l.id); break; }
    case 'prix': run('INSERT INTO prix_modifies (at, boutique, article, avant, apres) VALUES (?,?,?,?,?)', at, s(d.boutique, 120), s(d.article, 160), d.avant == null ? null : int(d.avant), int(d.apres)); break;
    case 'dispo': run('INSERT OR REPLACE INTO disponibilites (boutique, article, statut, updated_at) VALUES (?,?,?,?)', s(d.boutique, 120), s(d.article, 160), d.statut, at); break;
    case 'lot': run(`INSERT INTO lots (id, grossiste, nom, prix, stock, updated_at) VALUES (?,?,?,?,?,?)
         ON CONFLICT(id) DO UPDATE SET prix = excluded.prix, stock = excluded.stock, updated_at = excluded.updated_at`, s(d.id || `${d.grossiste}|${d.nom}`, 200), s(d.grossiste, 120), s(d.nom, 160), int(d.prix), int(d.stock), at); break;
    case 'sonnerie': {
      const id = `${d.role}|${s(d.commande, 40)}`;
      run(`INSERT INTO accuses_reception (id, role, commande, statut, delai_s, sonne_at, updated_at) VALUES (?,?,?,?,?,?,?)
           ON CONFLICT(id) DO UPDATE SET statut = excluded.statut, delai_s = COALESCE(excluded.delai_s, delai_s), updated_at = excluded.updated_at`,
      id, d.role, s(d.commande, 40), d.statut, d.delaiS == null ? null : +d.delaiS, at, at);
      break;
    }
    default: break;
  }
}
function menage(d, at) {
  const tel = digits(d.tel); if (!tel) return null;
  const row = get('SELECT dossier_id FROM menages WHERE tel = ?', tel);
  const id = row ? row.dossier_id : 'MEN-' + tel;
  const nom = [d.prenom, d.nom].filter(Boolean).join(' ') || 'Ménage';
  upsertDossier(id, 'menage', s(nom, 120), tel, s(d.zone && d.zone.commune, 60), at);
  const z = d.zone || {};
  run(`INSERT INTO menages (dossier_id, nom, prenom, email, ville, tel, otp_valide, otp_valide_le, photo, zone_commune, zone_quartier, zone_repere, zone_geo, moment, consigne) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
       ON CONFLICT(tel) DO UPDATE SET nom = COALESCE(excluded.nom, nom), prenom = COALESCE(excluded.prenom, prenom), email = COALESCE(excluded.email, email), ville = COALESCE(excluded.ville, ville),
         otp_valide = MAX(otp_valide, excluded.otp_valide), otp_valide_le = COALESCE(otp_valide_le, excluded.otp_valide_le), photo = COALESCE(excluded.photo, photo),
         zone_commune = COALESCE(excluded.zone_commune, zone_commune), zone_quartier = COALESCE(excluded.zone_quartier, zone_quartier), zone_repere = COALESCE(excluded.zone_repere, zone_repere),
         zone_geo = COALESCE(excluded.zone_geo, zone_geo), moment = COALESCE(excluded.moment, moment), consigne = COALESCE(excluded.consigne, consigne)`,
  id, s(d.nom, 80), s(d.prenom, 80), s(d.email, 120), s(d.ville, 60), tel, d.otp ? 1 : 0, d.otp ? at : null,
  d.photo && String(d.photo).startsWith('data:image/') && d.photo.length < 400000 ? d.photo : (d.photo === 'trop_lourde' ? 'trop_lourde' : null),
  s(z.commune, 60), s(z.quartier, 120), s(z.repere, 200), s(z.geo, 80), s(d.moment, 30), s(d.consigne, 200));
  return id;
}
const REF = [['riz parfumé · sac 5 kg', 3500], ['riz', 550], ['tomate', 1000], ['oignon', 700], ['huile', 1300], ['sucre', 800], ['lait', 3000], ['attiéké', 200], ['poisson', 1500], ['piment', 200], ['igname', 600], ['savon', 250]];
const refPrice = (nom) => { const n = String(nom).toLowerCase(); const r = REF.find(([k]) => n.includes(k)); return r ? r[1] : null; };

/* ---------- Description pour le fil (mêmes libellés que l'interface) ---------- */
const RL = { menagere: 'Ménage', menage: 'Ménage', boutique: 'Boutique', boutiquier: 'Boutique', grossiste: 'Grossiste', preparateur: 'Préparateur', livreur: 'Livreur' };
const MODE_L = { write: 'texte', scan: 'scan', voice: 'dictée', photo: 'photo' };
const ACC_L = { sonne: 'sonne', acceptee: 'acceptée', coupee: 'sonnerie coupée', sans_reponse: 'sans réponse' };
function describe(ev) {
  const d = ev.data || {};
  switch (ev.type) {
    case 'inscription': return [d.profil === 'menage' ? 'Nouveau compte ménage' : `Nouveau dossier ${RL[d.profil].toLowerCase()}`, [d.data.raison || d.data.boutique || [d.data.prenom, d.data.nom].filter(Boolean).join(' '), d.data.commune || d.data.ville].filter(Boolean).join(' · '), d.profil];
    case 'profil_menage': return ['Vérification du profil ménage', [d.prenom, d.nom].filter(Boolean).join(' ') + (d.photo ? ' · photo' : '') + (d.zone && d.zone.commune ? ' · zone' : ''), 'menage'];
    case 'commande': return ['Nouvelle commande', `${d.id} · ${d.client || ''}`, 'menagere'];
    case 'commande_statut': return ['Commande mise à jour', `${d.id} → ${d.status}`, ev.role];
    case 'rupture': return ['Article fini signalé', `${d.item || d.title}${d.repl ? ' → ' + d.repl : ''}`, ev.role];
    case 'notification': return [`Notification · ${RL[d.to] || d.to}`, `${d.title} · ${d.text || ''}`, d.to];
    case 'chat': return ['Message (chat anonyme)', `${RL[d.from] || d.from} : ${d.text}`, d.from];
    case 'liste_magique': return [`Liste magique (${MODE_L[d.mode] || d.mode})`, String(d.text || '').slice(0, 90), 'menagere'];
    case 'liste_photo': return ['Photo de liste jointe', 'Pour le préparateur', 'menagere'];
    case 'prix': return ['Prix modifié', `${d.boutique} · ${d.article} : ${d.avant ?? '?'} F → ${d.apres} F`, 'boutique'];
    case 'dispo': return ['Disponibilité mise à jour', `${d.boutique} · ${d.article}`, 'boutique'];
    case 'lot': return ['Lot mis à jour', `${d.grossiste} · ${d.nom} · stock ${d.stock}`, 'grossiste'];
    case 'kyc': return ['Vérification d’identité reçue', `${RL[d.profil] || d.profil} · ${d.nom || ''}`, d.profil];
    case 'session': return ['Connexion à l’application', `Profil : ${RL[d.role] || 'accueil'}`, d.role];
    case 'sonnerie': return ['Accusé de réception', `${RL[d.role] || d.role} · commande ${d.commande} · ${ACC_L[d.statut]}${d.delaiS != null && (d.statut === 'acceptee' || d.statut === 'coupee') ? ` en ${Math.round(d.delaiS)} s` : d.statut === 'sans_reponse' && d.delaiS ? ` après ${Math.round(d.delaiS)} s` : ''}`, d.role];
    default: return [ev.type, '', ev.role];
  }
}

/* Visibilité d'un événement pour un opérateur (périmètre « espaces ») */
function eventProfil(ev) {
  const d = ev.data || {};
  if (ev.type === 'inscription' || ev.type === 'kyc') return d.profil;
  if (['profil_menage', 'liste_magique', 'liste_photo', 'commande'].includes(ev.type)) return 'menage';
  if (ev.type === 'prix' || ev.type === 'dispo') return 'boutiquier';
  if (ev.type === 'lot') return 'grossiste';
  if (ev.type === 'sonnerie') return ROLE_PROFIL[d.role] || null;
  if (ev.type === 'chat') return ROLE_PROFIL[String(d.thread || '').split('.')[1]?.split('-').find((r) => r !== 'menagere')] || 'menage';
  return ROLE_PROFIL[ev.role] || null;
}
const visible = (op, ev) => inScope(op, eventProfil(ev), null);

/* ---------- État complet, filtré par périmètre (forme attendue par l'interface HQ) ---------- */
function files(dossier) {
  const out = {}, mime = {};
  // les fichiers déjà affichés à leur place (photo de boutique, photos d'articles, vidéo) ne sont pas répétés
  all(`SELECT id, label, mime FROM fichiers WHERE dossier_ref = ? AND id NOT IN (
         SELECT photo_file_id FROM boutiques WHERE photo_file_id IS NOT NULL UNION SELECT photo_file_id FROM articles WHERE photo_file_id IS NOT NULL
         UNION SELECT video_file_id FROM livreurs WHERE video_file_id IS NOT NULL) ORDER BY created_at`, dossier).forEach((f) => { out[f.label] = signedFileUrl(f.id); mime[f.label] = f.mime; });
  return { out, mime };
}
function state(op) {
  const D = all('SELECT * FROM dossiers ORDER BY created_at DESC LIMIT 2000').filter((d) => inScope(op, d.profil, d.commune));
  const dossiers = D.map((d) => {
    const base = { id: d.id, profil: d.profil, statut: d.statut, nom: d.nom, tel: fmtTel(d.tel), commune: d.commune || '', at: d.created_at, source: 'app', checks: json(d.checks, {}) };
    const f = files(d.id); base.fichiers = f.out; base.fichiersMime = f.mime;
    if (d.profil === 'grossiste') { const g = get('SELECT * FROM grossistes WHERE dossier_id = ?', d.id) || {}; Object.assign(base, { responsable: g.responsable, adresse: g.adresse, geo: g.geo_lat != null ? `GPS ${g.geo_lat}, ${g.geo_lng}${g.geo_precision_m ? ` (± ${g.geo_precision_m} m)` : ''}` : '', rccm: g.rccm || '', rccmVerifie: !!g.rccm_verifie }); }
    if (d.profil === 'boutiquier') { const b = get('SELECT * FROM boutiques WHERE dossier_id = ?', d.id) || {}; Object.assign(base, { responsable: b.gerant, adresse: b.adresse, articles: all('SELECT * FROM articles WHERE dossier_id = ?', d.id).map((a) => ({ id: a.id, nom: a.nom, prix: a.prix, ref: a.prix_reference, photo: a.photo_file_id ? signedFileUrl(a.photo_file_id) : null, ok: a.controle === 'refuse' ? false : null })) }); if (b.photo_file_id) base.fichiers['Photo de la boutique'] = signedFileUrl(b.photo_file_id); }
    if (d.profil === 'preparateur') Object.assign(base, get('SELECT marche, experience FROM preparateurs WHERE dossier_id = ?', d.id) || {});
    if (d.profil === 'livreur') { const l = get('SELECT * FROM livreurs WHERE dossier_id = ?', d.id) || {}; Object.assign(base, { vehicule: l.vehicule, immat: l.immatriculation, permis: l.permis, videoDuree: l.video_duree_s }); if (l.video_file_id) { base.fichiers['Vidéo de la moto'] = signedFileUrl(l.video_file_id); base.fichiersMime['Vidéo de la moto'] = 'video/mp4'; } }
    if (d.profil === 'menage') {
      const m = get('SELECT * FROM menages WHERE dossier_id = ?', d.id) || {};
      const modes = {}; all('SELECT mode, COUNT(*) AS n FROM listes_magiques WHERE menage_tel = ? GROUP BY mode', m.tel || '').forEach((r) => { modes[r.mode] = r.n; });
      Object.assign(base, { prenom: m.prenom, nomFamille: m.nom, email: m.email || '', ville: m.ville || '', otp: !!m.otp_valide, photo: m.photo, zone: m.zone_commune ? { commune: m.zone_commune, quartier: m.zone_quartier, repere: m.zone_repere, geo: m.zone_geo } : null, moment: m.moment, consigne: m.consigne, dernierMode: m.dernier_mode, modes });
    }
    return base;
  });
  const S = (p) => inScope(op, p, null);
  const chats = {};
  if (S('menage') || S('preparateur') || S('livreur')) all('SELECT * FROM chat_messages ORDER BY at').forEach((m) => { (chats[m.thread] = chats[m.thread] || []).push({ from: m.from_role, text: m.text, at: m.at, masque: !!m.masque }); });
  const evs = all('SELECT * FROM events ORDER BY seq DESC LIMIT 400').map(row).filter((e) => visible(op, e)).slice(0, 200);
  return {
    seq: (get('SELECT MAX(seq) AS m FROM events').m) || 0,
    dossiers,
    commandes: all('SELECT * FROM commandes ORDER BY created_at DESC LIMIT 500').map((c) => ({ id: c.id, client: c.client, quartier: c.quartier, montant: c.montant, statut: c.statut, preparateur: c.preparateur || '—', livreur: c.livreur || '—', boutique: c.boutique || '—', at: c.created_at, articles: c.articles })),
    ruptures: S('grossiste') || S('boutiquier') ? all('SELECT * FROM ruptures ORDER BY at DESC LIMIT 300').map((r) => ({ id: r.id, at: r.at, from: r.from_role, auteur: r.auteur, item: r.item, repl: r.remplacement || '', touches: r.prevenus, acceptes: r.acceptes, retires: r.retires })) : [],
    dispo: S('boutiquier') ? all('SELECT * FROM disponibilites ORDER BY updated_at DESC').map((x) => ({ boutique: x.boutique, article: x.article, statut: x.statut, maj: x.updated_at })) : [],
    majCatalogue: S('boutiquier') ? all('SELECT * FROM prix_modifies ORDER BY at DESC LIMIT 300').map((m) => ({ at: m.at, boutique: m.boutique, nom: m.article, avant: m.avant, apres: m.apres })) : [],
    lots: S('grossiste') ? all('SELECT * FROM lots ORDER BY updated_at DESC').map((l) => ({ id: l.id, grossiste: l.grossiste, nom: l.nom, prix: l.prix, stock: l.stock, maj: l.updated_at })) : [],
    listes: S('menage') || S('preparateur') ? all('SELECT * FROM listes_magiques ORDER BY at DESC LIMIT 300').map((l) => ({ id: l.id, client: l.client, tel: l.menage_tel, mode: l.mode, text: l.texte, photo: l.photo, at: l.at, source: 'app' })) : [],
    notifs: all('SELECT * FROM notifications ORDER BY at DESC LIMIT 300').map((n) => ({ at: n.at, to: n.to_role, kind: n.kind, title: n.title, text: n.text })),
    chats,
    accuses: all('SELECT * FROM accuses_reception ORDER BY updated_at DESC LIMIT 200').filter((a) => S(ROLE_PROFIL[a.role])).map((a) => ({ id: a.id, role: a.role, commande: a.commande, statut: a.statut, delaiS: a.delai_s, at: a.updated_at, sonneAt: a.sonne_at })),
    feed: evs.map((e) => { const [title, text, role] = describe(e); return { id: e.id, type: e.type === 'profil_menage' ? 'profil' : e.type, role, title, text, at: e.at, source: 'app', ref: e.dossier }; }),
  };
}
/* Données d'identité (KYC) retirées du flux général : seules les vues Conformité les affichent */
const KYC_FIELDS = ['naissance', 'nationalite', 'pieceType', 'pieceNum', 'expiration', 'ppe', 'ppeFonction', 'fonds', 'geste', 'consentKyc', 'consentement'];
function redact(ev) {
  if (ev.type !== 'kyc' && ev.type !== 'inscription') return ev;
  const d = JSON.parse(JSON.stringify(ev.data || {}));
  const strip = (o) => { if (o && typeof o === 'object') KYC_FIELDS.forEach((k) => { if (k in o) o[k] = '•••'; }); };
  strip(d); strip(d.data);
  return Object.assign({}, ev, { data: d });
}
const row = (r) => redact({ seq: r.seq, id: r.id, type: r.type, role: r.role, source: r.source, at: r.at, data: json(r.data, {}) });
const since = (seq, limit = 500) => all('SELECT * FROM events WHERE seq > ? ORDER BY seq LIMIT ?', +seq || 0, limit).map(row);

module.exports = { redact, receive, validate, describe, state, since, visible, eventProfil, TYPES, ROLE_PROFIL, fmtTel };
