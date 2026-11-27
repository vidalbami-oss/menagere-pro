// Branche les photos de la bibliothèque Figma (« 03 · Bibliothèque visuelle ») dans les écrans.
// Idempotent : à relancer sans risque (node tools/apply-visuels.js).
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const V = 'assets/img/visuels/';
const img = (id, alt, h, extra = '') => `<img class="photo" src="${V}${id}.jpg" alt="${alt}" style="height:${h}px;border-radius:12px${extra}" loading="lazy">`;

let total = 0;
function edit(file, steps) {
  const p = path.join(ROOT, file);
  let s = fs.readFileSync(p, 'utf8');
  for (const [from, to, label] of steps) {
    const id = (label.match(/\(([A-Z]{3}-\d+)\)|(moto|devanture)/i) || [])[0];
    if (typeof to === 'string' && to.includes('class="photo"')) { const src = to.match(/src="([^"]+)"/)[1]; if (s.includes(src)) { console.log('déjà '+file+' · '+label); continue; } }
    const before = s;
    s = typeof from === 'string' ? s.split(from).join(to) : s.replace(from, to);
    const n = before === s ? 0 : 1;
    total += n;
    console.log(`${n ? 'ok  ' : '--  '}${file} · ${label}`);
  }
  fs.writeFileSync(p, s);
}

