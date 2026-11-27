/* Exporte la liste complète des visuels à produire (Figma / génération d'images).
   Sources : js/catalogue.js (165 articles, détail + gros), js/vitrine.js (bannières, carrousel),
   emplacements photo des écrans (data/*.js) et produits cités dans les parcours.
   Sorties : ../visuels/visuels-menagere-pro.csv (séparateur « ; », UTF-8, pour Excel FR)
             ../visuels/visuels-menagere-pro.json (pour plugins Figma de remplissage de données)
   Usage : node tools/export-visuels.js */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.join(__dirname, '..');

/* ---------- Charger le catalogue tel qu'il est dans l'app ---------- */
const sandbox = { window: {}, document: { addEventListener() {} } };
sandbox.window.MP = { flow: { enter() {} } };
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(root, 'js/catalogue.js'), 'utf8'), sandbox);
const { RAYONS, ALL } = sandbox.window.MP.catalogue;

/* ---------- Articles présents dans le carrousel défilant (même règle que js/vitrine.js) ---------- */
const CAROUSEL_RAYONS = ['vivrier', 'legumes', 'riz', 'bebe', 'hygiene', 'boissons'];
const inCarousel = new Set();
CAROUSEL_RAYONS.forEach((r) => ALL.filter((a) => a.rayon === r).slice(0, 8).forEach((a) => inCarousel.add(a)));
ALL.filter((_, i) => i % 9 === 0).slice(0, 8).forEach((a) => inCarousel.add(a));

