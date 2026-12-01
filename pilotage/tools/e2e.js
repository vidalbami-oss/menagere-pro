/* Parcours de bout en bout du HQ : node tools/e2e.js
   Sans argument : démarre un serveur local (PGlite en mémoire, pièces sur un disque temporaire) et le teste.
   Contre un déploiement : E2E_BASE=https://… E2E_APP_KEY=… E2E_EMAIL=… E2E_PASSWORD=… node tools/e2e.js
     (E2E_HEADER="nom: valeur" facultatif, par exemple pour la protection des déploiements de prévisualisation).
   Session de l'appareil (audit C1) : en local, le code est lu sur un faux WhatsApp démarré par le test ;
     contre un déploiement : E2E_APP_TOKEN (jeton de session d'un téléphone de test) et E2E_TEL (son numéro).
   Parcours : événements de l'app (X-App-Key + session) → connexion opérateur → /api/state → pièces (entière et en morceaux)
   → lien signé (lecture, Range, falsification) → décisions → sondage → flux de l'app → audit chaîné → bannissement.
   Le bannissement vient en dernier : contre un déploiement, l'IP de test reste bannie BAN_MINUTES. */
const { spawn } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');

const REMOTE = process.env.E2E_BASE;
const PORT = 5199;
const BASE = (REMOTE || `http://127.0.0.1:${PORT}`).replace(/\/+$/, '');
const KEY = process.env.E2E_APP_KEY || 'cle-e2e-' + crypto.randomBytes(8).toString('hex');
const EMAIL = process.env.E2E_EMAIL || 'e2e@menagerepro.ci';
const PASS = process.env.E2E_PASSWORD || crypto.randomBytes(12).toString('base64url');
const EXTRA = {}; if (process.env.E2E_HEADER) { const i = process.env.E2E_HEADER.indexOf(':'); EXTRA[process.env.E2E_HEADER.slice(0, i).trim()] = process.env.E2E_HEADER.slice(i + 1).trim(); }
const RUN = crypto.randomBytes(4).toString('hex');
let ipN = 10; const nextIp = () => `203.0.113.${ipN++}`; // adresses de test (RFC 5737), serveur local seulement
let IP = nextIp();

let ok = 0, ko = 0;
const check = (cond, label, extra) => { if (cond) { ok++; console.log('  OK  ' + label); } else { ko++; console.log('  ÉCHEC ' + label + (extra !== undefined ? ' → ' + JSON.stringify(extra).slice(0, 300) : '')); } };
async function req(method, p, { body, headers = {}, raw } = {}) {
  const h = Object.assign({}, EXTRA, REMOTE ? {} : { 'X-Forwarded-For': IP }, headers);
  if (body !== undefined && !raw) h['Content-Type'] = 'application/json';
  const r = await fetch(BASE + p, { method, headers: h, body: raw || (body !== undefined ? JSON.stringify(body) : undefined), redirect: 'manual' });
  const buf = Buffer.from(await r.arrayBuffer());
  let json = null; try { json = JSON.parse(buf.toString('utf8')); } catch (_) {}
  return { status: r.status, json: json || {}, buf, headers: r.headers };
}
let APP_TOKEN = process.env.E2E_APP_TOKEN || '';
const auth = () => (APP_TOKEN ? { Authorization: 'Bearer ' + APP_TOKEN } : {});
const app = (p, body) => req('POST', p, { body, headers: Object.assign({ 'X-App-Key': KEY }, auth()) });
/* faux WhatsApp (serveur local) : garde le dernier code envoyé */
const fakeWa = { codes: [] };
function startFakeWhatsApp() {
  return new Promise((resolve) => {
    const srv = require('http').createServer((rq, rs) => { let b = ''; rq.on('data', (c) => { b += c; }); rq.on('end', () => { try { fakeWa.codes.push(JSON.parse(b).template.components[0].parameters[0].text); } catch (_) {} rs.writeHead(200, { 'Content-Type': 'application/json' }); rs.end(JSON.stringify({ messages: [{ id: 'wamid.E2E' }] })); }); });
    srv.listen(0, '127.0.0.1', () => resolve(srv));
  });
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function startLocal() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hq-e2e-'));
  const wa = await startFakeWhatsApp();
  const env = Object.assign({}, process.env, { NODE_ENV: 'test', PORT: String(PORT), HOST: '127.0.0.1', DATA_DIR: dir, DB_MEMORY: '1', APP_KEY: KEY, ADMIN_EMAIL: EMAIL, ADMIN_PASSWORD: PASS, TRUST_PROXY: '1', OTP_PROVIDER: 'meta', WHATSAPP_API_BASE: `http://127.0.0.1:${wa.address().port}`, WHATSAPP_ACCESS_TOKEN: 'jeton-e2e', WHATSAPP_PHONE_NUMBER_ID: '123456789012345', WHATSAPP_OTP_TEMPLATE_NAME: 'menagere_pro_otp', DATABASE_URL: process.env.E2E_DATABASE_URL || '', POSTGRES_URL: '', DB_SCHEMA: process.env.E2E_DB_SCHEMA || '', BLOB_READ_WRITE_TOKEN: '', LOGIN_MAX_FAILS: '5', BAN_STRIKES: '3' });
  const child = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], { env, stdio: ['ignore', 'pipe', 'pipe'] });
  let log = ''; child.stdout.on('data', (d) => { log += d; }); child.stderr.on('data', (d) => { log += d; });
  for (let i = 0; i < 100; i++) { await wait(300); try { const r = await fetch(BASE + '/api/health'); if (r.ok) return { child, dir, wa, log: () => log }; } catch (_) {} }
  console.log(log); throw new Error('le serveur local ne démarre pas');
}

