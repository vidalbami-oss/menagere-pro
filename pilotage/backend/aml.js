/* Conformité de Ménagère Pro HQ : KYC (connaissance du client) et AML (lutte contre le blanchiment).
   KYC
     - un sujet par profil et par téléphone : niveau 1 téléphone vérifié, 2 identité vérifiée, 3 entreprise vérifiée ;
     - pièce d'identité (type, numéro, validité), selfie avec consigne de vivacité, personne politiquement exposée (PPE),
       origine des fonds (professionnels), consentement ;
     - criblage automatique sur les listes de sanctions (backend/sanctions.json ou SANCTIONS_FILE) ;
     - score de risque (faible, moyen, élevé), recalculé à chaque changement.
   AML
     - règles de surveillance évaluées à chaque événement reçu (R1 à R8, seuils dans config.AML) ;
     - alertes à traiter par la conformité : examen, classement motivé, déclaration de soupçon (CENTIF) ;
     - suspension et réactivation d'un compte.
   Interdiction d'informer : aucune alerte, aucun motif ni aucune déclaration n'est envoyé à l'application.
   Une suspension n'envoie qu'un message neutre (« vérification de sécurité »). */
const fs = require('fs');
const crypto = require('crypto');
const cfg = require('./config');
const { all, get, run, json } = require('./db');
const { can, inScope, signedFileUrl } = require('./security');
const audit = require('./audit');
const rt = require('./realtime');
const webhooks = require('./webhooks');

const A = cfg.AML;
const s = (v, n = 200) => (v == null || v === '' ? null : String(v).slice(0, n));
const int = (v) => { const n = Math.round(+String(v == null ? '' : v).replace(/[^\d.-]/g, '')); return Number.isFinite(n) ? n : 0; };
const digits = (t) => String(t || '').replace(/\D/g, '').slice(-10);
const F = (n) => Number(n || 0).toLocaleString('fr-FR').replace(/ | /g, ' ') + ' F';
const day = (t) => new Date(t).toISOString().slice(0, 10);
const PROFIL_ROLE = { menage: 'menagere', boutiquier: 'boutique', grossiste: 'grossiste', preparateur: 'preparateur', livreur: 'livreur' };
const PROFILS = Object.keys(PROFIL_ROLE);

/* ---------- Règles ---------- */
const RULES = {
  R1: { label: 'Opération au-dessus du seuil', gravite: 'elevee', detail: () => `Une commande ≥ ${F(A.SEUIL_COMMANDE)}.` },
  R2: { label: 'Fractionnement', gravite: 'elevee', detail: () => `${A.FRACTION_N} commandes ou plus en 24 h, chacune sous le seuil mais ≥ ${Math.round(A.FRACTION_PART * 100)} % de celui-ci, pour un total ≥ ${F(A.SEUIL_COMMANDE)}.` },
  R3: { label: 'Fréquence inhabituelle', gravite: 'moyenne', detail: () => `Plus de ${A.VELOCITE_N} commandes en 24 h pour le même client.` },
  R4: { label: 'Plafond du niveau KYC dépassé', gravite: 'moyenne', detail: () => `Niveau 1 : ${F(A.PLAFONDS.menage[1].commande)} par commande, ${F(A.PLAFONDS.menage[1].mois)} par mois · niveau 2 : ${F(A.PLAFONDS.menage[2].commande)} et ${F(A.PLAFONDS.menage[2].mois)}.` },
  R5: { label: 'Personne politiquement exposée', gravite: 'moyenne', detail: () => 'Déclarée PPE (elle-même ou un proche) : vigilance renforcée, validation par la conformité.' },
  R6: { label: 'Correspondance liste de sanctions', gravite: 'elevee', detail: () => 'Nom proche d’une entrée des listes de sanctions ou de gel des avoirs : ne rien valider avant levée du doute.' },
  R7: { label: 'Même pièce, plusieurs comptes', gravite: 'elevee', detail: () => 'Un numéro de pièce d’identité utilisé par plusieurs sujets (téléphones ou profils différents).' },
  R8: { label: 'Pièce d’identité expirée', gravite: 'faible', detail: () => 'La date de validité de la pièce est dépassée.' },
};
const rules = () => Object.entries(RULES).map(([id, r]) => ({ id, label: r.label, gravite: r.gravite, detail: r.detail() }));