/* ---------- Traductions anglaises (pour les prompts) ---------- */
const EN = {
  'Riz parfumé brisé': 'broken fragrant rice', 'Riz parfumé long grain': 'long-grain fragrant rice', 'Riz local ivoirien': 'Ivorian local rice',
  'Riz parfumé': 'fragrant rice', 'Maïs grain': 'dried maize kernels', 'Farine de maïs': 'maize flour', 'Farine de blé': 'wheat flour', 'Mil': 'millet grains',
  'Fonio': 'fonio grains', 'Couscous de blé': 'wheat couscous', 'Spaghetti': 'spaghetti pasta', 'Macaroni': 'macaroni pasta', 'Flocons d’avoine': 'rolled oats',
  'Haricot niébé': 'black-eyed peas (cowpeas)', 'Lentilles': 'lentils', 'Arachide décortiquée': 'shelled peanuts',
  'Igname kponan': 'kponan yam tubers', 'Igname bètè-bètè': 'bete-bete yam tubers', 'Manioc frais': 'fresh cassava roots', 'Banane plantain': 'ripe plantain bananas',
  'Attiéké': 'attieke (fermented cassava couscous)', 'Attiéké garba (gros grain)': 'coarse-grain garba attieke', 'Placali': 'placali (fermented cassava dough ball)',
  'Gari': 'gari (roasted cassava granules)', 'Patate douce': 'sweet potatoes', 'Taro': 'taro roots', 'Pomme de terre': 'potatoes',
  'Tomate fraîche': 'fresh red tomatoes', 'Oignon': 'onions', 'Ail': 'garlic bulbs', 'Gingembre': 'fresh ginger root', 'Piment frais': 'fresh hot chili peppers',
  'Gombo frais': 'fresh okra', 'Aubergine locale (N’drowa)': 'small bitter garden eggs (N’drowa eggplant)', 'Aubergine violette': 'purple eggplants',
  'Gnangnan': 'gnangnan (small green bitter eggplants)', 'Chou': 'green cabbage', 'Carotte': 'carrots', 'Concombre': 'cucumbers', 'Poivron': 'bell peppers',
  'Laitue': 'lettuce', 'Haricot vert': 'green beans', 'Épinard': 'spinach', 'Feuilles de manioc pilées': 'pounded cassava leaves',
  'Feuilles de patate': 'sweet potato leaves', 'Djoumgblé (gombo sec)': 'dried okra powder (djoumgble)', 'Persil / céleri': 'parsley and celery',
  'Citron vert': 'limes', 'Avocat': 'avocados',
  'Banane dessert': 'yellow dessert bananas', 'Ananas': 'pineapple', 'Mangue': 'ripe mangoes', 'Orange': 'green-yellow West African oranges', 'Papaye': 'papaya',
  'Pastèque': 'watermelon', 'Pomme importée': 'red apples', 'Noix de coco': 'coconuts',
  'Thon frais': 'fresh tuna', 'Carpe (tilapia)': 'whole tilapia fish', 'Machoiron': 'machoiron catfish', 'Capitaine': 'Nile perch (capitaine) fish',
  'Chinchard congelé': 'frozen horse mackerel', 'Maquereau congelé': 'frozen mackerel', 'Sardinelle': 'fresh sardinella fish', 'Poisson fumé (kong)': 'smoked fish (kong)',
  'Poisson salé-séché': 'salted dried fish', 'Adjovan (poisson fermenté)': 'adjovan fermented fish', 'Crevettes': 'raw shrimp', 'Crabe': 'fresh crabs',
  'Poulet bicyclette (local)': 'free-range village chicken (raw, whole)', 'Poulet de chair': 'whole raw broiler chicken', 'Cuisses de poulet congelées': 'frozen chicken legs',
  'Ailes de dinde congelées': 'frozen turkey wings', 'Viande de bœuf': 'raw beef cuts', 'Viande de mouton': 'raw lamb cuts', 'Viande de porc': 'raw pork cuts',
  'Abats de bœuf': 'beef offal', 'Saucisses': 'sausages', 'Œufs': 'tray of 30 eggs', 'Escargots': 'giant African land snails',
  'Huile Dinor': 'refined vegetable oil bottle', 'Huile de palme rouge': 'red palm oil in a clear bottle', 'Huile d’arachide': 'peanut oil bottle',
  'Graine de palme': 'canned palm nut cream', 'Pâte d’arachide': 'peanut paste in a jar', 'Cube Maggi': 'bouillon cubes pack', 'Cube Jumbo': 'bouillon cubes pack',
  'Sel fin': 'fine table salt bag', 'Sucre en poudre': 'granulated white sugar', 'Sucre en morceaux': 'sugar cubes box', 'Concentré de tomate': 'tomato paste can',
  'Poivre noir': 'ground black pepper sachet', 'Piment sec moulu': 'ground dried chili sachet', 'Soumbara': 'soumbara (fermented locust bean) balls',
  'Akpi': 'akpi seeds', 'Mayonnaise': 'mayonnaise jar', 'Moutarde': 'mustard jar', 'Vinaigre': 'white vinegar bottle', 'Ketchup': 'ketchup squeeze bottle',
  'Lait en poudre Nido': 'powdered milk tin', 'Lait en poudre': 'small powdered milk sachets', 'Lait concentré sucré': 'sweetened condensed milk can',
  'Café Nescafé': 'instant coffee jar', 'Thé Lipton': 'black tea bags box', 'Milo': 'chocolate malt drink powder tin', 'Chocolat en poudre': 'cocoa powder tin',
  'Pain baguette': 'French baguette', 'Pain de mie': 'sliced sandwich bread', 'Margarine Blue Band': 'margarine tub', 'Confiture': 'fruit jam jar',
  'Biscuits': 'pack of biscuits', 'Céréales (corn flakes)': 'corn flakes box',
  'Eau minérale Awa': 'mineral water bottle 1.5 L', 'Eau en sachet': 'drinking water sachet 500 ml', 'Jus de fruits': 'fruit juice carton',
  'Bissap': 'bissap hibiscus juice bottle', 'Gnamakoudji (gingembre)': 'gnamakoudji ginger juice bottle', 'Coca-Cola': 'cola soda bottle 1.5 L',
  'Fanta': 'orange soda bottle 1.5 L', 'Bière Flag': 'lager beer bottle 65 cl', 'Bière Bock': 'lager beer bottle 65 cl',
  'Couches Pampers taille 3': 'baby diapers pack size 3', 'Couches Pampers taille 4': 'baby diapers pack size 4', 'Couches Softcare': 'baby diapers pack',
  'Couches Molfix': 'baby diapers pack', 'Lingettes bébé': 'baby wipes pack', 'Lait infantile 1er âge': 'infant formula tin', 'Cérélac': 'infant cereal tin',
  'Savon bébé': 'baby soap bar', 'Talc bébé': 'baby talc powder bottle',
  'Savon de toilette Lux': 'beauty soap bar', 'Savon de ménage': 'household laundry soap bar', 'Dentifrice Signal': 'toothpaste tube', 'Brosse à dents': 'toothbrush',
  'Papier hygiénique': 'toilet paper roll', 'Serviettes hygiéniques Always': 'sanitary pads pack', 'Déodorant': 'deodorant', 'Crème Nivea': 'body cream tin',
  'Beurre de karité': 'shea butter in a jar', 'Shampoing': 'shampoo bottle', 'Lames de rasoir': 'razor blades pack', 'Coton-tiges': 'cotton swabs box',
  'Lessive Omo': 'laundry detergent powder bag', 'Lessive en sachet': 'small laundry detergent sachet', 'Eau de Javel': 'bleach bottle',
  'Liquide vaisselle': 'dishwashing liquid bottle', 'Éponge': 'kitchen sponge', 'Insecticide Rambo': 'insecticide spray can', 'Spirale anti-moustique': 'mosquito coils box',
  'Allumettes': 'matchboxes', 'Bougies': 'white candles pack', 'Sacs poubelle': 'garbage bags roll', 'Charbon de bois': 'charcoal bag',
  'Recharge gaz butane': 'butane gas cylinder 6 kg', 'Pétrole lampant': 'kerosene in a clear bottle', 'Piles': 'AA batteries pack',
  'Sardines à l’huile': 'sardines in oil can', 'Thon en boîte': 'canned tuna', 'Corned-beef': 'corned beef can', 'Haricots en boîte': 'canned beans',
  'Petits pois': 'canned green peas', 'Maïs doux': 'canned sweet corn', 'Lait de coco': 'coconut milk can',
};
// Noms génériques (sans marque) pour les prompts
const FR_GENERIC = {
  'Huile Dinor': 'huile végétale raffinée', 'Cube Maggi': 'bouillon en cubes', 'Cube Jumbo': 'bouillon en cubes', 'Lait en poudre Nido': 'lait en poudre en boîte',
  'Café Nescafé': 'café soluble en pot', 'Thé Lipton': 'thé noir en sachets', 'Milo': 'boisson chocolatée maltée en poudre', 'Margarine Blue Band': 'margarine en barquette',
  'Eau minérale Awa': 'eau minérale en bouteille', 'Coca-Cola': 'soda au cola', 'Fanta': 'soda à l’orange', 'Bière Flag': 'bière blonde en bouteille', 'Bière Bock': 'bière blonde en bouteille',
  'Couches Pampers taille 3': 'couches bébé taille 3', 'Couches Pampers taille 4': 'couches bébé taille 4', 'Couches Softcare': 'couches bébé', 'Couches Molfix': 'couches bébé',
  'Cérélac': 'céréales infantiles en boîte', 'Savon de toilette Lux': 'savon de toilette', 'Dentifrice Signal': 'dentifrice en tube', 'Serviettes hygiéniques Always': 'serviettes hygiéniques',
  'Crème Nivea': 'crème corporelle en pot', 'Lessive Omo': 'lessive en poudre', 'Insecticide Rambo': 'insecticide en aérosol',
};
const frName = (a) => (FR_GENERIC[a.name] || a.name).toLowerCase();
const PACK_EN = [[/Grand sac/, 'large sack'], [/Sac/, 'sack'], [/Cartons?/, 'carton'], [/Caisse/, 'crate'], [/Cageot/, 'crate'], [/Casier/, 'crate'], [/Lot/, 'lot of'],
  [/Régime/, 'whole bunch on the stem'], [/Bidon/, 'jerrycan'], [/Seau/, 'bucket'], [/Pack/, 'pack'], [/plaquettes/, 'trays'], [/Panier/, 'basket'], [/Colis/, 'parcel'],
  [/Boîte/, 'box'], [/Quartier/, 'beef quarter'], [/Carcasse/, 'carcass'], [/sachets/, 'sachets'], [/boules/, 'balls'], [/bouteilles/, 'bottles'], [/paquets/, 'packs'],
  [/pots/, 'jars'], [/boîtes/, 'cans'], [/rouleaux/, 'rolls'], [/recharges/, 'refills'], [/bottes/, 'bunches'], [/pièces/, 'pieces'], [/sacs/, 'bags'], [/,/, '.']];
