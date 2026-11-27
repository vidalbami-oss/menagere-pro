/* Catalogue des produits de consommation courante à Abidjan (Côte d'Ivoire).
   Chaque article : [nom, unité détail, prix détail (F CFA), conditionnement gros, prix gros (F CFA)].
   Prix INDICATIFS, à remplacer par les prix réels des boutiques et grossistes.

   Affichage :
   - Ménagère  → écran « catalog » : prix détail (boutiques du quartier & marché). Jamais les grossistes.
   - Boutique  → écran « wholesalecatalog » : conditionnement et prix de gros (réservé aux boutiques validées).
   - Grossiste → écran « catalog » : son catalogue de gros. */
(function () {
  const MP = window.MP;

  const RAYONS = [
    { id: 'riz', name: 'Riz & céréales', items: [
      ['Riz parfumé brisé', '1 kg', 600, 'Sac 25 kg', 14000],
      ['Riz parfumé long grain', '1 kg', 750, 'Sac 25 kg', 17500],
      ['Riz local ivoirien', '1 kg', 550, 'Sac 50 kg', 25000],
      ['Riz parfumé', 'Sac 5 kg', 3500, 'Lot 5 sacs de 5 kg', 16500],
      ['Maïs grain', '1 kg', 350, 'Sac 50 kg', 15000],
      ['Farine de maïs', '1 kg', 500, 'Sac 25 kg', 11000],
      ['Farine de blé', '1 kg', 700, 'Sac 50 kg', 30000],
      ['Mil', '1 kg', 600, 'Sac 50 kg', 26000],
      ['Fonio', '1 kg', 1500, 'Sac 25 kg', 33000],
      ['Couscous de blé', '1 kg', 1200, 'Carton 10 kg', 11000],
      ['Spaghetti', '500 g', 400, 'Carton 20 × 500 g', 7200],
      ['Macaroni', '500 g', 400, 'Carton 20 × 500 g', 7200],
      ['Flocons d’avoine', '500 g', 1200, 'Carton 12 × 500 g', 13000],
      ['Haricot niébé', '1 kg', 1000, 'Sac 50 kg', 45000],
      ['Lentilles', '500 g', 800, 'Carton 20 × 500 g', 14500],
      ['Arachide décortiquée', '1 kg', 1200, 'Sac 50 kg', 52000],
    ] },
    { id: 'vivrier', name: 'Vivrier & tubercules', items: [
      ['Igname kponan', '1 kg', 600, 'Sac 100 kg', 50000],
      ['Igname bètè-bètè', '1 kg', 450, 'Sac 100 kg', 38000],
      ['Manioc frais', '1 kg', 250, 'Sac 100 kg', 20000],
      ['Banane plantain', 'Main (≈ 6)', 1000, 'Régime', 4500],
      ['Attiéké', 'Sachet', 200, 'Carton 50 sachets', 8500],
      ['Attiéké garba (gros grain)', 'Sachet', 200, 'Carton 50 sachets', 8500],
      ['Placali', 'Boule', 200, 'Lot 50 boules', 8500],
      ['Gari', '1 kg', 700, 'Sac 50 kg', 30000],
      ['Patate douce', '1 kg', 400, 'Sac 50 kg', 16000],
      ['Taro', '1 kg', 600, 'Sac 50 kg', 25000],
      ['Pomme de terre', '1 kg', 800, 'Sac 25 kg', 17000],
    ] },
    { id: 'legumes', name: 'Légumes', items: [
      ['Tomate fraîche', '1 kg', 1000, 'Caisse 25 kg', 20000],
      ['Oignon', '1 kg', 700, 'Sac 25 kg', 14500],
      ['Ail', '250 g', 500, 'Carton 10 kg', 15000],
      ['Gingembre', '250 g', 300, 'Sac 25 kg', 22000],
      ['Piment frais', 'Tas', 200, 'Sac 10 kg', 12000],
      ['Gombo frais', 'Tas', 300, 'Sac 10 kg', 9000],
      ['Aubergine locale (N’drowa)', 'Tas', 300, 'Sac 20 kg', 10000],
      ['Aubergine violette', '1 kg', 700, 'Caisse 20 kg', 11000],
      ['Gnangnan', 'Tas', 200, 'Sac 10 kg', 7000],
      ['Chou', 'Pièce', 500, 'Sac 20 pièces', 8000],
      ['Carotte', '1 kg', 800, 'Sac 25 kg', 16000],
      ['Concombre', '1 kg', 600, 'Caisse 20 kg', 9500],
      ['Poivron', '1 kg', 1200, 'Caisse 10 kg', 10000],
      ['Laitue', 'Pièce', 300, 'Cageot 30 pièces', 7000],
      ['Haricot vert', '1 kg', 1000, 'Caisse 10 kg', 8500],
      ['Épinard', 'Botte', 200, 'Lot 50 bottes', 8000],
      ['Feuilles de manioc pilées', 'Sachet', 300, 'Lot 30 sachets', 7500],
      ['Feuilles de patate', 'Botte', 200, 'Lot 50 bottes', 8000],
      ['Djoumgblé (gombo sec)', '250 g', 500, 'Sac 10 kg', 17000],
      ['Persil / céleri', 'Botte', 200, 'Lot 50 bottes', 8000],
      ['Citron vert', 'Tas de 5', 200, 'Sac 25 kg', 12000],
      ['Avocat', 'Pièce', 250, 'Caisse 50 pièces', 10000],
    ] },
    { id: 'fruits', name: 'Fruits', items: [
      ['Banane dessert', 'Main', 500, 'Régime', 2500],
      ['Ananas', 'Pièce', 500, 'Lot 20 pièces', 8000],
      ['Mangue', '1 kg', 500, 'Caisse 20 kg', 8000],
      ['Orange', 'Tas de 5', 500, 'Sac 100 pièces', 7000],
      ['Papaye', 'Pièce', 700, 'Lot 20 pièces', 11000],
      ['Pastèque', 'Pièce', 1500, 'Lot 10 pièces', 12000],
      ['Pomme importée', 'Pièce', 300, 'Carton 18 kg', 22000],
      ['Noix de coco', 'Pièce', 300, 'Sac 50 pièces', 11000],
    ] },
    { id: 'poisson', name: 'Poisson & fruits de mer', items: [
      ['Thon frais', '1 kg', 2500, 'Carton 20 kg', 44000],
      ['Carpe (tilapia)', '1 kg', 2500, 'Carton 10 kg', 22000],
      ['Machoiron', '1 kg', 3000, 'Carton 10 kg', 27000],
      ['Capitaine', '1 kg', 4000, 'Carton 10 kg', 36000],
      ['Chinchard congelé', '1 kg', 1300, 'Carton 20 kg', 23000],
      ['Maquereau congelé', '1 kg', 1500, 'Carton 20 kg', 27000],
      ['Sardinelle', '1 kg', 1200, 'Carton 20 kg', 21000],
      ['Poisson fumé (kong)', 'Pièce', 1500, 'Lot 20 pièces', 26000],
      ['Poisson salé-séché', '250 g', 1000, 'Carton 10 kg', 34000],
      ['Adjovan (poisson fermenté)', 'Pièce', 500, 'Lot 30 pièces', 13000],
      ['Crevettes', '1 kg', 5000, 'Carton 5 kg', 23000],
      ['Crabe', '1 kg', 2500, 'Panier 10 kg', 22000],
    ] },
    { id: 'viande', name: 'Viandes & œufs', items: [
      ['Poulet bicyclette (local)', 'Pièce', 4000, 'Lot 10 pièces', 36000],
      ['Poulet de chair', 'Pièce', 3000, 'Lot 10 pièces', 27000],
      ['Cuisses de poulet congelées', '1 kg', 1800, 'Carton 10 kg', 16500],
      ['Ailes de dinde congelées', '1 kg', 2000, 'Carton 10 kg', 18500],
      ['Viande de bœuf', '1 kg', 3500, 'Quartier 20 kg', 65000],
      ['Viande de mouton', '1 kg', 4500, 'Carcasse 15 kg', 62000],
      ['Viande de porc', '1 kg', 3000, 'Lot 10 kg', 27000],
      ['Abats de bœuf', '1 kg', 2000, 'Lot 10 kg', 18000],
      ['Saucisses', 'Paquet 500 g', 1500, 'Carton 10 paquets', 13500],
      ['Œufs', 'Plaquette de 30', 2700, 'Carton 12 plaquettes', 30000],
      ['Escargots', 'Tas', 2000, 'Sac 10 kg', 25000],
    ] },
    { id: 'huiles', name: 'Huiles & condiments', items: [
      ['Huile végétale raffinée', '1 L', 1300, 'Carton 12 × 1 L', 14800],
      ['Huile végétale raffinée', '5 L', 6300, 'Carton 4 × 5 L', 24400],
      ['Huile de palme rouge', '1 L', 1200, 'Bidon 20 L', 21000],
      ['Huile d’arachide', '1 L', 1800, 'Carton 12 × 1 L', 20500],
      ['Graine de palme', 'Boîte 800 g', 1000, 'Carton 24 boîtes', 21500],
      ['Pâte d’arachide', '500 g', 800, 'Seau 10 kg', 14000],
      ['Bouillon en cubes', 'Paquet 100 cubes', 1500, 'Carton 24 paquets', 33000],
      ['Bouillon en cubes', 'Paquet 100 cubes', 1500, 'Carton 24 paquets', 33000],
      ['Sel fin', '1 kg', 200, 'Sac 25 kg', 4000],
      ['Sucre en poudre', '1 kg', 800, 'Sac 50 kg', 36000],
      ['Sucre en morceaux', 'Boîte 1 kg', 1000, 'Carton 20 boîtes', 18500],
      ['Concentré de tomate', 'Boîte 70 g', 150, 'Carton 100 boîtes', 13000],
      ['Concentré de tomate', 'Boîte 400 g', 700, 'Carton 24 boîtes', 15500],
      ['Poivre noir', 'Sachet 50 g', 250, 'Carton 100 sachets', 21000],
      ['Piment sec moulu', 'Sachet 50 g', 200, 'Carton 100 sachets', 17000],
      ['Soumbara', 'Boule', 200, 'Lot 50 boules', 8500],
      ['Akpi', 'Sachet', 200, 'Lot 50 sachets', 8500],
      ['Mayonnaise', 'Pot 450 g', 1500, 'Carton 12 pots', 16500],
      ['Moutarde', 'Pot 370 g', 1000, 'Carton 12 pots', 11000],
      ['Vinaigre', '1 L', 600, 'Carton 12 × 1 L', 6500],
      ['Ketchup', 'Bouteille 500 g', 1200, 'Carton 12', 13000],
    ] },
    { id: 'dejeuner', name: 'Petit-déjeuner', items: [
      ['Lait en poudre', '400 g', 3000, 'Carton 12 × 400 g', 34000],
      ['Lait en poudre', 'Sachet 25 g', 100, 'Carton 400 sachets', 36000],
      ['Lait concentré sucré', 'Boîte 397 g', 700, 'Carton 48 boîtes', 31000],
      ['Café soluble', 'Pot 50 g', 1500, 'Carton 12 pots', 16500],
      ['Thé noir en sachets', 'Boîte 25 sachets', 800, 'Carton 24 boîtes', 17500],
      ['Boisson chocolatée maltée en poudre', '400 g', 2500, 'Carton 12 × 400 g', 28000],
      ['Chocolat en poudre', '400 g', 1500, 'Carton 12', 16500],
      ['Pain baguette', 'Pièce', 150, 'Lot 50 pièces', 6800],
      ['Pain de mie', 'Paquet', 1000, 'Lot 10 paquets', 9000],
      ['Margarine', 'Pot 250 g', 800, 'Carton 24 pots', 17500],
      ['Confiture', 'Pot 370 g', 1500, 'Carton 12', 16500],
      ['Biscuits', 'Paquet', 200, 'Carton 48 paquets', 8500],
      ['Pétales de maïs', '375 g', 2500, 'Carton 12', 27500],
    ] },
    { id: 'boissons', name: 'Boissons', items: [
      ['Eau minérale', '1,5 L', 400, 'Lot 6 × 1,5 L', 2100],
      ['Eau en sachet', 'Sachet 500 ml', 50, 'Sac 30 sachets', 1200],
      ['Jus de fruits', '1 L', 700, 'Carton 12', 7800],
      ['Bissap', 'Bouteille 1 L', 500, 'Lot 20 bouteilles', 8500],
      ['Gnamakoudji (gingembre)', 'Bouteille 1 L', 500, 'Lot 20 bouteilles', 8500],
      ['Soda au cola', '1,5 L', 1000, 'Lot 6', 5500],
      ['Soda à l’orange', '1,5 L', 1000, 'Lot 6', 5500],
      ['Bière blonde', '65 cl', 700, 'Casier 12', 7800],
      ['Bière blonde', '65 cl', 650, 'Casier 12', 7200],
    ] },
    { id: 'bebe', name: 'Bébé', items: [
      ['Couches bébé taille 3', 'Paquet 52', 7500, 'Carton 3 paquets', 21000],
      ['Couches bébé taille 4', 'Paquet 44', 7500, 'Carton 3 paquets', 21000],
      ['Couches bébé', 'Paquet 40', 4500, 'Carton 4 paquets', 16500],
      ['Couches bébé', 'Paquet 40', 5000, 'Carton 4 paquets', 18500],
      ['Lingettes bébé', 'Paquet 64', 1500, 'Carton 24', 30000],
      ['Lait infantile 1er âge', 'Boîte 400 g', 5500, 'Carton 12', 60000],
      ['Céréales infantiles', '400 g', 2500, 'Carton 12', 27500],
      ['Savon bébé', 'Pièce', 500, 'Carton 48', 21000],
      ['Talc bébé', '200 g', 1000, 'Carton 24', 21000],
    ] },
    { id: 'hygiene', name: 'Hygiène & beauté', items: [
      ['Savon de toilette', 'Pièce', 350, 'Carton 72', 22000],
      ['Savon de ménage', 'Morceau', 250, 'Carton 50', 11000],
      ['Dentifrice', 'Tube 100 ml', 800, 'Carton 72', 52000],
      ['Brosse à dents', 'Pièce', 300, 'Boîte 12', 3000],
      ['Papier hygiénique', 'Rouleau', 200, 'Colis 48 rouleaux', 8500],
      ['Serviettes hygiéniques', 'Paquet 8', 800, 'Carton 48', 34000],
      ['Déodorant', 'Pièce', 1500, 'Carton 12', 16000],
      ['Crème corporelle', 'Pot 200 ml', 2500, 'Carton 12', 27000],
      ['Beurre de karité', 'Pot 250 g', 1000, 'Carton 24', 21000],
      ['Shampoing', '400 ml', 1500, 'Carton 12', 16000],
      ['Lames de rasoir', 'Paquet 5', 500, 'Boîte 20', 9000],
      ['Coton-tiges', 'Boîte 100', 500, 'Carton 24', 10000],
    ] },
    { id: 'entretien', name: 'Entretien & maison', items: [
      ['Lessive en poudre', '1 kg', 1500, 'Carton 12 × 1 kg', 16500],
      ['Lessive en sachet', 'Sachet 30 g', 50, 'Carton 288 sachets', 12500],
      ['Eau de Javel', '1 L', 500, 'Carton 12', 5300],
      ['Liquide vaisselle', '750 ml', 1000, 'Carton 12', 11000],
      ['Éponge', 'Pièce', 200, 'Lot 50', 8000],
      ['Insecticide en aérosol', 'Bombe 300 ml', 1500, 'Carton 24', 32000],
      ['Spirale anti-moustique', 'Boîte 10', 300, 'Carton 60', 15000],
      ['Allumettes', 'Paquet 10 boîtes', 250, 'Carton 50 paquets', 11000],
      ['Bougies', 'Paquet 6', 600, 'Carton 25 paquets', 13000],
      ['Sacs poubelle', 'Rouleau 20', 700, 'Carton 30', 18000],
      ['Charbon de bois', 'Sac moyen', 2500, 'Grand sac 50 kg', 9000],
      ['Recharge gaz butane', 'Bouteille 6 kg', 2000, 'Lot 10 recharges', 19000],
      ['Pétrole lampant', '1 L', 700, 'Bidon 20 L', 13000],
      ['Piles', 'Paquet 4', 600, 'Boîte 24 paquets', 12500],
    ] },
    { id: 'conserves', name: 'Conserves & épicerie', items: [
      ['Sardines à l’huile', 'Boîte 125 g', 500, 'Carton 50', 22500],
      ['Thon en boîte', 'Boîte 160 g', 800, 'Carton 48', 35000],
      ['Bœuf en conserve', 'Boîte 340 g', 1800, 'Carton 24', 40000],
      ['Haricots en boîte', 'Boîte 400 g', 700, 'Carton 24', 15000],
      ['Petits pois', 'Boîte 400 g', 700, 'Carton 24', 15000],
      ['Maïs doux', 'Boîte 340 g', 800, 'Carton 24', 17000],
      ['Lait de coco', 'Boîte 400 ml', 1000, 'Carton 24', 21500],
    ] },
  ];

  const ALL = [];
  RAYONS.forEach((r) => r.items.forEach(([name, unit, price, pack, packPrice]) => { const k = String(ALL.length + 1).padStart(3, '0'); ALL.push({ ref: 'ART-' + k, refGros: 'GRO-' + k, rayon: r.id, rayonName: r.name, name, unit, price, pack, packPrice }); }));

  const fcfa = (n) => n.toLocaleString('fr-FR').replace(/ | /g, ' ') + ' F';
  /* Photos de la bibliothèque Figma « 03 · Bibliothèque visuelle » (assets/img/visuels).
     [nom exact, unité au détail ou null, visuel détail, visuel gros] — les autres articles gardent leur pastille. */
  const V = 'assets/img/visuels/';
  const PHOTOS = [
    ['Tomate fraîche', null, 'tomate-marche.png', 'SCR-04'],
    ['Riz parfumé', 'Sac 5 kg', 'PHO-05', 'SCR-03'],
    ['Riz local ivoirien', null, 'PHO-05', 'PHO-06'],
    ['Riz parfumé long grain', null, null, 'SCR-05'],
    ['Oignon', null, 'oignon-rouge.png', 'SCR-10'],
    ['Banane dessert', null, 'banane.png', null],
    ['Igname kponan', null, 'igname.png', null],
    ['Piment frais', null, 'piment.png', null],
    ['Poulet de chair', null, 'poulet.png', null],
    ['Huile d’arachide', null, 'huile-2x1l-56.png', null], // image 56 px : liste seulement
    ['Carpe (tilapia)', null, 'SCR-08', 'SCR-08'],
    ['Poisson fumé (kong)', null, 'SCR-09', 'SCR-09'],     // ART-065 = SCR-09 (Figma)
    ['Huile végétale raffinée', '1 L', 'SCR-11', 'SCR-07'],            // GRO-081 = SCR-07 (Figma)
    ['Sucre en poudre', null, null, 'SCR-06'],             // GRO-090 = SCR-06 (Figma)
  ];
  // big = grande vignette (bande d'articles 110 × 72) : on écarte les images de 56 px, trop petites
  const photo = (a, gros, big) => {
    const p = PHOTOS.find(([n, u]) => n === a.name && (!u || u === a.unit));
    const id = p && p[gros ? 3 : 2];
    if (!id || (big && /-(56|40)\.png$/.test(id))) return null;
    return V + (/\./.test(id) ? id : id + '.jpg');
  };
  const TONE = { riz: '#f3e9d2', vivrier: '#e6f2eb', legumes: '#e3f1df', fruits: '#fdecd2', poisson: '#e2eef5', viande: '#f8e1dc', huiles: '#fbf1cf', dejeuner: '#efe6dc', boissons: '#e4eef8', bebe: '#f6e6ef', hygiene: '#e8eaf6', entretien: '#e2f2f0', conserves: '#f4e4d4' };
  const initials = (t) => t.split(/\s+/).filter((w) => w.length > 2).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  const thumb = (a, gros, cls) => {
    const src = photo(a, gros);
    return `<span class="${cls}${src ? ' has-photo' : ''}" style="--tone:${TONE[a.rayon] || '#eef2ef'}" aria-hidden="true">${src ? `<img src="${src}" alt="" loading="lazy">` : esc(initials(a.name))}</span>`;
  };
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const norm = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

  /* mode: 'detail' (ménagère), 'gros' (boutique → grossistes), 'grossiste' (catalogue du grossiste, tableau web) */
  function render(mode) {
    const gros = mode !== 'detail';
    const chips = `<div class="chips cat-chips" data-single>
      <button class="chip on" data-cat="*">Tout (${ALL.length})</button>
      ${RAYONS.map((r) => `<button class="chip" data-cat="${r.id}">${esc(r.name)}</button>`).join('')}</div>`;
    const search = `<div class="field"><label for="cat-q-${mode}">Rechercher un article</label>
      <input id="cat-q-${mode}" class="input cat-search" type="search" placeholder="Riz, poisson, couches, huile…" autocomplete="off"></div>`;
    let list;
    if (mode === 'grossiste') {
      list = `<div class="table cat-list" style="--cols:5">
        <div class="tr th"><div>Article</div><div>Rayon</div><div>Conditionnement</div><div>Prix de gros</div><div>Prix détail conseillé</div></div>
        ${ALL.map((a) => `<div class="tr cat-item" data-cat="${a.rayon}" data-q="${esc(norm(a.name + ' ' + a.rayonName))}">
          <div class="sb">${esc(a.name)}</div><div>${esc(a.rayonName)}</div><div>${esc(a.pack)}</div><div class="sb t-deep">${fcfa(a.packPrice)}</div><div>${fcfa(a.price)} · ${esc(a.unit)}</div></div>`).join('')}
      </div>`;
    } else {
      list = `<div class="stack cat-list w100" style="gap:8px">${ALL.map((a) => `
        <div class="cat-item cat-row" data-ref="${gros ? a.refGros : a.ref}" data-cat="${a.rayon}" data-q="${esc(norm(a.name + ' ' + a.rayonName))}">
          ${thumb(a, gros, 'cat-thumb')}
          <div class="grow"><p class="card-title">${esc(a.name)}</p>
            <p class="card-text">${gros ? `${esc(a.pack)} · <b class="t-deep">${fcfa(a.packPrice)}</b>` : `${esc(a.unit)} · <b class="t-deep">${fcfa(a.price)}</b>`}</p></div>
          <button class="cat-add" aria-label="Ajouter ${esc(a.name)}" data-name="${esc(a.name)}" data-price="${gros ? a.packPrice : a.price}">+</button>
        </div>`).join('')}</div>`;
    }
    const note = `<p class="small">${ALL.length} articles · ${RAYONS.length} rayons · prix indicatifs à Abidjan${gros ? ', vente en gros réservée aux boutiques validées' : ''}.</p>`;
    const bar = mode === 'grossiste' ? '' : `<div class="cat-bar" hidden><span class="cat-bar-txt"></span><a class="btn auto sm" data-go="${gros ? 'supplycart' : 'cart'}">Voir le panier</a></div>`;
    return `<section class="cat ${mode === 'grossiste' ? 'panel' : 'stack w100'}" data-mode="${mode}">
      <h2 class="${mode === 'grossiste' ? 'panel-title' : 'h2'}">${mode === 'detail' ? 'Tous les produits du quartier' : mode === 'gros' ? 'Catalogue des grossistes' : 'Catalogue complet'}</h2>
      ${note}${search}${chips}<p class="small cat-empty" hidden>Aucun article trouvé.</p>${list}${bar}
    </section>`;
  }

  function applyFilter(sec) {
    const q = norm(sec.querySelector('.cat-search').value.trim());
    const cat = (sec.querySelector('.cat-chips .chip.on') || {}).dataset?.cat || '*';
    let n = 0;
    sec.querySelectorAll('.cat-item').forEach((el) => {
      const ok = (cat === '*' || el.dataset.cat === cat) && (!q || el.dataset.q.includes(q));
      el.hidden = !ok; if (ok) n++;
    });
    sec.querySelector('.cat-empty').hidden = n > 0;
  }

  const basket = { n: 0, total: 0 };
  document.addEventListener('input', (e) => { if (e.target.matches('.cat-search')) applyFilter(e.target.closest('.cat')); });
  document.addEventListener('click', (e) => {
    const chip = e.target.closest('.cat-chips .chip');
    if (chip) { setTimeout(() => applyFilter(chip.closest('.cat'))); return; }
    const add = e.target.closest('.cat-add');
    if (add) {
      const sec = add.closest('.cat');
      basket.n += 1; basket.total += +add.dataset.price;
      add.textContent = '✓'; add.classList.add('on'); setTimeout(() => { add.textContent = '+'; add.classList.remove('on'); }, 900);
      const bar = sec.querySelector('.cat-bar');
      bar.hidden = false;
      bar.querySelector('.cat-bar-txt').textContent = `${basket.n} article${basket.n > 1 ? 's' : ''} · ${fcfa(basket.total)}`;
      MP.toast(`${add.dataset.name} ajouté au panier`);
    }
  });

  const TARGETS = { 'menagere:catalog': 'detail', 'boutique:wholesalecatalog': 'gros', 'grossiste:catalog': 'grossiste' };
  const prevEnter = MP.flow.enter;
  MP.flow.enter = function (space, screen, root) {
    prevEnter(space, screen, root);
    const mode = TARGETS[space + ':' + screen];
    if (!mode) return;
    const host = root.querySelector('.parcours, .corps, .dbody');
    if (host) host.insertAdjacentHTML('beforeend', render(mode));
  };

  MP.catalogue = { RAYONS, ALL, render, photo, thumb, TONE, initials };
})();
