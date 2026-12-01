/* Décisions des opérateurs, appliquées côté serveur (le navigateur ne fait qu'afficher).
   Chaque décision : contrôle des droits (RBAC + périmètre) → règles métier → écriture → audit chaîné
   → diffusion en direct (HQ + application) → webhook sortant vers le back-end de l'application. */
const { get, run, tx, json } = require('./db');
const { can, inScope } = require('./security');
const audit = require('./audit');
const rt = require('./realtime');
const webhooks = require('./webhooks');
const { ROLE_PROFIL } = require('./events');

// contrôles obligatoires avant validation (mêmes clés que l'interface)
async function requiredChecks(d) {
  if (d.profil === 'grossiste') { const g = (await get('SELECT rccm, rccm_verifie FROM grossistes WHERE dossier_id = ?', d.id)) || {}; return [g.rccm ? 'rccm' : 'loc', 'id']; }
  return { boutiquier: ['photo', 'prix'], preparateur: ['id', 'photo', 'entretien'], livreur: ['plaque', 'etat', 'papiers'], menage: [] }[d.profil] || [];
}
const fail = (code, error) => ({ ok: false, code, error });
const LABEL = { valider: 'Dossier validé', refuser: 'Dossier refusé', demander: 'Pièce demandée', rccm: 'Registre du commerce vérifié', article: 'Contrôle d’article', alerte: 'Message de l’équipe' };