const packEn = (p) => PACK_EN.reduce((s, [re, en]) => s.replace(re, en), p);
const holder = (p) => /^(Grand sac|Sac)/.test(p) ? 'filled woven sacks neatly stacked' : /^Carton/.test(p) ? 'sealed cardboard cartons, one open to show the products'
  : /^(Caisse|Cageot|Casier)/.test(p) ? 'stacked crates, top crate full' : /^Régime/.test(p) ? 'a whole bunch on the stem' : /^Bidon/.test(p) ? 'a 20 L jerrycan'
  : /^Seau/.test(p) ? 'a sealed plastic bucket' : /^Pack/.test(p) ? 'a shrink-wrapped multipack' : /plaquettes/.test(p) ? 'stacked egg trays'
  : /^Panier/.test(p) ? 'a large woven basket' : /^(Quartier|Carcasse)/.test(p) ? 'a clean butcher’s cut on a stainless steel table, no blood'
  : /^(Lot|Colis)/.test(p) ? 'a bundled lot tied together' : 'a wholesale box';
const BRANDS = /Dinor|Maggi|Jumbo|Nido|Nescafé|Lipton|Milo|Blue Band|Cérélac|Awa\b|Coca|Fanta|Flag|Bock|Pampers|Softcare|Molfix|Lux|Signal|Always|Nivea|Omo|Rambo/;

/* ---------- Directions artistiques par famille ---------- */
const FRESH = ['vivrier', 'legumes', 'fruits'];
const PROTEIN = ['poisson', 'viande'];
const STYLE_FR = 'fond crème uni #F6F8F5, lumière naturelle douce venant de la gauche, ombre portée légère, couleurs fidèles, sans texte';
const STYLE_EN = 'plain cream background #F6F8F5, soft natural light from the left, gentle drop shadow, true-to-life colors, no text, high-end e-commerce product photo';