(async () => {
  const local = REMOTE ? null : await startLocal();
  console.log(`HQ testé : ${BASE}${REMOTE ? '' : ' (serveur local, base en mémoire)'}\n`);
  try {
    /* 1. Santé et canal application */
    check((await req('GET', '/api/health')).json.ok === true, 'santé : /api/health');
    const bad = await req('POST', '/api/events', { body: [], headers: { 'X-App-Key': 'mauvaise-cle' } });
    check(bad.status === 401, 'clé application fausse : 401', bad.status);
    const tel = process.env.E2E_TEL || '07' + String(Date.now()).slice(-8);
    // session de l'appareil : sans elle, l'application ne peut rien envoyer (audit C1)
    check((await app('/api/events', [])).status === 401, 'événements sans session : 401');
    if (!REMOTE) {
      check((await app('/api/otp/send', { phone: '123' })).status === 422, 'OTP : numéro invalide, 422');
      const o = await app('/api/otp/send', { phone: tel, lang: 'fr' });
      check(o.status === 200 && fakeWa.codes.length === 1, 'OTP : code envoyé (faux WhatsApp local)', o.status);
      const v = await app('/api/otp/verify', { phone: tel, code: fakeWa.codes[0] });
      APP_TOKEN = v.json.token || '';
      check(v.status === 200 && APP_TOKEN.length >= 40, 'OTP : code bon → session de l’appareil', v.status);
    }
    const evs = [
      { id: `e2e-${RUN}-session`, type: 'session', role: 'livreur', at: Date.now(), data: { role: 'livreur' } },
      { id: `e2e-${RUN}-cmd`, type: 'commande', role: 'menagere', at: Date.now(), data: { id: `CMD-E2E-${RUN}`, client: 'Test E2E', quartier: 'Cocody', total: 12500, items: [1, 2], phone: tel } },
    ];
    const r1 = await app('/api/events', evs);
    check(r1.status === 202 && r1.json.received === 2, 'événements de l’app reçus (202)', r1.json);
    const r1b = await app('/api/events', evs);
    check(r1b.json.duplicates === 2, 'même lot renvoyé : dédupliqué', r1b.json);
    const trap = await app('/api/events', [{ id: `e2e-${RUN}-xss`, type: 'notification', data: { title: '<script>alert(1)</script>' } }]);
    check(trap.json.rejected && trap.json.rejected.length === 1, 'événement piégé (XSS) refusé, sans bloquer le lot', trap.json);

    /* 2. Pièces : photo entière, vidéo en morceaux */
    const img = crypto.randomBytes(200 * 1024);
    const up1 = await req('POST', `/api/uploads?ref=E2E&label=Photo%20du%20permis`, { raw: img, headers: { ...auth(), 'X-App-Key': KEY, 'Content-Type': 'image/jpeg' } });
    check(up1.status === 201 && up1.json.complete === true, 'photo téléversée en une fois (201)', up1.json);
    const vid = crypto.randomBytes(9 * 1048576 + 12345), CH = 3.5 * 1048576;
    let vidId = null, part = 0, last = null;
    for (let off = 0; off < vid.length; off += CH, part++) {
      const chunk = vid.subarray(off, Math.min(vid.length, off + CH));
      last = part === 0
        ? await req('POST', `/api/uploads?ref=E2E&label=Vid%C3%A9o&size=${vid.length}`, { raw: chunk, headers: { ...auth(), 'X-App-Key': KEY, 'Content-Type': 'video/mp4' } })
        : await req('POST', `/api/uploads/${vidId}?part=${part}`, { raw: chunk, headers: { ...auth(), 'X-App-Key': KEY, 'Content-Type': 'video/mp4' } });
      if (part === 0) vidId = last.json.id;
      if (!last.json.ok) break;
    }
    check(last && last.json.complete === true && last.json.received === vid.length, `vidéo de ${(vid.length / 1048576).toFixed(1)} Mo envoyée en ${part} morceaux`, last && last.json);
    const tooBig = await req('POST', `/api/uploads?ref=E2E&label=x&size=${200 * 1048576}`, { raw: Buffer.alloc(10), headers: { ...auth(), 'X-App-Key': KEY, 'Content-Type': 'video/mp4' } });
    check(tooBig.status === 413, 'pièce au-delà du plafond annoncée : 413', tooBig.status);
    const badType = await req('POST', `/api/uploads?ref=E2E&label=x`, { raw: Buffer.from('MZ'), headers: { ...auth(), 'X-App-Key': KEY, 'Content-Type': 'application/x-msdownload' } });
    check(badType.status === 415, 'type de fichier refusé : 415', badType.status);

    /* 3. Inscription d'un livreur qui cite les pièces */
    const insc = await app('/api/events', [{ id: `e2e-${RUN}-insc`, type: 'inscription', role: 'livreur', at: Date.now(), data: { profil: 'livreur', fichiersIds: { permis: up1.json.id, video_moto: vidId }, videoDuree: 12, data: { prenom: 'Test', nom: `E2E ${RUN}`, tel, commune: 'Cocody', vehicule: 'Moto', immat: 'AB-123-CI', permis: 'P-42' } } }]);
    check(insc.json.received === 1, 'inscription livreur reçue', insc.json);

    /* 4. Connexion opérateur */
    const badLogin = await req('POST', '/api/auth/login', { body: { email: EMAIL, password: 'pas-le-bon' } });
    check(badLogin.status === 401, 'mauvais mot de passe : 401', badLogin.status);
    const login = await req('POST', '/api/auth/login', { body: { email: EMAIL, password: PASS } });
    check(login.status === 200 && !!login.json.token, 'connexion de l’opérateur', login.json.error);
    const T = { Authorization: 'Bearer ' + login.json.token };
    check((await req('GET', '/api/state')).status === 401, 'état sans jeton : 401');

    /* 5. État réel */
    const st = await req('GET', '/api/state', { headers: T });
    const dos = (st.json.dossiers || []).find((d) => d.nom === `Test E2E ${RUN}`);
    check(st.status === 200 && !!dos, 'le dossier du livreur apparaît dans /api/state', st.json.error || (st.json.dossiers || []).length);
    check((st.json.commandes || []).some((c) => c.id === `CMD-E2E-${RUN}`), 'la commande apparaît dans /api/state');
    check(st.json.cursors && st.json.cursors.events > 0, 'curseurs du sondage fournis', st.json.cursors);

    /* 6. Lecture signée des pièces */
    const vUrl = dos && dos.fichiers['Vidéo de la moto'], pUrl = dos && dos.fichiers['Photo du permis'];
    check(!!vUrl && !!pUrl && !/blob\.vercel-storage|data\//.test(vUrl + pUrl), 'liens des pièces : signés, sur /api/files (aucune adresse de stockage)', [vUrl, pUrl]);
    if (vUrl && pUrl) {
      const rel = (u) => u.replace(/^https?:\/\/[^/]+/, '');
      const g1 = await req('GET', rel(pUrl));
      check(g1.status === 200 && g1.buf.equals(img), 'photo relue à l’identique', g1.status);
      const g2 = await req('GET', rel(vUrl));
      check(g2.status === 200 && g2.buf.equals(vid), 'vidéo relue à l’identique (morceaux recollés)', [g2.status, g2.buf.length]);
      const a = 3 * 1048576 + 100, b = 4 * 1048576 + 200;
      const g3 = await req('GET', rel(vUrl), { headers: { Range: `bytes=${a}-${b}` } });
      check(g3.status === 206 && g3.buf.equals(vid.subarray(a, b + 1)), 'lecture partielle (Range) à cheval sur deux morceaux', [g3.status, g3.buf.length]);
      const forged = rel(vUrl).replace(/sig=([a-f0-9])/, (m, c) => 'sig=' + (c === 'a' ? 'b' : 'a'));
      check((await req('GET', forged)).status === 403, 'lien falsifié : 403');
      check((await req('GET', `/api/files/${vidId}`)).status === 403, 'lien sans signature : 403');
    }

    /* 7. Décisions et sondage */
    const p0 = await req('GET', `/api/events?after=${st.json.seq}&audit=${st.json.cursors.audit}&decision=${st.json.cursors.decision}&aml=${st.json.cursors.aml}`, { headers: T });
    check(p0.status === 200 && Array.isArray(p0.json.events), 'sondage /api/events (curseurs)', p0.json);
    const stream = appStream(); await wait(2500); // le flux part du dernier numéro : ouvert avant les décisions
    const d1 = await req('POST', '/api/decisions', { headers: T, body: { action: 'valider', target: dos && dos.id, checks: {} } });
    check(d1.status === 422, 'validation sans les contrôles obligatoires : 422', d1.json);
    const d2 = await req('POST', '/api/decisions', { headers: T, body: { action: 'demander', target: dos && dos.id, reason: 'Photo de la plaque floue (test automatique)' } });
    check(d2.status === 200 && d2.json.statut === 'pieces', 'pièce demandée (décision enregistrée)', d2.json);
    const d3 = await req('POST', '/api/decisions', { headers: T, body: { action: 'valider', target: dos && dos.id, checks: { plaque: true, etat: true, papiers: true } } });
    check(d3.status === 200 && d3.json.statut === 'valide', 'dossier validé', d3.json);
    const d4 = await req('POST', '/api/decisions', { headers: T, body: { action: 'valider', target: dos && dos.id, checks: { plaque: true, etat: true, papiers: true } } });
    check(d4.status === 409, 'seconde décision sur le même dossier : 409', d4.status);
    const p1 = await req('GET', `/api/events?after=${st.json.seq}&audit=${st.json.cursors.audit}&decision=${st.json.cursors.decision}&aml=${st.json.cursors.aml}`, { headers: T });
    check((p1.json.decisions || []).filter((d) => d.target === (dos && dos.id)).length === 2, 'le sondage rapporte les 2 décisions (lues en base)', p1.json.decisions);
    check((p1.json.audit || []).some((a) => a.action === 'Dossier validé'), 'le sondage rapporte la ligne d’audit');
    check(p1.json.presence && p1.json.presence.hq >= 1, 'présence lue en base', p1.json.presence);
    if (stream) { const got = await stream; check(got.some((d) => d.target === (dos && dos.id) && d.action === 'valider'), 'flux de l’app : décision reçue (SSE lu en base)', got); }

    /* 8. Audit chaîné */
    const au = await req('GET', '/api/audit?limit=50', { headers: T });
    check((au.json.audit || []).some((a) => a.action === 'Dossier validé' && a.cible.includes(`E2E ${RUN}`)), 'décision visible dans l’audit');
    const v = await req('GET', '/api/audit/verify', { headers: T });
    check(v.json.ok === true && v.json.checked > 0, `chaîne d’audit intacte (${v.json.checked} lignes)`, v.json);
    check((await req('POST', '/api/auth/logout', { headers: T })).status === 200, 'déconnexion');
    check((await req('GET', '/api/me', { headers: T })).status === 401, 'jeton révoqué après déconnexion');

    /* 9. Bouclier : verrouillage puis bannissement (stockés en base) */
    if (!REMOTE) IP = nextIp();
    let last429 = 0;
    for (let i = 0; i < 6; i++) { const r = await req('POST', '/api/auth/login', { body: { email: 'inconnu@exemple.ci', password: 'x' + i } }); if (r.status === 429) last429++; }
    check(last429 >= 1, '6 échecs de connexion : verrouillage (429)', last429);
    // sous /api/ : sur Vercel, les autres chemins sont servis par le CDN (404) sans passer par le bouclier
    await req('GET', '/api/.env'); await req('GET', '/api/wp-login.php');
    const banned = await req('GET', '/api/health');
    check(banned.status === 403, 'scans après verrouillage : IP bannie (403 partout)', banned.status);
    if (!REMOTE) {
      IP = nextIp();
      const relog = await req('POST', '/api/auth/login', { body: { email: EMAIL, password: PASS } });
      const sec = await req('GET', '/api/security', { headers: { Authorization: 'Bearer ' + relog.json.token } });
      check((sec.json.bans || []).some((b) => b.cle === 'ip:203.0.113.' + (ipN - 2)), 'bannissement inscrit dans security_bans', sec.json.bans);
      check((sec.json.logs || []).some((l) => l.type === 'bannissement'), 'incident inscrit dans security_logs');
    }
  } finally {
    if (local) { local.child.kill(); if (ko) console.log('\n--- journal du serveur ---\n' + local.log().split('\n').filter((l) => !l.includes('[SECURITY_ALERT]')).slice(-40).join('\n')); fs.rmSync(local.dir, { recursive: true, force: true }); }
  }
  console.log(`\n${ok} OK · ${ko} échec(s)`);
  if (local && local.wa) local.wa.close();
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

/* Flux SSE de l'application : décisions reçues pendant ~12 s */
function appStream() {
  return new Promise(async (resolve) => {
    const got = [], ctl = new AbortController();
    setTimeout(() => { ctl.abort(); resolve(got); }, 12000);
    const t = await req('POST', '/api/app/ticket', { headers: Object.assign({ 'X-App-Key': KEY }, auth()) });
    fetch(`${BASE}/api/stream?client=app&ticket=${encodeURIComponent(t.json.ticket || '')}`, { signal: ctl.signal, headers: Object.assign({}, EXTRA, REMOTE ? {} : { 'X-Forwarded-For': IP }) }).then(async (r) => {
      const dec = new TextDecoder(); let buf = '';
      for await (const c of r.body) {
        buf += dec.decode(c, { stream: true });
        let i; while ((i = buf.indexOf('\n\n')) >= 0) { const block = buf.slice(0, i); buf = buf.slice(i + 2); if (/event: decision/.test(block)) { const m = /data: (.*)/.exec(block); try { got.push(JSON.parse(m[1])); } catch (_) {} } }
      }
    }).catch(() => {});
  });
}