// 1. Remplacement des anciennes photos (mêmes emplacements, nouvelles images)
edit('js/app.js', [['assets/img/basket.png', V + 'BAN-01.jpg', 'hub : panier du marché (PHO-01 = BAN-01)']]);
edit('data/menagere-1.js', [
  ['assets/img/basket.png', V + 'PHO-02.jpg', 'bienvenue : panier de légumes'],
  ['assets/img/photo-basket-9bb5ee1f.png', V + 'PHO-02.jpg', 'accueil : panier de légumes'],
  [/assets\/img\/photo-tomatoes-27bae816\.png(" alt="Tomates locales")/g, V + 'PHO-04.jpg$1', 'tomates locales (PHO-04)'],
  [/assets\/img\/photo-tomatoes-27bae816\.png/g, V + 'PHO-03.jpg', 'tomates fraîches (PHO-03)'],
  [/assets\/img\/photo-rice-08029451\.png/g, V + 'PHO-05.jpg', 'riz local 5 kg (PHO-05)'],
]);
edit('data/menagere-2.js', [
  ['assets/img/photo-basket-9bb5ee1f.png', V + 'PHO-02.jpg', 'panier de légumes'],
  ['assets/img/photo-tomatoes-08029451.png', V + 'PHO-05.jpg', 'riz local 5 kg'],
]);
edit('data/boutique.js', [
  [/assets\/img\/photo-rice-08029451\.png/g, V + 'PHO-06.jpg', 'riz 25 kg ouvert (PHO-06)'],
  [/assets\/img\/photo-tomatoes-27bae816\.png/g, V + 'PHO-03.jpg', 'tomates fraîches'],
]);
edit('data/grossiste.js', [
  [/assets\/img\/depot-et-produits-photo-existante-9bb5ee1f\.png/g, V + 'PHO-07.jpg', 'intérieur de dépôt (PHO-07)'],
  ['assets/img/photo-produit-fournie-08029451.png', V + 'PHO-05.jpg', 'vignette sac de riz (PHO-08 = PHO-05)'],
  ['src="assets/img/photo-produit-fournie-27bae816.png" alt="Tomates fraîches"', `src="${V}SCR-07.jpg" alt="Carton d’huile 12 × 1 L"`, 'vignette huile carton (SCR-07)'],
]);
edit('js/app.js', [['assets/img/panier-du-marche.png', V + 'BAN-01.jpg', 'hub web : panier du marché (PHO-01)']]);
edit('data/preparateur.js', [
  [/assets\/img\/photo-marchandise-existante-27bae816\.png(" alt="Photo des tomates achetées")/g, V + 'PHO-10.jpg$1', 'justificatif tomates (PHO-10)'],
  [/assets\/img\/photo-marchandise-existante-27bae816\.png/g, V + 'PHO-03.jpg', 'tomates fraîches'],
  [/assets\/img\/photo-marchandise-existante-08029451\.png/g, V + 'PHO-11.jpg', 'sacs de riz (PHO-11)'],
  [/(<p class="lead">A01 · Abla · scellé et étiqueté<\/p>\s*<div class="fcard">\s*)<img class="photo" src="assets\/img\/photo-marchandise-existante-9bb5ee1f\.png" alt="[^"]*"/,
    `$1<img class="photo" src="${V}PHO-15.jpg" alt="Panier scellé et étiqueté"`, 'panier scellé (PHO-15)'],
  [/assets\/img\/photo-marchandise-existante-9bb5ee1f\.png/g, V + 'PHO-02.jpg', 'panier de légumes'],
]);

// 2. Emplacements ajoutés (visuels disponibles dans Figma, sans image jusqu'ici)
const once = (marker) => new RegExp(marker);
edit('data/preparateur.js', [
  [once('(<p class="fcard-title">Mama Adjo · Poisson</p>)'), `${img('SCR-08', 'Poisson frais', 100)}\n        $1`, 'poisson frais 6 kg (SCR-08)'],
  [once('(<p class="fcard-title">☐ Oignons · 3 kg</p>)'), `${img('SCR-10', 'Oignons en filet', 100)}\n        $1`, 'oignons 3 kg (SCR-10)'],
  [once('(<p class="fcard-title">ticket_poisson_2611\\.jpg</p>)'), `${img('PHO-13', 'Ticket d’achat : poisson', 180, ';object-fit:cover;object-position:center 30%')}\n        $1`, 'ticket poisson (PHO-13)'],
  [once('(<p class="fcard-title">ticket_oignons_2611\\.jpg</p>)'), `${img('PHO-12', 'Ticket d’achat : oignons', 180, ';object-fit:cover;object-position:center 30%')}\n        $1`, 'ticket oignons (PHO-12)'],
]);
edit('data/menagere-1.js', [
  [once('(<div class="card" style="gap:8px;padding:20px 24px" aria-label="Aperçu de la liste papier">)'), `${img('PHO-14', 'Liste de courses papier', 170, ';object-position:center 35%')}\n      $1`, 'liste papier (PHO-14)'],
]);
edit('data/livreur.js', [
  [once('(<div class="fcard">\\s*<p class="fcard-title">Colis A01 · Abla</p>\\s*<p class="fcard-text">1 panier scellé · 4 800)'), `${img('PHO-15', 'Panier scellé', 120)}\n      $1`, 'colis scellé (PHO-15)'],
  [once('(<p class="lead">Créer un compte\\. Les documents doivent être validés avant toute tournée\\.</p>)'),
    `$1\n      <img class="photo" src="${V}livreur-vite-frais.png" alt="Livreur à moto au marché" style="height:260px;border-radius:16px;object-position:center top" loading="lazy">`, 'illustration livreur « Vite & Frais »'],
  [once('(<p class="fcard-title">moto_demo\\.jpg</p>)'), `${img('MOTO', 'Photo de la moto', 150)}\n        $1`, 'moto de livraison (MOTO)'],
]);
edit('data/boutique.js', [
  [once('(<p class="p">Inscrivez votre boutique pour recevoir des paniers et commander vos stocks après validation\\.</p>)'), `$1\n      ${img('DEVANTURE', 'Devanture de boutique de quartier', 160)}`, 'devanture de boutique'],
]);
// 3. Images fournies ensuite (idempotent : une fois la vignette posée, le motif ne correspond plus)
// (vignettes 56 / 40 px et illustration « Vite & Frais »)
const th = (file, alt) => `<img class="line-thumb" src="${V}${file}" alt="${alt}" loading="lazy">`;
const addThumb = (title, file, alt) => [new RegExp(`(<(?:a|button) class="card(?: tight)?"[^>]*>)(<p class="card-title">${title}</p>)`, 'g'), `$1${th(file, alt)}$2`, `vignette ${file} · ${title}`];
edit('data/menagere-1.js', [
  addThumb('Tomates • 2 kg', 'tomates-panier-56.png', 'Tomates'),
  addThumb('Riz local • Sac de 5 kg', 'riz-sac-56.png', 'Sac de riz'),
  addThumb('Riz local • 5 kg', 'riz-cuisine-40.png', 'Sac de riz'),
]);
edit('data/menagere-2.js', [addThumb('Riz local • 5 kg', 'riz-cuisine-40.png', 'Sac de riz')]);
edit('data/boutique.js', [
  addThumb('Riz local • 1 sac de 5 kg', 'riz-sac-56.png', 'Sac de riz'),
  addThumb('Riz local • Sac de 5 kg', 'riz-sac-56.png', 'Sac de riz'),
]);

console.log(`\n${total} modifications`);