function direction(a, gros) {
  const brand = BRANDS.test(a.name);
  const fam = FRESH.includes(a.rayon) ? 'fresh' : PROTEIN.includes(a.rayon) ? 'protein' : a.rayon === 'riz' ? 'dry' : 'pack';
  let fr;
  if (gros) {
    fr = `Packshot du conditionnement de gros « ${a.pack} » : vue 3/4 plongeante à 30°, volume et poids lisibles (sac, carton ou caisse), produit visible ou étiquette neutre, ${STYLE_FR}. Rendu pro / entrepôt, net et sobre.`;
  } else if (fam === 'fresh') {
    fr = `Produit frais du marché d’Abidjan, portion « ${a.unit} » : vue 3/4 à 30°, disposé en petit tas naturel ou dans une bassine émaillée, texture et fraîcheur visibles (gouttelettes légères), ${STYLE_FR}. Appétissant, authentique, non retouché à l’excès.`;
  } else if (fam === 'protein') {
    fr = `Produit cru et frais, portion « ${a.unit} » : vue de dessus légèrement inclinée (60°), présenté sur feuille de bananier ou plateau émaillé blanc${a.rayon === 'poisson' ? ', avec un peu de glace pilée pour le frais' : ''}, ${STYLE_FR}. Hygiène irréprochable, aucun sang visible.`;
  } else if (fam === 'dry') {
    fr = `Produit sec « ${a.unit} » : petit sac kraft ou bol en calebasse rempli, quelques grains répandus devant, vue 3/4 à 30°, ${STYLE_FR}.`;
  } else {
    fr = `Packshot frontal légèrement de 3/4 de l’article « ${a.unit} », emballage net et centré, ${STYLE_FR}.`;
  }
  if (brand) fr += ' ⚠ Marque déposée : utiliser le packshot officiel fourni par la marque ou le distributeur ; le prompt génère un emballage neutre sans logo.';
  return fr;
}
function prompt(a, gros) {
  const en = EN[a.name] || a.name;
  const neutral = BRANDS.test(a.name) ? ', unbranded generic packaging, no logo' : '';
  const fam = FRESH.includes(a.rayon) ? 'fresh' : PROTEIN.includes(a.rayon) ? 'protein' : a.rayon === 'riz' ? 'dry' : 'pack';
  if (gros) {
    return {
      en: `Wholesale ${packEn(a.pack)} of ${en}, shown as ${holder(a.pack)}, 3/4 high-angle view${neutral}, ${STYLE_EN}, square 1:1`,
      fr: `Conditionnement de gros de ${frName(a)} (${a.pack.toLowerCase()}), vue 3/4 plongeante, volume bien lisible${neutral ? ', emballage neutre sans logo' : ''}, ${STYLE_FR}, format carré 1:1`,
    };
  }
  const how = { fresh: `small natural pile of ${en} from an Abidjan market, in a white enamel bowl, fresh texture with light droplets, 3/4 view`,
    protein: `${en}, fresh and clean, on a banana leaf on a white enamel tray${a.rayon === 'poisson' ? ' with crushed ice' : ''}, slightly top-down view`,
    dry: `${en} in a small kraft bag and a calabash bowl, a few grains scattered in front, 3/4 view`,
    pack: `${en}, single product packshot, front 3/4 view, centered` }[fam];
  const n = frName(a);
  const howFr = { fresh: `petit tas naturel de ${n} du marché d’Abidjan dans une bassine émaillée blanche, texture fraîche, vue 3/4`,
    protein: `${n}, frais et propre, sur feuille de bananier et plateau émaillé blanc${a.rayon === 'poisson' ? ', glace pilée' : ''}, vue légèrement plongeante`,
    dry: `${n} dans un petit sac kraft et un bol en calebasse, quelques grains devant, vue 3/4`,
    pack: `${n} (${a.unit}), packshot d’un seul article, vue de face 3/4, centré` }[fam];
  return { en: `${how}${neutral}, ${STYLE_EN}, square 1:1`, fr: `${howFr}${neutral ? ', emballage neutre sans logo' : ''}, ${STYLE_FR}, format carré 1:1` };
}

/* ---------- Construction des lignes ---------- */
const rows = [];
const add = (id, name, section, ratio, dir, p) => rows.push({ id, name, section, ratio, dir, prompt: `EN: ${p.en}\nFR: ${p.fr}` });
const pad = (n, w = 3) => String(n).padStart(w, '0');

