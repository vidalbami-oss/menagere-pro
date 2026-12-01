/* Ménagère Pro — registry of spaces and screens.
   Screen data files call MP.add(spaceId, { screenId: def, ... }). */
(function () {
  const MP = (window.MP = { spaces: {}, screens: {} });

  MP.space = function (id, cfg) {
    MP.spaces[id] = Object.assign({ id }, cfg);
    MP.screens[id] = MP.screens[id] || {};
  };

  MP.add = function (spaceId, defs) {
    MP.screens[spaceId] = MP.screens[spaceId] || {};
    Object.assign(MP.screens[spaceId], defs);
  };

  const I = (space, name) => `assets/icons/${space}/${name}.svg`;
  MP.icon = I;

  /* ---------- 01 · Ménagère (client) — layout "app" ---------- */
  MP.space('menagere', {
    name: 'Ménagère', eyebrow: '01 · COMMANDER', layout: 'app',
    start: 'home', signup: 'welcome',
    nav: [
      { id: 'home', label: 'Accueil', icon: I('menagere', 'home'), go: 'home', w: 68 },
      { id: 'favorites', label: 'Favoris', icon: I('menagere', 'heart'), go: 'favorites', w: 66 },
      { id: 'voice', label: 'Liste Magique', icon: I('menagere', 'mic'), go: 'magic', special: true, w: 84 },
      { id: 'orders', label: 'Commandes', icon: I('menagere', 'bag'), go: 'orders', w: 96 },
      { id: 'account', label: 'Compte', icon: I('menagere', 'user'), go: 'account', w: 74 },
    ],
  });

  /* ---------- 02 · Boutique — layout "app" ---------- */
  MP.space('boutique', {
    name: 'Boutique', eyebrow: '02 · PRÉPARER & APPROVISIONNER', layout: 'app',
    start: 'dashboard', signup: 'phone',
    nav: [
      { id: 'dashboard', label: 'Tableau', icon: I('boutique', 'layout-dashboard'), go: 'dashboard' },
      { id: 'baskets', label: 'Paniers', icon: I('boutique', 'shopping-basket'), go: 'baskets' },
      { id: 'wholesalers', label: 'Approvi­sionner', icon: I('boutique', 'truck'), go: 'wholesalers' },
      { id: 'products', label: 'Produits', icon: I('boutique', 'package'), go: 'products' },
      { id: 'account', label: 'Compte', icon: I('boutique', 'user'), go: 'account' },
    ],
  });

  /* ---------- 03 · Grossiste — layout "desk" (responsive = mobile) ---------- */
  MP.space('grossiste', {
    name: 'Grossiste', eyebrow: '03 · FOURNIR', layout: 'desk',
    start: 'dashboard', signup: 'register',
    sideLabel: 'ESPACE GROSSISTE', header: 'Sodimac Distribution · Abidjan',
    foot: ['Ménagère Pro · Grossistes', 'Uniquement vos clients'],
    nav: [
      { id: 'dashboard', label: 'Tableau de bord', icon: I('grossiste', 'dashboard'), go: 'dashboard' },
      { id: 'orders', label: 'Commandes', icon: I('grossiste', 'orders'), go: 'orders' },
      { id: 'catalog', label: 'Catalogue', icon: I('grossiste', 'catalog'), go: 'catalog' },
      { id: 'shops', label: 'Boutiques clientes', icon: I('grossiste', 'shops'), go: 'shops' },
      { id: 'statements', label: 'Relevés', icon: I('grossiste', 'statements'), go: 'statements' },
      { id: 'team', label: 'Équipe', icon: I('grossiste', 'team'), go: 'team' },
      { id: 'account', label: 'Compte et aide', icon: I('grossiste', 'account'), go: 'account' },
    ],
    /* Menu à trois barres : remplace la barre latérale (js/app.js, layoutDeskMenu).
       nav = valeur sc.nav des écrans rattachés ; match = écrans précis rattachés à la rubrique. */
    menu: [
      { id: 'dashboard', label: 'Tableau de bord', icon: I('grossiste', 'dashboard'), go: 'dashboard', nav: 'dashboard' },
      { id: 'orders', label: 'Commande', icon: I('grossiste', 'orders'), go: 'orders', nav: 'orders', match: ['adjust', 'confirmed', 'confirmed-adjust', 'load', 'load-print', 'tracking', 'delivered', 'state-orders'] },
      { id: 'catalog', label: 'Catalogue', icon: I('grossiste', 'catalog'), go: 'catalog', nav: 'catalog', match: ['import', 'preview', 'errors', 'success', 'price', 'template', 'unavailable', 'state-catalog'] },
      { id: 'shops', label: 'Boutique', icon: I('grossiste', 'shops'), go: 'shops', nav: 'shops', match: ['state-shops'] },
      { id: 'client', label: 'Client', icon: I('grossiste', 'client'), go: 'shop', match: ['shop'] },
      { id: 'statements', label: 'Relevé', icon: I('grossiste', 'statements'), go: 'statements', nav: 'statements', match: ['export', 'export-excel', 'export-pdf', 'state-statements'] },
      { id: 'team', label: 'Équipe', icon: I('grossiste', 'team'), go: 'team', nav: 'team', match: ['add', 'member', 'state-team'] },
      { id: 'account', label: 'Compte', icon: I('grossiste', 'account'), go: 'account', nav: 'account', match: ['schedule'] },
      { id: 'help', label: 'Aide', icon: I('grossiste', 'help'), go: 'help', match: ['help'] },
    ],
  });

  /* ---------- 04 · Préparateur au marché — layout "field" ---------- */
  MP.space('preparateur', {
    name: 'Préparateur au marché', eyebrow: '04 · ACHETER AU MARCHÉ', layout: 'field',
    start: '03-slot', signup: '01-login', backIcon: I('preparateur', 'back'),
    nav: [
      { id: 'slot', label: 'Créneau', icon: I('preparateur', 'clock'), go: '03-slot' },
      { id: 'shops', label: 'Achats', icon: I('preparateur', 'bag'), go: '04-shops' },
      { id: 'baskets', label: 'Paniers', icon: I('preparateur', 'basket'), go: '12-baskets' },
      { id: 'account', label: 'Compte', icon: I('preparateur', 'user'), go: '20-account' },
    ],
  });

  /* ---------- 05 · Livreur — layout "field" ---------- */
  MP.space('livreur', {
    name: 'Livreur', eyebrow: '05 · LIVRER', layout: 'field',
    start: '11-home', signup: '01-phone', backIcon: I('livreur', 'back'),
    nav: [
      { id: 'home', label: 'Accueil', icon: I('livreur', 'house'), go: '11-home' },
      { id: 'tour', label: 'Tournée', icon: I('livreur', 'route'), go: '14-tour' },
      { id: 'earnings', label: 'Gains', icon: I('livreur', 'wallet'), go: '27-earnings' },
      { id: 'account', label: 'Compte', icon: I('livreur', 'user'), go: '30-account' },
    ],
  });

  /* ---------- 06 · Opérations — layout "desk" ---------- */
  MP.space('operations', {
    name: 'Opérations', eyebrow: '06 · PILOTER', layout: 'desk',
    start: 'dashboard', signup: 'alerts',
    sideLabel: 'CENTRE OPÉRATIONS', header: 'Ménagère Pro · Abidjan',
    foot: ['Ménagère Pro · Opérations', 'Contrôle et assistance'],
    nav: [
      { id: 'dashboard', label: 'Vue des opérations', icon: I('operations', 'dashboard'), go: 'dashboard' },
      { id: 'routes', label: 'Tournées', icon: I('operations', 'routes'), go: 'routes' },
      { id: 'alerts', label: 'Alertes', icon: I('operations', 'alerts'), go: 'alerts' },
      { id: 'orders', label: 'Commandes', icon: I('operations', 'orders'), go: 'orders' },
      { id: 'districts', label: 'Quartiers', icon: I('operations', 'districts'), go: 'districts' },
      { id: 'validation', label: 'Validation comptes', icon: I('operations', 'validation'), go: 'validation' },
      { id: 'settings', label: 'Paramètres', icon: I('operations', 'settings'), go: 'settings' },
    ],
  });
})();