async function decide(op, body, ip) {
  const action = String(body.action || ''), reason = String(body.reason || '').trim().slice(0, 1000);
  if (!LABEL[action]) return fail(400, 'action inconnue');

  /* --- message de l'équipe (chat anonyme ou relance d'une rupture) --- */
  if (action === 'alerte') {
    const isChat = String(body.target || '').includes('.');
    if (!can(op, isChat ? 'chat.intervenir' : 'rupture.relancer')) return fail(403, 'action non autorisée pour ton rôle');
    if (!reason) return fail(422, 'message vide');
    if (isChat) await run('INSERT INTO chat_messages (thread, from_role, text, masque, at) VALUES (?,?,?,?,?)', String(body.target).slice(0, 60), 'operateur', reason, 0, Date.now());
    const a = await audit.write(op, isChat ? 'Intervention dans le chat' : 'Relance fin de stock', { type: isChat ? 'chat' : 'rupture', id: body.target, label: String(body.target) }, reason, ip);
    // chat : chaque participant du fil (« 042.menagere-preparateur ») reçoit le message de l'équipe
    const roles = isChat ? String(body.target).split('.')[1].split('-') : [body.role || 'preparateur'];
    for (const [i, r] of roles.entries()) await publish(op, { target: body.target, role: r, action, reason }, i ? null : a);
    return { ok: true, audit: a };
  }

  const d = await get('SELECT * FROM dossiers WHERE id = ?', String(body.target || ''));
  if (!d) return fail(404, 'dossier introuvable');
  if (!inScope(op, d.profil, d.commune)) return fail(403, 'dossier hors de ton périmètre');

  /* --- registre du commerce vérifié --- */
  if (action === 'rccm') {
    if (!can(op, 'rccm.verifier', d.profil)) return fail(403, 'action non autorisée pour ton rôle');
    const g = await get('SELECT rccm FROM grossistes WHERE dossier_id = ?', d.id);
    if (!g || !g.rccm) return fail(422, 'aucun registre du commerce renseigné');
    await run('UPDATE grossistes SET rccm_verifie = 1, rccm_verifie_par = ?, rccm_verifie_le = ? WHERE dossier_id = ?', op.id, Date.now(), d.id);
    const checks = Object.assign(json(d.checks, {}), { rccm: true });
    await run('UPDATE dossiers SET checks = ?, updated_at = ? WHERE id = ?', JSON.stringify(checks), Date.now(), d.id);
    const a = await audit.write(op, LABEL.rccm, { type: 'dossier', id: d.id, label: `${d.nom} (grossiste)` }, g.rccm, ip);
    await publish(op, { target: d.id, role: d.profil, action, rccmVerifie: true }, a, d);
    return { ok: true, audit: a };
  }

  /* --- contrôle d'un article (boutique) --- */
  if (action === 'article') {
    if (!can(op, 'article.controler', d.profil)) return fail(403, 'action non autorisée pour ton rôle');
    const art = Number.isSafeInteger(+body.articleId) ? await get('SELECT * FROM articles WHERE id = ? AND dossier_id = ?', +body.articleId, d.id) : null;
    if (!art) return fail(404, 'article introuvable');
    await run('UPDATE articles SET controle = ? WHERE id = ?', body.ok === false ? 'refuse' : 'accepte', art.id);
    const a = await audit.write(op, body.ok === false ? 'Article refusé' : 'Article accepté', { type: 'article', id: String(art.id), label: `${art.nom} · ${d.nom}` }, reason, ip);
    await publish(op, { target: d.id, role: d.profil, action, articleId: art.id, ok: body.ok !== false }, a, d);
    return { ok: true, audit: a };
  }

  /* --- valider / demander une pièce / refuser --- */
  if (!can(op, 'dossier.decider', d.profil)) return fail(403, 'action non autorisée pour ton rôle');
  if (!['en_attente', 'pieces'].includes(d.statut)) return fail(409, 'décision déjà prise sur ce dossier');
  if (action !== 'valider' && !reason) return fail(422, 'motif obligatoire : il est envoyé à la personne');
  const checks = Object.assign(json(d.checks, {}), body.checks && typeof body.checks === 'object' ? Object.fromEntries(Object.entries(body.checks).map(([k, v]) => [k.slice(0, 20), !!v])) : {});
  if (action === 'valider') {
    if (d.profil === 'grossiste') { const g = (await get('SELECT rccm_verifie FROM grossistes WHERE dossier_id = ?', d.id)) || {}; if (g.rccm_verifie) checks.rccm = true; }
    const missing = (await requiredChecks(d)).filter((k) => !checks[k]);
    if (missing.length) return fail(422, `contrôles manquants : ${missing.join(', ')}`);
  }
  const statut = { valider: 'valide', refuser: 'refuse', demander: 'pieces' }[action];
  // décision prise une seule fois, même si deux opérateurs cliquent en même temps (condition sur le statut)
  const done = await tx(async () => {
    const u = await run("UPDATE dossiers SET statut = ?, checks = ?, decided_by = ?, decided_at = ?, decision_motif = ?, updated_at = ? WHERE id = ? AND statut IN ('en_attente', 'pieces')", statut, JSON.stringify(checks), op.id, Date.now(), reason || null, Date.now(), d.id);
    if (!u.changes) return false;
    if (d.profil === 'grossiste' && checks.rccm) await run('UPDATE grossistes SET rccm_verifie = 1, rccm_verifie_par = COALESCE(rccm_verifie_par, ?), rccm_verifie_le = COALESCE(rccm_verifie_le, ?) WHERE dossier_id = ? AND rccm IS NOT NULL', op.id, Date.now(), d.id);
    return true;
  });
  if (!done) return fail(409, 'décision déjà prise sur ce dossier');
  const refused = await get("SELECT string_agg(nom, ', ') AS n FROM articles WHERE dossier_id = ? AND controle = 'refuse'", d.id);
  const a = await audit.write(op, LABEL[action], { type: 'dossier', id: d.id, label: `${d.nom} (${d.profil})` }, [reason, refused && refused.n ? `Articles refusés : ${refused.n}` : ''].filter(Boolean).join(' · '), ip);
  await publish(op, { target: d.id, role: d.profil, action, reason, statut, checks }, a, d);
  return { ok: true, statut, audit: a };
}

async function publish(op, dec, a, dossier) {
  const msg = Object.assign({ at: Date.now(), operator: op.nom }, dec);
  // HQ : la décision et la ligne d'audit, aux opérateurs qui voient ce dossier
  rt.broadcast('hq', 'decision', msg, { filter: (c) => !dossier || inScope(c.op, dossier.profil, dossier.commune) });
  if (a) rt.broadcast('hq', 'audit', a, { filter: (c) => can(c.op, 'audit.lire') });
  // Application : même format que le relais d'origine { target, role, action, reason, operator }
  // pas de nom d'opérateur vers l'application ; seul le téléphone du dossier la reçoit (audit C3)
  const app = { target: dec.target, role: dec.role, action: dec.action, reason: dec.reason, operator: 'Équipe Ménagère Pro', at: msg.at };
  await rt.toApp(app, dossier ? dossier.tel : null);
  await webhooks.enqueue(Object.assign({ type: 'decision', profil: ROLE_PROFIL[dec.role] || dec.role }, app));
}

module.exports = { decide, requiredChecks };