// 1. Bannières (js/vitrine.js) — affichées en 335 × 176 px
const BAN_RATIO = '≈ 1,9:1, prévoir 2:1 (export 1344 × 704 px) ; texte en bas à gauche, garder le tiers inférieur sobre';
const BAN = [
  ['Le marché de Cocody, livré chez toi', 'Bannière ménagère 1 (« Livraison demain »)', 'Grand panier en osier débordant de légumes du marché (tomates, aubergines, piments, plantains) sur un étal d’Abidjan, foule floue en arrière-plan, lumière dorée du matin, vue 3/4 large, profondeur de champ courte.', 'Large woven basket overflowing with market vegetables (tomatoes, eggplants, chili, plantains) on an Abidjan market stall, blurred crowd behind, warm golden morning light, wide 3/4 view, shallow depth of field, calm lower third for text, 2:1', 'Grand panier en osier rempli de légumes du marché sur un étal d’Abidjan, foule floue, lumière dorée du matin, vue 3/4 large, bas d’image dégagé pour le texte, 2:1'],
  ['Tomates, piment, aubergines au juste prix', 'Bannière ménagère 2 (« Frais du jour »)', 'Gros plan de tomates rouges, piments et aubergines locales en tas sur un étal en bois, gouttes d’eau, lumière latérale chaude, fond de marché flou.', 'Close-up of red tomatoes, hot chilies and local garden eggs piled on a wooden market stall, water droplets, warm side light, blurred market background, calm lower third for text, 2:1', 'Gros plan de tomates, piments et aubergines locales sur un étal en bois, gouttelettes, lumière latérale chaude, fond de marché flou, 2:1'],
  ['Riz, huile, lait : l’essentiel de la semaine', 'Bannière ménagère 3 (« Épicerie »)', 'Composition épicerie : sac de riz ouvert, bouteille d’huile neutre, boîte de lait, sucre, sur plan de travail clair, vue 3/4, lumière douce, emballages sans marque.', 'Pantry staples composition: open rice sack, unbranded oil bottle, milk tin, sugar, on a light kitchen counter, 3/4 view, soft light, unbranded packaging, calm lower third for text, 2:1', 'Composition épicerie : sac de riz ouvert, huile, lait, sucre, emballages sans marque, plan de travail clair, lumière douce, 2:1'],
  ['Écris ou dis ta liste, on s’occupe du reste', 'Bannière ménagère 4 (« Liste magique »), aujourd’hui en aplat orange mangue', 'Optionnel : illustration à plat ou photo d’une main tenant un téléphone avec une liste de courses manuscrite à côté, sur fond orange mangue #F2A33A, style épuré.', 'Hand holding a smartphone next to a handwritten shopping list on paper, flat mango-orange background #F2A33A, clean minimal style, room for text on the left, 2:1', 'Main tenant un téléphone à côté d’une liste de courses manuscrite, fond orange mangue #F2A33A, style épuré, 2:1'],
  ['Prochain retrait aujourd’hui à 8 h', 'Bannière boutique 1 (« 3 paniers à préparer »), aujourd’hui en aplat vert profond', 'Optionnel : trois paniers de courses prêts et fermés sur le comptoir d’une boutique de quartier, lumière du matin, ambiance ordonnée, teinte vert profond #173826 en dégradé.', 'Three packed grocery baskets ready on the counter of a small neighborhood shop in Abidjan, morning light, tidy mood, deep green #173826 gradient overlay on the left for text, 2:1', 'Trois paniers prêts sur le comptoir d’une boutique de quartier à Abidjan, lumière du matin, dégradé vert profond #173826 à gauche, 2:1'],
  ['Riz local : 5 500 F le sac dès 5 sacs', 'Bannière boutique 2 (« Dépôt du Vivrier », réservée aux boutiques validées)', 'Pile de sacs de riz de 25 kg dans un dépôt, un sac ouvert au premier plan montrant les grains, lumière d’entrepôt chaude, sacs sans marque.', 'Stack of 25 kg rice sacks in a wholesale warehouse, one open sack in the foreground showing the grains, warm warehouse light, unbranded sacks, calm lower third for text, 2:1', 'Pile de sacs de riz de 25 kg dans un dépôt, un sac ouvert au premier plan, lumière chaude, sacs sans marque, 2:1'],
  ['Tomates en rupture : réapprovisionnez', 'Bannière boutique 3 (« Rupture », réservée aux boutiques validées)', 'Caisses de tomates fraîches empilées chez un grossiste, une caisse presque vide au premier plan (idée de rupture), lumière naturelle.', 'Crates of fresh tomatoes stacked at a wholesaler, one nearly empty crate in the foreground, natural light, calm lower third for text, 2:1', 'Caisses de tomates chez un grossiste, une caisse presque vide au premier plan, lumière naturelle, 2:1'],
  ['Solde 85 500 F · versement vendredi', 'Bannière boutique 4 (« Votre argent »), aujourd’hui en aplat orange mangue', 'Optionnel : illustration à plat d’un téléphone affichant un solde et des pièces en francs CFA, fond orange mangue #F2A33A, sans logo d’opérateur.', 'Flat illustration of a smartphone showing a balance with a few coins, mango-orange background #F2A33A, no operator logos, minimal, 2:1', 'Illustration à plat d’un téléphone affichant un solde et quelques pièces, fond orange mangue #F2A33A, sans logo, 2:1'],
];
BAN.forEach(([name, where, dir, en, fr], i) => add(`BAN-${pad(i + 1, 2)}`, name, `Bannière · ${where}`, BAN_RATIO, dir, { en, fr }));

