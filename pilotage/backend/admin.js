/* Désigner le super administrateur de Ménagère Pro HQ (rôle « superviseur », tous espaces, toutes zones).
   node pilotage/backend/admin.js super <email> ["Nom affiché"]
     - crée le compte s'il n'existe pas, sinon le promeut ;
     - le mot de passe est saisi ici, masqué (12 caractères minimum) : il n'est ni affiché ni stocké en clair ;
     - ferme les sessions ouvertes du compte ;
     - désactive le compte provisoire du premier démarrage (admin@menagerepro.ci), dont le mot de passe
       a été affiché dans la console, sauf s'il a été désigné lui-même avec cette commande ;
     - inscrit l'opération au journal d'audit.
   Le serveur peut rester démarré pendant l'opération. */
const crypto = require('crypto');
const readline = require('readline');
const { get, run, all } = require('./db');
const sec = require('./security');
const audit = require('./audit');

const [, , cmd, emailArg, nomArg] = process.argv;
const email = String(emailArg || '').trim().toLowerCase();
if (cmd !== 'super' || !/^\S+@\S+\.\S+$/.test(email)) {
  console.log('Utilisation : node pilotage/backend/admin.js super <email> ["Nom affiché"]');
  process.exit(1);
}

function askHidden(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    let muted = false;
    rl._writeToOutput = (s) => { if (!muted) rl.output.write(s); else if (s.includes('\n')) rl.output.write('\n'); else rl.output.write('*'); };
    rl.question(question, (a) => { rl.close(); resolve(a); });
    muted = true;
  });
}

(async () => {
  if (!process.stdin.isTTY) { console.log('Lance cette commande dans un terminal : le mot de passe doit être saisi au clavier.'); process.exit(1); }
  const pw = await askHidden(`Mot de passe du super administrateur ${email} (12 caractères minimum) : `);
  const pw2 = await askHidden('Confirme le mot de passe : ');
  if (pw.length < 12) { console.log('Mot de passe trop court (12 caractères minimum).'); process.exit(1); }
  if (pw !== pw2) { console.log('Les deux saisies sont différentes.'); process.exit(1); }

  const now = Date.now(), hash = sec.hashPassword(pw);
  let op = get('SELECT * FROM operateurs WHERE email = ? COLLATE NOCASE', email);
  if (op) {
    run("UPDATE operateurs SET role = 'superviseur', espaces = '[\"*\"]', zones = '[\"*\"]', actif = 1, password_hash = ?, nom = COALESCE(?, nom) WHERE id = ?", hash, nomArg || null, op.id);
  } else {
    const id = 'OP-' + crypto.randomBytes(4).toString('hex').toUpperCase();
    run("INSERT INTO operateurs (id, nom, email, role, espaces, zones, actif, password_hash, created_at) VALUES (?,?,?,'superviseur','[\"*\"]','[\"*\"]',1,?,?)", id, nomArg || 'Super administrateur', email, hash, now);
    op = { id };
  }
  run('DELETE FROM sessions WHERE operateur_id = ?', op.id);
  const me = sec.publicOp(get('SELECT * FROM operateurs WHERE id = ?', op.id));
  audit.write(null, 'Super administrateur désigné', { type: 'operateur', id: me.id, label: me.nom }, `${email} · rôle superviseur · tous espaces et zones`, 'console');

  // compte provisoire du premier démarrage : désactivé
  // … sauf s'il a lui-même été désigné super administrateur avec cette commande (nouveau mot de passe)
  const provisoire = get("SELECT * FROM operateurs o WHERE email = 'admin@menagerepro.ci' COLLATE NOCASE AND id != ? AND actif = 1 AND NOT EXISTS (SELECT 1 FROM audit a WHERE a.action = 'Super administrateur désigné' AND a.cible_id = o.id)", op.id);
  if (provisoire) {
    run('UPDATE operateurs SET actif = 0 WHERE id = ?', provisoire.id);
    run('DELETE FROM sessions WHERE operateur_id = ?', provisoire.id);
    audit.write(null, 'Opérateur désactivé', { type: 'operateur', id: provisoire.id, label: provisoire.nom }, 'compte provisoire du premier démarrage', 'console');
  }
  const supers = all("SELECT email FROM operateurs WHERE role = 'superviseur' AND actif = 1").map((x) => x.email);
  console.log(`\nOK : ${email} est super administrateur de HQ (${me.id}).`);
  if (provisoire) console.log('Compte provisoire admin@menagerepro.ci désactivé.');
  console.log(`Superviseurs actifs : ${supers.join(', ')}`);
  console.log('Connecte-toi sur http://localhost:5180 avec cet e-mail et ce mot de passe.');
})();