/* ---------- Criblage : listes de sanctions ---------- */
let LIST = { entrees: [] }, listAt = 0;
function sanctions() {
  try { const m = fs.statSync(A.SANCTIONS_FILE).mtimeMs; if (m !== listAt) { LIST = JSON.parse(fs.readFileSync(A.SANCTIONS_FILE, 'utf8')); listAt = m; } } catch (_) { /* liste absente : aucun criblage */ }
  return LIST.entrees || [];
}
const tokens = (n) => String(n || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').split(' ').filter((t) => t.length > 1);
function lev(a, b) {
  if (Math.abs(a.length - b.length) > 1) return 2;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
// correspondance : chaque mot de l'entrée (au moins 2) retrouvé dans le nom, à une faute près pour les mots longs
function screen(...names) {
  const subject = names.flatMap(tokens);
  if (!subject.length) return [];
  const hits = [];
  for (const e of sanctions()) {
    for (const n of [e.nom, ...(e.alias || [])]) {
      const T = tokens(n); if (T.length < 2) continue;
      if (T.every((t) => subject.some((x) => x === t || (t.length >= 5 && lev(x, t) <= 1)))) { hits.push({ nom: e.nom, source: e.source || '', reference: e.reference || '' }); break; }
    }
  }
  return hits;
}

/* ---------- Risque ---------- */
async function risk(k) {
  let r = 0;
  if (k.ppe === 'Oui, moi') r += 40; else if (k.ppe === 'Oui, un proche') r += 25;
  if (json(k.criblage, []).length && !k.faux_positif) r += 100;
  if (k.piece_expiration && k.piece_expiration < day(Date.now())) r += 30;
  if (k.piece_num && await get('SELECT 1 FROM kyc WHERE piece_num = ? AND sujet != ? LIMIT 1', k.piece_num, k.sujet)) r += 50;
  if (k.fonds === 'Autre') r += 10;
  const open = (await get("SELECT COUNT(*) AS n FROM aml_alertes WHERE sujet = ? AND statut IN ('ouverte', 'en_examen') AND gravite = 'elevee'", k.sujet)).n;
  r += Math.min(40, open * 20);
  return { risque: Math.min(100, r), risque_niveau: r >= 70 ? 'eleve' : r >= 30 ? 'moyen' : 'faible' };
}
async function rescore(sujet) {
  const k = await get('SELECT * FROM kyc WHERE sujet = ?', sujet); if (!k) return;
  const r = await risk(k);
  await run('UPDATE kyc SET risque = ?, risque_niveau = ? WHERE sujet = ?', r.risque, r.risque_niveau, sujet);
}

/* ---------- KYC reçu de l'application (inscription d'un professionnel ou formulaire « Vérifier mon identité ») ---------- */
const pieceNorm = (n) => (n ? String(n).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 30) || null : null);
async function upsertKyc(d, at, extra = {}) {
  const profil = d.profil, tel = digits(d.tel);
  if (!PROFILS.includes(profil) || tel.length < 8) return null;
  const sujet = `${profil}|${tel}`, old = await get('SELECT * FROM kyc WHERE sujet = ?', sujet);
  const hasId = !!(d.pieceNum || d.pieceType);
  const fichiers = Object.assign(json(old && old.fichiers, {}), Object.fromEntries(Object.entries(d.fichiersIds || {}).filter(([, v]) => v).map(([k, v]) => [k, s(v, 40)])));
  // identité modifiée après coup (nom, pièce, naissance, nationalité, nouveaux fichiers) : on compare à ce qui a été vérifié
  const idNew = { nom: s(d.nom, 120), piece_num: pieceNorm(d.pieceNum), piece_type: s(d.pieceType, 40), naissance: s(d.naissance, 10), nationalite: s(d.nationalite, 60) };
  const changed = old ? Object.keys(idNew).filter((k) => idNew[k] != null && idNew[k] !== old[k]) : [];
  const oldFiles = json(old && old.fichiers, {});
  if (old && Object.entries(d.fichiersIds || {}).some(([k, v]) => v && oldFiles[k] !== s(v, 40))) changed.push('pièces');
  // un sujet suspendu reste suspendu ; un sujet vérifié le reste tant que son identité ne change pas.
  // S'il change d'identité, il repasse « en vérification » : sinon on pourrait se faire vérifier puis changer de nom.
  const reverif = !!(old && old.statut === 'verifie' && changed.length);
  const statut = reverif ? 'en_verification' : old && ['suspendu', 'verifie'].includes(old.statut) ? old.statut : hasId ? 'en_verification' : (old ? old.statut : 'non_commence');
  await run(`INSERT INTO kyc AS k (sujet, profil, tel, nom, dossier_id, statut, naissance, nationalite, piece_type, piece_num, piece_expiration, ppe, ppe_fonction, fonds, geste, fichiers, consentement_at, soumis_at, updated_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
       ON CONFLICT (sujet) DO UPDATE SET nom = COALESCE(excluded.nom, k.nom), dossier_id = COALESCE(excluded.dossier_id, k.dossier_id), statut = excluded.statut,
         naissance = COALESCE(excluded.naissance, k.naissance), nationalite = COALESCE(excluded.nationalite, k.nationalite), piece_type = COALESCE(excluded.piece_type, k.piece_type),
         piece_num = COALESCE(excluded.piece_num, k.piece_num), piece_expiration = COALESCE(excluded.piece_expiration, k.piece_expiration), ppe = COALESCE(excluded.ppe, k.ppe),
         ppe_fonction = COALESCE(excluded.ppe_fonction, k.ppe_fonction), fonds = COALESCE(excluded.fonds, k.fonds), geste = COALESCE(excluded.geste, k.geste), fichiers = excluded.fichiers,
         consentement_at = COALESCE(excluded.consentement_at, k.consentement_at), soumis_at = COALESCE(excluded.soumis_at, k.soumis_at), motif = NULL, updated_at = excluded.updated_at`,
  sujet, profil, tel, s(d.nom, 120), s(extra.dossier, 40), statut, s(d.naissance, 10), s(d.nationalite, 60), s(d.pieceType, 40), pieceNorm(d.pieceNum), s(d.expiration, 10),
  s(d.ppe, 20), s(d.ppeFonction, 120), s(d.fonds, 60), s(d.geste, 120), JSON.stringify(fichiers), d.consentement ? at : null, hasId ? at : null, at);
  // un « faux positif » levé par la conformité ne vaut que pour le nom examiné
  if (old && old.faux_positif && changed.includes('nom')) await run('UPDATE kyc SET faux_positif = 0 WHERE sujet = ?', sujet);
  if (reverif) await audit.write(null, 'Identité modifiée après vérification : nouvelle vérification requise', { type: 'kyc', id: sujet, label: `${idNew.nom || old.nom || ''} (${profil})` }, `Champs modifiés : ${changed.join(', ')}`);
  const hits = screen(d.nom, extra.raison);
  await run('UPDATE kyc SET criblage = ? WHERE sujet = ?', JSON.stringify(hits), sujet);
  return get('SELECT * FROM kyc WHERE sujet = ?', sujet);
}

/* ---------- Évaluation des règles à chaque événement ---------- */
async function alert(regle, o) {
  const id = 'AML-' + crypto.randomBytes(4).toString('hex').toUpperCase(), now = Date.now();
  const r = await run('INSERT INTO aml_alertes (id, cle, regle, gravite, sujet, nom, profil, montant, detail, refs, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING',
    id, o.cle, regle, RULES[regle].gravite, o.sujet || null, s(o.nom, 120), o.profil || null, o.montant == null ? null : int(o.montant), s(o.detail, 600), JSON.stringify(o.refs || []), now, now);
  return r.changes ? id : null;
}
async function onKyc(k) {
  const out = [], b = { sujet: k.sujet, nom: k.nom, profil: k.profil };
  const hits = json(k.criblage, []);
  if (hits.length && !k.faux_positif) out.push(await alert('R6', Object.assign({}, b, { cle: `R6|${k.sujet}|${hits.map((h) => h.reference || h.nom).join(',')}`, detail: hits.map((h) => `${h.nom} (${h.source}${h.reference ? ' · ' + h.reference : ''})`).join(' ; ') })));
  if (k.ppe && k.ppe !== 'Non') out.push(await alert('R5', Object.assign({}, b, { cle: `R5|${k.sujet}`, detail: `${k.ppe}${k.ppe_fonction ? ' · ' + k.ppe_fonction : ''}` })));
  if (k.piece_expiration && k.piece_expiration < day(Date.now())) out.push(await alert('R8', Object.assign({}, b, { cle: `R8|${k.sujet}|${k.piece_expiration}`, detail: `${k.piece_type || 'Pièce'} valable jusqu’au ${k.piece_expiration}` })));
  if (k.piece_num) {
    const others = await all('SELECT sujet, nom FROM kyc WHERE piece_num = ? AND sujet != ?', k.piece_num, k.sujet);
    if (others.length) out.push(await alert('R7', Object.assign({}, b, { cle: `R7|${k.piece_num}|${[k.sujet, ...others.map((o) => o.sujet)].sort().join(',')}`, detail: `Pièce ${k.piece_num} aussi utilisée par : ${others.map((o) => `${o.nom || '?'} (${o.sujet})`).join(', ')}`, refs: others.map((o) => o.sujet) })));
  }
  return out;
}
async function onCommande(d, at) {
  const tel = digits(d.phone || d.tel); if (tel.length < 8) return [];
  const sujet = `menage|${tel}`, nom = s(d.client, 80), montant = int(d.total), out = [];
  const b = { sujet, nom, profil: 'menage' };
  // historique du client : commandes reçues sur 31 jours (une seule fois par identifiant de commande)
  const seen = new Set(), hist = [];
  for (const e of await all("SELECT at, data FROM events WHERE type = 'commande' AND at > ? ORDER BY at DESC LIMIT 5000", at - 31 * 86400000)) {
    const x = json(e.data, {}); if (digits(x.phone || x.tel) !== tel || seen.has(x.id)) continue;
    seen.add(x.id); hist.push({ id: x.id, at: e.at, montant: int(x.total) });
  }
  if (!seen.has(d.id)) hist.push({ id: d.id, at, montant });
  const j24 = hist.filter((h) => h.at > at - 86400000);
  if (montant >= A.SEUIL_COMMANDE) out.push(await alert('R1', Object.assign({}, b, { cle: `R1|${d.id}`, montant, detail: `Commande ${d.id} : ${F(montant)}`, refs: [d.id] })));
  const parts = j24.filter((h) => h.montant < A.SEUIL_COMMANDE && h.montant >= A.SEUIL_COMMANDE * A.FRACTION_PART), tot = parts.reduce((x, h) => x + h.montant, 0);
  if (parts.length >= A.FRACTION_N && tot >= A.SEUIL_COMMANDE) out.push(await alert('R2', Object.assign({}, b, { cle: `R2|${sujet}|${day(at)}`, montant: tot, detail: `${parts.length} commandes en 24 h pour ${F(tot)}`, refs: parts.map((h) => h.id) })));
  if (j24.length > A.VELOCITE_N) out.push(await alert('R3', Object.assign({}, b, { cle: `R3|${sujet}|${day(at)}`, montant: j24.reduce((x, h) => x + h.montant, 0), detail: `${j24.length} commandes en 24 h`, refs: j24.map((h) => h.id) })));
  const k = await get('SELECT niveau, statut FROM kyc WHERE sujet = ?', sujet);
  const niv = k && k.statut === 'verifie' ? k.niveau : 1, P = A.PLAFONDS.menage[niv] || A.PLAFONDS.menage[1];
  const mois = new Date(at).toISOString().slice(0, 7), totMois = hist.filter((h) => new Date(h.at).toISOString().slice(0, 7) === mois).reduce((x, h) => x + h.montant, 0);
  if (montant > P.commande || totMois > P.mois) out.push(await alert('R4', Object.assign({}, b, { cle: `R4|${sujet}|${mois}`, montant: Math.max(montant, totMois), detail: `Niveau ${niv} : commande ${F(montant)} (plafond ${F(P.commande)}) · mois ${F(totMois)} (plafond ${F(P.mois)})` })));
  if (out.some(Boolean)) await rescore(sujet);
  return out;
}
// appelé dans la même transaction que l'enregistrement de l'événement
async function evaluate(ev) {
  const d = ev.data || {};
  let ids = [];
  if (ev.type === 'commande') ids = await onCommande(d, ev.at);
  else if (ev.kyc) { ids = await onKyc(ev.kyc); await rescore(ev.kyc.sujet); }
  return ids.filter(Boolean);
}

/* ---------- État pour l'interface HQ (filtré par permissions et périmètre) ---------- */
const mask = (n) => (n ? String(n).replace(/.(?=.{3})/g, '•') : '');
function kycRow(k, full, noms) {
  const f = json(k.fichiers, {});
  return {
    sujet: k.sujet, profil: k.profil, tel: digits(k.tel).replace(/(\d{2})(?=\d)/g, '$1 '), nom: k.nom || '', dossier: k.dossier_id, niveau: k.niveau, statut: k.statut,
    naissance: k.naissance, nationalite: k.nationalite, pieceType: k.piece_type, pieceNum: full ? k.piece_num : mask(k.piece_num), expiration: k.piece_expiration,
    expiree: !!(k.piece_expiration && k.piece_expiration < day(Date.now())), ppe: k.ppe, ppeFonction: k.ppe_fonction, fonds: k.fonds, geste: k.geste,
    fichiers: full ? Object.fromEntries(Object.entries(f).map(([n, id]) => [n, signedFileUrl(id)])) : {}, consentement: k.consentement_at,
    criblage: json(k.criblage, []), fauxPositif: !!k.faux_positif, risque: k.risque, risqueNiveau: k.risque_niveau,
    soumisAt: k.soumis_at, verifieAt: k.verifie_at, verifiePar: k.verifie_par ? (noms.get(k.verifie_par) || '') : '', motif: k.motif, at: k.updated_at,
  };
}
async function state(op) {
  const out = { regles: rules(), plafonds: A.PLAFONDS, seuil: A.SEUIL_COMMANDE, kyc: [], alertes: [], declarations: [] };
  if (can(op, 'kyc.lire') || can(op, 'aml.lire')) {
    const noms = new Map((await all('SELECT id, nom FROM operateurs')).map((o) => [o.id, o.nom]));
    out.kyc = (await all('SELECT * FROM kyc ORDER BY CASE statut WHEN \'en_verification\' THEN 0 WHEN \'suspendu\' THEN 1 ELSE 2 END, risque DESC, updated_at DESC LIMIT 2000')).filter((k) => inScope(op, k.profil, null)).map((k) => kycRow(k, can(op, 'kyc.verifier') || can(op, 'aml.traiter'), noms));
  }
  if (can(op, 'aml.lire')) {
    out.alertes = (await all('SELECT * FROM aml_alertes ORDER BY CASE statut WHEN \'ouverte\' THEN 0 WHEN \'en_examen\' THEN 1 ELSE 2 END, created_at DESC LIMIT 1000')).map((a) => ({ id: a.id, regle: a.regle, regleLabel: (RULES[a.regle] || {}).label || a.regle, gravite: a.gravite, sujet: a.sujet, nom: a.nom, profil: a.profil, montant: a.montant, detail: a.detail, refs: json(a.refs, []), statut: a.statut, traitePar: a.traite_par, motif: a.motif, at: a.created_at, maj: a.updated_at }));
    out.declarations = (await all('SELECT * FROM aml_declarations ORDER BY at DESC LIMIT 500')).map((x) => ({ id: x.id, alerte: x.alerte_id, sujet: x.sujet, nom: x.nom, montant: x.montant, par: x.par, at: x.at, contenu: can(op, 'aml.declarer') ? json(x.contenu, {}) : null }));
  }
  return out;
}

/* ---------- Décisions de conformité ---------- */
const ACTIONS = ['aml_examiner', 'aml_classer', 'aml_declarer', 'kyc_valider', 'kyc_refuser', 'suspendre', 'reactiver', 'kyc_faux_positif'];
const fail = (code, error) => ({ ok: false, code, error });
const NEUTRE = 'Ton compte fait l’objet d’une vérification de sécurité. L’équipe te contacte très vite.';

async function decide(op, body, ip) {
  const action = String(body.action || ''), reason = String(body.reason || '').trim().slice(0, 2000), now = Date.now();
  if (!ACTIONS.includes(action)) return fail(400, 'action inconnue');

  /* --- alertes AML : rien ne part vers l'application --- */
  if (action.startsWith('aml_')) {
    const a = await get('SELECT * FROM aml_alertes WHERE id = ?', String(body.target || ''));
    if (!a) return fail(404, 'alerte introuvable');
    if (!can(op, action === 'aml_declarer' ? 'aml.declarer' : 'aml.traiter')) return fail(403, 'réservé à la conformité');
    if (['classee', 'declaree'].includes(a.statut)) return fail(409, 'alerte déjà traitée');
    if (action !== 'aml_examiner' && reason.length < 10) return fail(422, 'analyse obligatoire (10 caractères minimum)');
    if (action === 'aml_examiner') await run("UPDATE aml_alertes SET statut = 'en_examen', traite_par = ?, updated_at = ? WHERE id = ?", op.nom, now, a.id);
    if (action === 'aml_classer') await run("UPDATE aml_alertes SET statut = 'classee', traite_par = ?, motif = ?, updated_at = ? WHERE id = ?", op.nom, reason, now, a.id);
    let decl = null;
    if (action === 'aml_declarer') {
      decl = 'DS-' + new Date(now).toISOString().slice(0, 10).replace(/-/g, '') + '-' + crypto.randomBytes(3).toString('hex').toUpperCase();
      const k = a.sujet ? await get('SELECT * FROM kyc WHERE sujet = ?', a.sujet) : null, tel = a.sujet ? a.sujet.split('|')[1] : '';
      const ops = tel ? (await all("SELECT at, data FROM events WHERE type = 'commande' AND at > ? ORDER BY at", now - 90 * 86400000)).map((e) => Object.assign({ at: e.at }, json(e.data, {}))).filter((x) => digits(x.phone || x.tel) === tel).map((x) => ({ date: new Date(x.at).toISOString(), commande: x.id, montant: int(x.total), quartier: x.quartier || '' })) : [];
      const contenu = {
        reference: decl, preparee_le: new Date(now).toISOString(), declarant: { service: 'Conformité Ménagère Pro', operateur: op.nom },
        destinataire: 'CENTIF (cellule nationale de traitement des informations financières)',
        sujet: { identifiant: a.sujet, nom: a.nom, profil: a.profil, telephone: tel, identite: k ? { naissance: k.naissance, nationalite: k.nationalite, piece: k.piece_type, numero: k.piece_num, validite: k.piece_expiration, ppe: k.ppe, ppe_fonction: k.ppe_fonction, origine_fonds: k.fonds, niveau_kyc: k.niveau, statut_kyc: k.statut, risque: k.risque_niveau } : null },
        alerte: { id: a.id, regle: `${a.regle} · ${RULES[a.regle].label}`, gravite: a.gravite, detail: a.detail, montant: a.montant, date: new Date(a.created_at).toISOString() },
        autres_alertes: a.sujet ? (await all('SELECT id, regle, detail, created_at FROM aml_alertes WHERE sujet = ? AND id != ?', a.sujet, a.id)).map((x) => ({ id: x.id, regle: x.regle, detail: x.detail, date: new Date(x.created_at).toISOString() })) : [],
        operations_90_jours: ops, analyse: reason,
        rappel: 'Document confidentiel. Interdiction d’informer la personne concernée ou des tiers.',
      };
      await run('INSERT INTO aml_declarations (id, alerte_id, sujet, nom, montant, contenu, par, at) VALUES (?,?,?,?,?,?,?,?)', decl, a.id, a.sujet, a.nom, a.montant, JSON.stringify(contenu), op.nom, now);
      await run("UPDATE aml_alertes SET statut = 'declaree', traite_par = ?, motif = ?, updated_at = ? WHERE id = ?", op.nom, reason, now, a.id);
    }
    if (a.sujet) await rescore(a.sujet);
    const label = { aml_examiner: 'Alerte AML mise en examen', aml_classer: 'Alerte AML classée sans suite', aml_declarer: 'Déclaration de soupçon préparée' }[action];
    const au = await audit.write(op, label, { type: 'aml', id: a.id, label: `${a.regle} · ${a.nom || a.sujet || ''}` }, decl ? `${decl} · ${reason}` : reason, ip);
    await hq(op, au, { kind: action, id: a.id });
    return { ok: true, audit: au, declaration: decl };
  }

  /* --- identité et compte --- */
  const k = await get('SELECT * FROM kyc WHERE sujet = ?', String(body.target || ''));
  if (!k) return fail(404, 'identité introuvable');
  if (!inScope(op, k.profil, null)) return fail(403, 'hors de ton périmètre');
  if (action === 'kyc_faux_positif') {
    if (!can(op, 'aml.traiter')) return fail(403, 'réservé à la conformité');
    if (reason.length < 10) return fail(422, 'justification obligatoire (10 caractères minimum)');
    await run('UPDATE kyc SET faux_positif = 1, updated_at = ? WHERE sujet = ?', now, k.sujet); await rescore(k.sujet);
    const au = await audit.write(op, 'Criblage levé (faux positif)', { type: 'kyc', id: k.sujet, label: k.nom || k.sujet }, reason, ip);
    await hq(op, au, { kind: action, id: k.sujet });
    return { ok: true, audit: au };
  }
  if (action === 'kyc_valider' || action === 'kyc_refuser') {
    if (!can(op, 'kyc.verifier', k.profil)) return fail(403, 'action non autorisée pour ton rôle');
    if (k.statut === 'suspendu') return fail(409, 'compte suspendu : à réactiver par la conformité');
    if (action === 'kyc_refuser' && !reason) return fail(422, 'motif obligatoire : il est envoyé à la personne');
    if (action === 'kyc_valider') {
      const c = body.checks || {}, need = [['piece', 'pièce d’identité conforme'], ['selfie', 'selfie conforme à la pièce et à la consigne'], ['criblage', 'criblage consulté']].filter(([x]) => !c[x]);
      if (need.length) return fail(422, `contrôles manquants : ${need.map(([, l]) => l).join(', ')}`);
      if (!k.piece_num) return fail(422, 'aucune pièce d’identité reçue');
      if (json(k.criblage, []).length && !k.faux_positif) return fail(422, 'correspondance sur une liste de sanctions : la conformité doit lever le doute avant toute validation');
      if (k.piece_expiration && k.piece_expiration < day(now)) return fail(422, 'pièce d’identité expirée');
      if (k.ppe && k.ppe !== 'Non' && !can(op, 'aml.traiter')) return fail(403, 'personne politiquement exposée : validation réservée à la conformité');
      if (k.risque_niveau === 'eleve' && !can(op, 'aml.traiter')) return fail(403, 'risque élevé : validation réservée à la conformité');
      const niveau = +body.niveau === 3 && ['grossiste', 'boutiquier'].includes(k.profil) ? 3 : 2;
      if (niveau === 3 && k.profil === 'grossiste' && k.dossier_id && !((await get('SELECT rccm_verifie FROM grossistes WHERE dossier_id = ?', k.dossier_id)) || {}).rccm_verifie) return fail(422, 'niveau 3 : registre du commerce à vérifier d’abord');
      await run("UPDATE kyc SET statut = 'verifie', niveau = ?, verifie_par = ?, verifie_at = ?, motif = NULL, updated_at = ? WHERE sujet = ?", niveau, op.id, now, now, k.sujet);
      const au = await audit.write(op, `Identité vérifiée (niveau ${niveau})`, { type: 'kyc', id: k.sujet, label: `${k.nom || ''} (${k.profil})` }, `${k.piece_type || ''} ${mask(k.piece_num)}`.trim(), ip);
      await app(op, { target: k.sujet, role: k.profil, action: 'kyc', niveau, reason: '' });
      await hq(op, au, { kind: action, id: k.sujet });
      return { ok: true, audit: au, niveau };
    }
    await run("UPDATE kyc SET statut = 'refuse', motif = ?, verifie_par = ?, verifie_at = ?, updated_at = ? WHERE sujet = ?", reason, op.id, now, now, k.sujet);
    const au = await audit.write(op, 'Identité refusée', { type: 'kyc', id: k.sujet, label: `${k.nom || ''} (${k.profil})` }, reason, ip);
    await app(op, { target: k.sujet, role: k.profil, action: 'kyc_refus', reason });
    await hq(op, au, { kind: action, id: k.sujet });
    return { ok: true, audit: au };
  }
  // suspendre / réactiver : conformité seulement ; l'application ne reçoit qu'un message neutre
  if (!can(op, 'aml.traiter')) return fail(403, 'réservé à la conformité');
  if (action === 'suspendre') {
    if (k.statut === 'suspendu') return fail(409, 'compte déjà suspendu');
    if (reason.length < 10) return fail(422, 'motif interne obligatoire (10 caractères minimum, jamais envoyé à la personne)');
    await run("UPDATE kyc SET statut_avant = statut, statut = 'suspendu', updated_at = ? WHERE sujet = ?", now, k.sujet);
    const au = await audit.write(op, 'Compte suspendu (conformité)', { type: 'kyc', id: k.sujet, label: `${k.nom || ''} (${k.profil})` }, reason, ip);
    await app(op, { target: k.sujet, role: k.profil, action: 'suspendre', reason: NEUTRE });
    await hq(op, au, { kind: action, id: k.sujet });
    return { ok: true, audit: au };
  }
  if (k.statut !== 'suspendu') return fail(409, 'compte non suspendu');
  await run('UPDATE kyc SET statut = COALESCE(statut_avant, \'en_verification\'), statut_avant = NULL, updated_at = ? WHERE sujet = ?', now, k.sujet);
  const au = await audit.write(op, 'Compte réactivé (conformité)', { type: 'kyc', id: k.sujet, label: `${k.nom || ''} (${k.profil})` }, reason, ip);
  await app(op, { target: k.sujet, role: k.profil, action: 'reactiver', reason: '', niveau: k.niveau, statut: k.statut_avant || 'en_verification' });
  await hq(op, au, { kind: action, id: k.sujet });
  return { ok: true, audit: au };
}
// HQ : ligne d'audit + signal « conformité » (les opérateurs concernés rechargent leur état)
async function hq(op, au, msg) {
  rt.broadcast('hq', 'audit', { seq: au.seq, at: au.at, operateur: au.operateur, action: au.action, cible: au.cible || '', detail: au.detail || '', hash: au.hash }, { filter: (c) => can(c.op, 'aml.lire') });
  rt.broadcast('hq', 'aml', Object.assign({ at: Date.now(), operator: op.nom }, msg), { filter: (c) => can(c.op, 'aml.lire') || can(c.op, 'kyc.lire') });
}
// Application : décision au même format que les dossiers { target, role, action, reason, operator, at }
async function app(op, d) {
  const m = Object.assign({ operator: 'Équipe Ménagère Pro', at: Date.now() }, d);
  // seul le téléphone de la personne concernée reçoit la décision (audit C3) : sujet = « profil|numéro »
  await rt.toApp(m, String(d.target || '').split('|')[1] || null);
  await webhooks.enqueue(Object.assign({ type: 'decision', profil: d.role }, m));
}

module.exports = { upsertKyc, evaluate, state, decide, screen, rules, ACTIONS, PROFIL_ROLE };