// 2. Photos des écrans (emplacements existants)
const SCREEN = [
  ['Panier du marché (photo d’accueil, hub)', 'Liste normale · Accueil web (568 × 296 px)', '16:9 (export 1600 × 900 px)', 'Panier en osier rempli de légumes frais du marché d’Abidjan, posé sur un étal, lumière du matin, vue 3/4, chaleureux et lumineux.', 'Woven basket full of fresh Abidjan market vegetables on a stall, morning light, 3/4 view, warm and bright, 16:9', 'Panier en osier rempli de légumes frais du marché d’Abidjan, lumière du matin, vue 3/4, 16:9'],
  ['Panier de légumes du marché', 'Liste normale · Ménagère accueil, bienvenue, liste magique ; Préparateur (hauteurs 100 à 190 px)', '16:9 (export 1600 × 900 px), recadrable en 2,5:1', 'Panier de légumes vu de 3/4 sur fond crème, tomates, piments, aubergines, gombo, oignons, lumière douce.', 'Basket of West African market vegetables (tomatoes, chili, eggplant, okra, onions), 3/4 view, plain cream background #F6F8F5, soft light, 16:9', 'Panier de légumes du marché (tomates, piments, aubergines, gombo, oignons), vue 3/4, fond crème, lumière douce, 16:9'],
  ['Tomates fraîches (fiche produit)', 'Liste normale · Ménagère fiche produit, panier, remplacement ; Boutique', '16:9 (export 1600 × 900 px)', 'Tomates rouges entières en grappe sur fond crème, gouttelettes, vue 3/4 rapprochée.', 'Bunch of whole ripe red tomatoes, light water droplets, close 3/4 view, plain cream background #F6F8F5, soft natural light, 16:9', 'Grappe de tomates rouges mûres, gouttelettes, vue 3/4 rapprochée, fond crème, 16:9'],
  ['Tomates locales', 'Liste normale · Ménagère remplacement de variété', '16:9 (export 1600 × 900 px)', 'Petites tomates locales plus irrégulières, en tas dans une bassine émaillée, fond crème.', 'Small irregular local tomatoes piled in a white enamel bowl, plain cream background #F6F8F5, soft light, 16:9', 'Petites tomates locales en tas dans une bassine émaillée, fond crème, 16:9'],
  ['Sac de riz local de 5 kg', 'Liste normale · Ménagère fiche « Riz local »', '16:9 (export 1600 × 900 px)', 'Sac de riz de 5 kg sans marque, ouvert, grains visibles, petit bol en calebasse devant.', 'Unbranded 5 kg rice bag, open, grains visible, small calabash bowl in front, plain cream background, soft light, 16:9', 'Sac de riz de 5 kg sans marque, ouvert, petit bol en calebasse devant, fond crème, 16:9'],
  ['Sac de riz local ouvert (25 kg)', 'Grossiste · Boutique catalogue grossiste « Dépôt du Vivrier »', '16:9 (export 1600 × 900 px)', 'Grand sac de 25 kg ouvert, grains en gros plan, ambiance dépôt.', 'Large open 25 kg rice sack, close-up on grains, warehouse mood, unbranded, 16:9', 'Grand sac de riz de 25 kg ouvert, gros plan sur les grains, ambiance dépôt, sans marque, 16:9'],
  ['Dépôt et produits frais du marché', 'Grossiste · Inscription et compte grossiste (180 px)', '16:9 (export 1600 × 900 px)', 'Intérieur d’un dépôt de grossiste à Abidjan : sacs empilés, cartons, caisses de légumes, lumière naturelle.', 'Interior of a wholesale depot in Abidjan: stacked sacks, cartons and vegetable crates, natural light, tidy, 16:9', 'Intérieur d’un dépôt de grossiste à Abidjan, sacs, cartons et caisses de légumes, lumière naturelle, 16:9'],
  ['Vignette « Sac de riz »', 'Grossiste · Catalogue grossiste (vignette 56 px)', '1:1 (export 512 × 512 px)', 'Sac de riz seul, centré, lisible en très petit.', 'Single rice sack centered, simple silhouette readable at small size, plain cream background, 1:1', 'Sac de riz seul centré, lisible en petit, fond crème, 1:1'],
  ['Vignette « Tomates fraîches »', 'Grossiste · Catalogue grossiste (vignette 56 px)', '1:1 (export 512 × 512 px)', 'Trois tomates centrées, contraste fort, lisible en très petit.', 'Three tomatoes centered, strong contrast, readable at small size, plain cream background, 1:1', 'Trois tomates centrées, contraste fort, fond crème, 1:1'],
  ['Photo des tomates achetées (justificatif)', 'Liste normale · Préparateur, justificatif d’achat', '4:3 (export 1200 × 900 px)', 'Photo prise au téléphone, cadrage simple : tomates dans un sachet sur l’étal de la vendeuse, lumière naturelle (style « preuve »).', 'Smartphone-style photo of tomatoes in a bag on a market vendor’s stall, natural light, documentary style, 4:3', 'Photo type téléphone de tomates dans un sachet sur l’étal, lumière naturelle, style documentaire, 4:3'],
  ['Sacs de riz (justificatif)', 'Liste normale · Préparateur, justificatif d’achat', '4:3 (export 1200 × 900 px)', 'Photo type téléphone de sacs de riz chez la vendeuse.', 'Smartphone-style photo of rice sacks at a market vendor, documentary style, 4:3', 'Photo type téléphone de sacs de riz chez la vendeuse, 4:3'],
  ['Ticket d’achat : oignons', 'Liste normale · Préparateur (fichier ticket_oignons_2611.jpg)', '3:4 portrait (export 900 × 1200 px)', 'Ticket de caisse manuscrit posé à côté d’un sac d’oignons, vue du dessus.', 'Handwritten receipt next to a bag of onions, top-down view, documentary style, 3:4 portrait', 'Ticket manuscrit à côté d’un sac d’oignons, vue du dessus, 3:4'],
  ['Ticket d’achat : poisson', 'Liste normale · Préparateur (fichier ticket_poisson_2611.jpg)', '3:4 portrait (export 900 × 1200 px)', 'Ticket manuscrit à côté de poisson fumé emballé, vue du dessus.', 'Handwritten receipt next to wrapped smoked fish, top-down view, documentary style, 3:4 portrait', 'Ticket manuscrit à côté de poisson fumé emballé, vue du dessus, 3:4'],
  ['Liste de courses papier (liste magique)', 'Liste normale · Ménagère, liste magique par photo', '3:4 portrait (export 900 × 1200 px)', 'Liste manuscrite en français (tomates, riz, huile, oignons) bien lisible, posée à plat, lumière uniforme.', 'Handwritten French shopping list on paper lying flat, clearly legible, even light, top-down, 3:4 portrait', 'Liste de courses manuscrite posée à plat, bien lisible, lumière uniforme, vue du dessus, 3:4'],
  ['Panier scellé (remise au livreur)', 'Liste normale · Livreur et Préparateur, remise du panier', '4:3 (export 1200 × 900 px)', 'Sac de courses fermé avec étiquette de commande et scellé, posé sur un comptoir.', 'Closed grocery bag with an order label and seal on a counter, clean, 4:3', 'Sac de courses fermé avec étiquette de commande et scellé, sur un comptoir, 4:3'],
];
SCREEN.forEach(([name, where, ratio, dir, en, fr], i) => add(`PHO-${pad(i + 1, 2)}`, name, where, ratio, dir, { en, fr }));

// 3. Produits cités dans les parcours (hors catalogue)
const SCR = [
  ['Tomates fraîches · 1 kg', 'Liste normale · Ménagère produits populaires', 'fresh red tomatoes, about 6 medium tomatoes (1 kg)', 'tomates fraîches, environ 6 tomates moyennes (1 kg)'],
  ['Riz local · 5 kg', 'Liste normale · Ménagère produits populaires', 'unbranded 5 kg bag of Ivorian local rice', 'sac de 5 kg de riz local ivoirien sans marque'],
  ['Riz · 3 sacs de 25 kg', 'Grossiste · Boutique panier pro', 'three unbranded 25 kg rice sacks stacked', 'trois sacs de riz de 25 kg empilés, sans marque'],
  ['Tomates · 10 kg', 'Grossiste · Boutique panier pro', 'a 10 kg crate of tomatoes', 'caisse de 10 kg de tomates'],
  ['Riz parfumé (48 sacs, meilleure vente)', 'Grossiste · Tableau de bord grossiste', 'stack of fragrant rice sacks in a depot', 'pile de sacs de riz parfumé dans un dépôt'],
  ['Sucre blanc · sac 50 kg', 'Grossiste · Rupture de stock grossiste', 'a 50 kg white sugar sack', 'sac de sucre blanc de 50 kg'],
  ['Huile Dinor · carton 12 L', 'Grossiste · Catalogue grossiste', 'carton of twelve 1 L vegetable oil bottles, unbranded', 'carton de douze bouteilles d’huile de 1 L, sans marque'],
  ['Poisson frais · 6 kg', 'Liste normale · Préparateur, achats regroupés', 'fresh whole fish in a market basin, about 6 kg', 'poissons frais entiers dans une bassine, environ 6 kg'],
  ['Poisson fumé · 0,5 kg', 'Liste normale · Préparateur, remplacement', 'smoked fish (kong), 0.5 kg', 'poisson fumé (kong), 0,5 kg'],
  ['Oignons · 3 kg', 'Liste normale · Préparateur, achats regroupés', 'a 3 kg net bag of onions', 'filet de 3 kg d’oignons'],
  ['Huile · 0,5 L', 'Liste normale · Préparateur, panier A01', 'small 0.5 L bottle of vegetable oil, unbranded', 'petite bouteille d’huile de 0,5 L sans marque'],
];
SCR.forEach(([name, where, en, fr], i) => add(`SCR-${pad(i + 1, 2)}`, name, where, '1:1 carré (export 1024 × 1024 px)',
  `Visuel produit pour carte : ${fr}, vue 3/4 à 30°, ${STYLE_FR}.${/Dinor/.test(name) ? ' ⚠ Marque déposée : utiliser le packshot officiel.' : ''}`,
  { en: `${en}, 3/4 view, ${STYLE_EN}, square 1:1`, fr: `${fr}, vue 3/4, ${STYLE_FR}, format carré 1:1` }));

// 4. Catalogue — vente au détail (ménagère) + carrousel défilant
ALL.forEach((a, i) => {
  const where = ['Liste normale · Catalogue ménagère « ' + a.rayonName + ' »'];
  if (inCarousel.has(a)) where.unshift('Carrousel défilant');
  add(`ART-${pad(i + 1)}`, `${a.name} · ${a.unit}`, where.join(' + '),
    '1:1 carré (export 1024 × 1024 px) ; zone utile centrée à 80 % pour les recadrages 4:3 du carrousel', direction(a, false), prompt(a, false));
});
// 5. Catalogue — conditionnements de gros (boutique validée, grossiste, tiroir ☰)
const DRAWER = new Set();
['riz', 'huiles', 'boissons', 'hygiene'].forEach((r) => ALL.filter((a) => a.rayon === r).slice(0, 3).forEach((a) => DRAWER.add(a)));
ALL.forEach((a, i) => {
  const where = ['Grossiste · Catalogue de gros (boutique validée et espace grossiste)'];
  if (DRAWER.has(a)) where.push('tiroir ☰ « Rayons & tarifs de gros »');
  add(`GRO-${pad(i + 1)}`, `${a.name} · ${a.pack}`, where.join(' + '), '1:1 carré (export 1024 × 1024 px)', direction(a, true), prompt(a, true));
});
// 6. Grossistes (avatars du tiroir et de la liste)
[['Dépôt du Vivrier', 'Riz et céréales'], ['Coopérative du Frais', 'Légumes']].forEach(([n, spec], i) =>
  add(`GRS-${pad(i + 1, 2)}`, n, 'Grossiste · Tiroir ☰ et liste « Vos grossistes » (avatar 40 px)', '1:1 carré (export 512 × 512 px), coins arrondis 12 px',
    `Avatar / photo de façade du grossiste fictif (${spec}) : devanture simple ou pictogramme, couleurs vert #2E8558 et crème, lisible à 40 px.`,
    { en: `Simple storefront icon for a fictional ${spec === 'Légumes' ? 'fresh vegetables cooperative' : 'rice and grains depot'}, flat illustration, green #2E8558 and cream palette, readable at small size, square 1:1`,
      fr: `Pictogramme de façade d’un ${spec === 'Légumes' ? 'coopérative de légumes frais' : 'dépôt de riz et céréales'} fictif, illustration à plat, vert #2E8558 et crème, lisible en petit, carré 1:1` }));

/* ---------- Écriture ---------- */
const out = path.join(root, '..', 'visuels');
fs.mkdirSync(out, { recursive: true });
const HEAD = ['ID / Référence', 'Nom exact (interface)', 'Catégorie / Section', 'Format / Ratio Figma', 'Direction artistique', 'Prompt image (EN + FR)'];
const cell = (v) => `"${String(v).replace(/"/g, '""')}"`;
const csv = '﻿' + [HEAD.map(cell).join(';'), ...rows.map((r) => [r.id, r.name, r.section, r.ratio, r.dir, r.prompt].map(cell).join(';'))].join('\r\n');
fs.writeFileSync(path.join(out, 'visuels-menagere-pro.csv'), csv);
fs.writeFileSync(path.join(out, 'visuels-menagere-pro.json'), JSON.stringify(rows.map((r) => ({
  id: r.id, nom: r.name, section: r.section, ratio: r.ratio, direction: r.dir,
  prompt_en: r.prompt.split('\n')[0].slice(4), prompt_fr: r.prompt.split('\n')[1].slice(4),
})), null, 2));
const missing = ALL.filter((a) => !EN[a.name]).map((a) => a.name);
const count = (p) => rows.filter((r) => r.id.startsWith(p)).length;
console.log(`${rows.length} visuels : BAN ${count('BAN')} · PHO ${count('PHO')} · SCR ${count('SCR')} · ART ${count('ART')} (dont carrousel ${inCarousel.size}) · GRO ${count('GRO')} · GRS ${count('GRS')}`);
console.log('Traductions manquantes :', missing.length ? missing.join(', ') : 'aucune');
