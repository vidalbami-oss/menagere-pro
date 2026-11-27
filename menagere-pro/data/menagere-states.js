/* 01 · Ménagère — états des listes (vide, chargement, hors connexion, erreur) */
MP.add('menagere', {
  /* Boutiques */
  'states-shops': {
    node: '5:23385', title: 'Boutiques • États', nav: 'home',
    html: `
      <a class="back" data-go="shops" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Boutiques • États</h1>
      <a class="card" data-go="shops-empty" style="padding:16px"><p class="p">Vide</p></a>
      <a class="card" data-go="shops-loading" style="padding:16px"><p class="p">Chargement</p></a>
      <a class="card" data-go="shops-offline" style="padding:16px"><p class="p">Hors connexion</p></a>
      <a class="card" data-go="shops-error" style="padding:16px"><p class="p">Erreur</p></a>`,
    actions: `<a class="btn" data-go="shops">Retour à la liste</a>`,
  },

  'shops-empty': {
    node: '5:23461', title: 'Boutiques • Vide', nav: 'home',
    html: `
      <a class="back" data-go="shops" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Boutiques • Vide</h1>
      <div class="card" style="max-width:316px;min-height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Rien pour le moment</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)">
          <div style="width:48px;height:48px;flex:none;border-radius:12px;background:#fff;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;line-height:36px">0</div>
          <div class="stack" style="gap:6px;width:168px"><p class="small" style="line-height:22px">Liste vide</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--vert)"></i></div>
        </div>
        <p class="small" style="line-height:22px">Ta liste est vide. Les nouveaux éléments apparaîtront ici.</p>
        <p class="small" style="line-height:22px">Liste vide</p>
      </div>
      <a class="card" data-go="states-shops" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="shops">Retour à la liste</a>`,
  },

  'shops-loading': {
    node: '5:23541', title: 'Boutiques • Chargement', nav: 'home',
    html: `
      <a class="back" data-go="shops" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Boutiques • Chargement</h1>
      <div class="card" style="max-width:316px;min-height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Chargement en cours</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)" role="progressbar" aria-label="Chargement">
          <div class="stack" style="gap:8px;width:100%">
            <i class="skeleton" style="display:block;width:210px;height:8px;border-radius:4px"></i>
            <i class="skeleton" style="display:block;width:160px;height:8px;border-radius:4px"></i>
            <i class="skeleton" style="display:block;width:190px;height:8px;border-radius:4px"></i>
          </div>
        </div>
        <p class="small" style="line-height:22px">Nous préparons ta liste. Encore un instant.</p>
        <p class="small" style="line-height:22px">Chargement</p>
      </div>
      <a class="card" data-go="states-shops" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="shops">Retour à la liste</a>`,
  },

  'shops-offline': {
    node: '5:23620', title: 'Boutiques • Hors connexion', nav: 'home',
    html: `
      <a class="back" data-go="shops" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Boutiques • Hors connexion</h1>
      <div class="card" style="max-width:316px;min-height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Hors connexion</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)">
          <div style="width:48px;height:48px;flex:none;border-radius:12px;background:var(--mangue);display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;line-height:36px">2</div>
          <div class="stack" style="gap:6px;width:168px"><p class="small" style="line-height:22px">Actions en attente</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--vert)"></i></div>
        </div>
        <p class="small" style="line-height:22px">Pas de connexion, tes actions partiront dès le retour du réseau</p>
        <p class="small" style="line-height:22px">Hors connexion</p>
      </div>
      <a class="card" data-go="states-shops" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="shops">Retour à la liste</a>`,
  },

  'shops-error': {
    node: '5:23700', title: 'Boutiques • Erreur', nav: 'home',
    html: `
      <a class="back" data-go="shops" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Boutiques • Erreur</h1>
      <div class="card" style="max-width:316px;min-height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Un souci est survenu</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)">
          <div style="width:48px;height:48px;flex:none;border-radius:12px;background:var(--rouge);color:#fff;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;line-height:36px">!</div>
          <div class="stack" style="gap:6px;width:168px"><p class="small" style="line-height:22px">Liste indisponible</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--rouge)"></i></div>
        </div>
        <p class="small" style="line-height:22px">Impossible de charger la liste. Réessaie dans un instant.</p>
        <a class="btn" data-go="shops">Réessayer</a>
        <p class="small" style="line-height:22px">Erreur de chargement</p>
      </div>
      <a class="card" data-go="states-shops" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="shops">Réessayer</a>`,
  },

  /* Catalogue */
  'states-catalog': {
    node: '5:23782', title: 'Catalogue • États', nav: 'home',
    html: `
      <a class="back" data-go="catalog" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Catalogue • États</h1>
      <a class="card" data-go="catalog-empty" style="padding:16px"><p class="p">Vide</p></a>
      <a class="card" data-go="catalog-loading" style="padding:16px"><p class="p">Chargement</p></a>
      <a class="card" data-go="catalog-offline" style="padding:16px"><p class="p">Hors connexion</p></a>
      <a class="card" data-go="catalog-error" style="padding:16px"><p class="p">Erreur</p></a>`,
    actions: `<a class="btn" data-go="catalog">Retour à la liste</a>`,
  },

  'catalog-empty': {
    node: '5:23858', title: 'Catalogue • Vide', nav: 'home',
    html: `
      <a class="back" data-go="catalog" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Catalogue • Vide</h1>
      <div class="card" style="max-width:316px;min-height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Rien pour le moment</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)">
          <div style="width:48px;height:48px;flex:none;border-radius:12px;background:#fff;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;line-height:36px">0</div>
          <div class="stack" style="gap:6px;width:168px"><p class="small" style="line-height:22px">Liste vide</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--vert)"></i></div>
        </div>
        <p class="small" style="line-height:22px">Ta liste est vide. Les nouveaux éléments apparaîtront ici.</p>
        <p class="small" style="line-height:22px">Liste vide</p>
      </div>
      <a class="card" data-go="states-catalog" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="catalog">Retour à la liste</a>`,
  },

  'catalog-loading': {
    node: '5:23938', title: 'Catalogue • Chargement', nav: 'home',
    html: `
      <a class="back" data-go="catalog" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Catalogue • Chargement</h1>
      <div class="card" style="max-width:316px;min-height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Chargement en cours</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)" role="progressbar" aria-label="Chargement">
          <div class="stack" style="gap:8px;width:100%">
            <i class="skeleton" style="display:block;width:210px;height:8px;border-radius:4px"></i>
            <i class="skeleton" style="display:block;width:160px;height:8px;border-radius:4px"></i>
            <i class="skeleton" style="display:block;width:190px;height:8px;border-radius:4px"></i>
          </div>
        </div>
        <p class="small" style="line-height:22px">Nous préparons ta liste. Encore un instant.</p>
        <p class="small" style="line-height:22px">Chargement</p>
      </div>
      <a class="card" data-go="states-catalog" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="catalog">Retour à la liste</a>`,
  },

  'catalog-offline': {
    node: '5:24017', title: 'Catalogue • Hors connexion', nav: 'home',
    html: `
      <a class="back" data-go="catalog" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Catalogue • Hors connexion</h1>
      <div class="card" style="max-width:316px;min-height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Hors connexion</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)">
          <div style="width:48px;height:48px;flex:none;border-radius:12px;background:var(--mangue);display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;line-height:36px">2</div>
          <div class="stack" style="gap:6px;width:168px"><p class="small" style="line-height:22px">Actions en attente</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--vert)"></i></div>
        </div>
        <p class="small" style="line-height:22px">Pas de connexion, tes actions partiront dès le retour du réseau</p>
        <p class="small" style="line-height:22px">Hors connexion</p>
      </div>
      <a class="card" data-go="states-catalog" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="catalog">Retour à la liste</a>`,
  },

  'catalog-error': {
    node: '5:24097', title: 'Catalogue • Erreur', nav: 'home',
    html: `
      <a class="back" data-go="catalog" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Catalogue • Erreur</h1>
      <div class="card" style="max-width:316px;min-height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Un souci est survenu</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)">
          <div style="width:48px;height:48px;flex:none;border-radius:12px;background:var(--rouge);color:#fff;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;line-height:36px">!</div>
          <div class="stack" style="gap:6px;width:168px"><p class="small" style="line-height:22px">Liste indisponible</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--rouge)"></i></div>
        </div>
        <p class="small" style="line-height:22px">Impossible de charger la liste. Réessaie dans un instant.</p>
        <a class="btn" data-go="catalog">Réessayer</a>
        <p class="small" style="line-height:22px">Erreur de chargement</p>
      </div>
      <a class="card" data-go="states-catalog" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="catalog">Réessayer</a>`,
  },

  /* Panier */
  'states-cart': {
    node: '5:24179', title: 'Panier • États', nav: 'home',
    html: `
      <a class="back" data-go="cart" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Panier • États</h1>
      <a class="card" data-go="cart-empty" style="padding:16px"><p class="p">Vide</p></a>
      <a class="card" data-go="cart-loading" style="padding:16px"><p class="p">Chargement</p></a>
      <a class="card" data-go="cart-offline" style="padding:16px"><p class="p">Hors connexion</p></a>
      <a class="card" data-go="cart-error" style="padding:16px"><p class="p">Erreur</p></a>`,
    actions: `<a class="btn" data-go="cart">Retour à la liste</a>`,
  },

  'cart-empty': {
    node: '5:24255', title: 'Panier • Vide', nav: 'home',
    html: `
      <a class="back" data-go="cart" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Panier • Vide</h1>
      <div class="card" style="max-width:316px;min-height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Rien pour le moment</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)">
          <div style="width:48px;height:48px;flex:none;border-radius:12px;background:#fff;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;line-height:36px">0</div>
          <div class="stack" style="gap:6px;width:168px"><p class="small" style="line-height:22px">Liste vide</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--vert)"></i></div>
        </div>
        <p class="small" style="line-height:22px">Ta liste est vide. Les nouveaux éléments apparaîtront ici.</p>
        <p class="small" style="line-height:22px">Liste vide</p>
      </div>
      <a class="card" data-go="states-cart" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="cart">Retour à la liste</a>`,
  },

  'cart-loading': {
    node: '5:24335', title: 'Panier • Chargement', nav: 'home',
    html: `
      <a class="back" data-go="cart" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Panier • Chargement</h1>
      <div class="card" style="max-width:316px;min-height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Chargement en cours</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)" role="progressbar" aria-label="Chargement">
          <div class="stack" style="gap:8px;width:100%">
            <i class="skeleton" style="display:block;width:210px;height:8px;border-radius:4px"></i>
            <i class="skeleton" style="display:block;width:160px;height:8px;border-radius:4px"></i>
            <i class="skeleton" style="display:block;width:190px;height:8px;border-radius:4px"></i>
          </div>
        </div>
        <p class="small" style="line-height:22px">Nous préparons ta liste. Encore un instant.</p>
        <p class="small" style="line-height:22px">Chargement</p>
      </div>
      <a class="card" data-go="states-cart" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="cart">Retour à la liste</a>`,
  },

  'cart-offline': {
    node: '5:24414', title: 'Panier • Hors connexion', nav: 'home',
    html: `
      <a class="back" data-go="cart" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Panier • Hors connexion</h1>
      <div class="card" style="max-width:316px;min-height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Hors connexion</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)">
          <div style="width:48px;height:48px;flex:none;border-radius:12px;background:var(--mangue);display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;line-height:36px">2</div>
          <div class="stack" style="gap:6px;width:168px"><p class="small" style="line-height:22px">Actions en attente</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--vert)"></i></div>
        </div>
        <p class="small" style="line-height:22px">Pas de connexion, tes actions partiront dès le retour du réseau</p>
        <p class="small" style="line-height:22px">Hors connexion</p>
      </div>
      <a class="card" data-go="states-cart" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="cart">Retour à la liste</a>`,
  },

  'cart-error': {
    node: '5:24494', title: 'Panier • Erreur', nav: 'home',
    html: `
      <a class="back" data-go="cart" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Panier • Erreur</h1>
      <div class="card" style="max-width:316px;min-height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Un souci est survenu</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)">
          <div style="width:48px;height:48px;flex:none;border-radius:12px;background:var(--rouge);color:#fff;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;line-height:36px">!</div>
          <div class="stack" style="gap:6px;width:168px"><p class="small" style="line-height:22px">Liste indisponible</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--rouge)"></i></div>
        </div>
        <p class="small" style="line-height:22px">Impossible de charger la liste. Réessaie dans un instant.</p>
        <a class="btn" data-go="cart">Réessayer</a>
        <p class="small" style="line-height:22px">Erreur de chargement</p>
      </div>
      <a class="card" data-go="states-cart" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="cart">Réessayer</a>`,
  },

  /* Panier estimé */
  'states-estimate': {
    node: '5:24576', title: 'Panier estimé • États', nav: 'voice',
    html: `
      <a class="back" data-go="estimate" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Panier estimé • États</h1>
      <a class="card" data-go="estimate-empty" style="padding:16px"><p class="p">Vide</p></a>
      <a class="card" data-go="estimate-loading" style="padding:16px"><p class="p">Chargement</p></a>
      <a class="card" data-go="estimate-offline" style="padding:16px"><p class="p">Hors connexion</p></a>
      <a class="card" data-go="estimate-error" style="padding:16px"><p class="p">Erreur</p></a>`,
    actions: `<a class="btn" data-go="estimate">Retour à la liste</a>`,
  },

  'estimate-empty': {
    node: '5:24652', title: 'Panier estimé • Vide', nav: 'voice',
    html: `
      <a class="back" data-go="estimate" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Panier estimé • Vide</h1>
      <div class="card" style="max-width:316px;min-height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Rien pour le moment</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)">
          <div style="width:48px;height:48px;flex:none;border-radius:12px;background:#fff;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;line-height:36px">0</div>
          <div class="stack" style="gap:6px;width:168px"><p class="small" style="line-height:22px">Liste vide</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--vert)"></i></div>
        </div>
        <p class="small" style="line-height:22px">Ta liste est vide. Les nouveaux éléments apparaîtront ici.</p>
        <p class="small" style="line-height:22px">Liste vide</p>
      </div>
      <a class="card" data-go="states-estimate" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="estimate">Retour à la liste</a>`,
  },

  'estimate-loading': {
    node: '5:24732', title: 'Panier estimé • Chargement', nav: 'voice',
    html: `
      <a class="back" data-go="estimate" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Panier estimé • Chargement</h1>
      <div class="card" style="max-width:316px;min-height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Chargement en cours</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)" role="progressbar" aria-label="Chargement">
          <div class="stack" style="gap:8px;width:100%">
            <i class="skeleton" style="display:block;width:210px;height:8px;border-radius:4px"></i>
            <i class="skeleton" style="display:block;width:160px;height:8px;border-radius:4px"></i>
            <i class="skeleton" style="display:block;width:190px;height:8px;border-radius:4px"></i>
          </div>
        </div>
        <p class="small" style="line-height:22px">Nous préparons ta liste. Encore un instant.</p>
        <p class="small" style="line-height:22px">Chargement</p>
      </div>
      <a class="card" data-go="states-estimate" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="estimate">Retour à la liste</a>`,
  },

  'estimate-offline': {
    node: '5:24811', title: 'Panier estimé • Hors connexion', nav: 'voice',
    html: `
      <a class="back" data-go="estimate" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Panier estimé • Hors connexion</h1>
      <div class="card" style="max-width:316px;min-height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Hors connexion</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)">
          <div style="width:48px;height:48px;flex:none;border-radius:12px;background:var(--mangue);display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;line-height:36px">2</div>
          <div class="stack" style="gap:6px;width:168px"><p class="small" style="line-height:22px">Actions en attente</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--vert)"></i></div>
        </div>
        <p class="small" style="line-height:22px">Pas de connexion, tes actions partiront dès le retour du réseau</p>
        <p class="small" style="line-height:22px">Hors connexion</p>
      </div>
      <a class="card" data-go="states-estimate" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="estimate">Retour à la liste</a>`,
  },

  'estimate-error': {
    node: '5:24891', title: 'Panier estimé • Erreur', nav: 'voice',
    html: `
      <a class="back" data-go="estimate" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Panier estimé • Erreur</h1>
      <div class="card" style="max-width:316px;min-height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Un souci est survenu</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)">
          <div style="width:48px;height:48px;flex:none;border-radius:12px;background:var(--rouge);color:#fff;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;line-height:36px">!</div>
          <div class="stack" style="gap:6px;width:168px"><p class="small" style="line-height:22px">Liste indisponible</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--rouge)"></i></div>
        </div>
        <p class="small" style="line-height:22px">Impossible de charger la liste. Réessaie dans un instant.</p>
        <a class="btn" data-go="estimate">Réessayer</a>
        <p class="small" style="line-height:22px">Erreur de chargement</p>
      </div>
      <a class="card" data-go="states-estimate" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="estimate">Réessayer</a>`,
  },

  /* Commandes */
  'states-orders': {
    node: '5:24973', title: 'Commandes • États', nav: 'home',
    html: `
      <a class="back" data-go="orders" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Commandes • États</h1>
      <a class="card" data-go="orders-empty" style="padding:16px"><p class="p">Vide</p></a>
      <a class="card" data-go="orders-loading" style="padding:16px"><p class="p">Chargement</p></a>
      <a class="card" data-go="orders-offline" style="padding:16px"><p class="p">Hors connexion</p></a>
      <a class="card" data-go="orders-error" style="padding:16px"><p class="p">Erreur</p></a>`,
    actions: `<a class="btn" data-go="orders">Retour à la liste</a>`,
  },

  'orders-empty': {
    node: '5:25049', title: 'Commandes • Vide', nav: 'orders',
    html: `
      <a class="back" data-go="orders" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Commandes • Vide</h1>
      <div class="card" style="max-width:316px;min-height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Rien pour le moment</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)">
          <div style="width:48px;height:48px;flex:none;border-radius:12px;background:#fff;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;line-height:36px">0</div>
          <div class="stack" style="gap:6px;width:168px"><p class="small" style="line-height:22px">Liste vide</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--vert)"></i></div>
        </div>
        <p class="small" style="line-height:22px">Ta liste est vide. Les nouveaux éléments apparaîtront ici.</p>
        <p class="small" style="line-height:22px">Liste vide</p>
      </div>
      <a class="card" data-go="states-orders" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="orders">Retour à la liste</a>`,
  },

  'orders-loading': {
    node: '5:25129', title: 'Commandes • Chargement', nav: 'orders',
    html: `
      <a class="back" data-go="orders" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Commandes • Chargement</h1>
      <div class="card" style="max-width:316px;min-height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Chargement en cours</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)" role="progressbar" aria-label="Chargement">
          <div class="stack" style="gap:8px;width:100%">
            <i class="skeleton" style="display:block;width:210px;height:8px;border-radius:4px"></i>
            <i class="skeleton" style="display:block;width:160px;height:8px;border-radius:4px"></i>
            <i class="skeleton" style="display:block;width:190px;height:8px;border-radius:4px"></i>
          </div>
        </div>
        <p class="small" style="line-height:22px">Nous préparons ta liste. Encore un instant.</p>
        <p class="small" style="line-height:22px">Chargement</p>
      </div>
      <a class="card" data-go="states-orders" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="orders">Retour à la liste</a>`,
  },

  'orders-offline': {
    node: '5:25208', title: 'Commandes • Hors connexion', nav: 'orders',
    html: `
      <a class="back" data-go="orders" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Commandes • Hors connexion</h1>
      <div class="card" style="max-width:316px;min-height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Hors connexion</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)">
          <div style="width:48px;height:48px;flex:none;border-radius:12px;background:var(--mangue);display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;line-height:36px">2</div>
          <div class="stack" style="gap:6px;width:168px"><p class="small" style="line-height:22px">Actions en attente</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--vert)"></i></div>
        </div>
        <p class="small" style="line-height:22px">Pas de connexion, tes actions partiront dès le retour du réseau</p>
        <p class="small" style="line-height:22px">Hors connexion</p>
      </div>
      <a class="card" data-go="states-orders" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="orders">Retour à la liste</a>`,
  },

  'orders-error': {
    node: '5:25288', title: 'Commandes • Erreur', nav: 'orders',
    html: `
      <a class="back" data-go="orders" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Commandes • Erreur</h1>
      <div class="card" style="max-width:316px;min-height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Un souci est survenu</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)">
          <div style="width:48px;height:48px;flex:none;border-radius:12px;background:var(--rouge);color:#fff;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;line-height:36px">!</div>
          <div class="stack" style="gap:6px;width:168px"><p class="small" style="line-height:22px">Liste indisponible</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--rouge)"></i></div>
        </div>
        <p class="small" style="line-height:22px">Impossible de charger la liste. Réessaie dans un instant.</p>
        <a class="btn" data-go="orders">Réessayer</a>
        <p class="small" style="line-height:22px">Erreur de chargement</p>
      </div>
      <a class="card" data-go="states-orders" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="orders">Réessayer</a>`,
  },

  /* Favoris */
  'states-favorites': {
    node: '5:25370', title: 'Favoris • États', nav: 'favorites',
    html: `
      <a class="back" data-go="favorites" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Favoris • États</h1>
      <a class="card" data-go="favorites-empty" style="padding:16px"><p class="p">Vide</p></a>
      <a class="card" data-go="favorites-loading" style="padding:16px"><p class="p">Chargement</p></a>
      <a class="card" data-go="favorites-offline" style="padding:16px"><p class="p">Hors connexion</p></a>
      <a class="card" data-go="favorites-error" style="padding:16px"><p class="p">Erreur</p></a>`,
    actions: `<a class="btn" data-go="favorites">Retour à la liste</a>`,
  },

  'favorites-empty': {
    node: '5:25446', title: 'Favoris • Vide', nav: 'favorites',
    html: `
      <a class="back" data-go="favorites" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Favoris • Vide</h1>
      <div class="card" style="max-width:316px;min-height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Rien pour le moment</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)">
          <div style="width:48px;height:48px;flex:none;border-radius:12px;background:#fff;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;line-height:36px">0</div>
          <div class="stack" style="gap:6px;width:168px"><p class="small" style="line-height:22px">Liste vide</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--vert)"></i></div>
        </div>
        <p class="small" style="line-height:22px">Ta liste est vide. Les nouveaux éléments apparaîtront ici.</p>
        <p class="small" style="line-height:22px">Liste vide</p>
      </div>
      <a class="card" data-go="states-favorites" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="favorites">Retour à la liste</a>`,
  },

  'favorites-loading': {
    node: '5:25526', title: 'Favoris • Chargement', nav: 'favorites',
    html: `
      <a class="back" data-go="favorites" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Favoris • Chargement</h1>
      <div class="card" style="max-width:316px;min-height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Chargement en cours</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)" role="progressbar" aria-label="Chargement">
          <div class="stack" style="gap:8px;width:100%">
            <i class="skeleton" style="display:block;width:210px;height:8px;border-radius:4px"></i>
            <i class="skeleton" style="display:block;width:160px;height:8px;border-radius:4px"></i>
            <i class="skeleton" style="display:block;width:190px;height:8px;border-radius:4px"></i>
          </div>
        </div>
        <p class="small" style="line-height:22px">Nous préparons ta liste. Encore un instant.</p>
        <p class="small" style="line-height:22px">Chargement</p>
      </div>
      <a class="card" data-go="states-favorites" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="favorites">Retour à la liste</a>`,
  },

  'favorites-offline': {
    node: '5:25605', title: 'Favoris • Hors connexion', nav: 'favorites',
    html: `
      <a class="back" data-go="favorites" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Favoris • Hors connexion</h1>
      <div class="card" style="max-width:316px;min-height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Hors connexion</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)">
          <div style="width:48px;height:48px;flex:none;border-radius:12px;background:var(--mangue);display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;line-height:36px">2</div>
          <div class="stack" style="gap:6px;width:168px"><p class="small" style="line-height:22px">Actions en attente</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--vert)"></i></div>
        </div>
        <p class="small" style="line-height:22px">Pas de connexion, tes actions partiront dès le retour du réseau</p>
        <p class="small" style="line-height:22px">Hors connexion</p>
      </div>
      <a class="card" data-go="states-favorites" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="favorites">Retour à la liste</a>`,
  },

  'favorites-error': {
    node: '5:25685', title: 'Favoris • Erreur', nav: 'favorites',
    html: `
      <a class="back" data-go="favorites" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Favoris • Erreur</h1>
      <div class="card" style="max-width:316px;min-height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Un souci est survenu</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)">
          <div style="width:48px;height:48px;flex:none;border-radius:12px;background:var(--rouge);color:#fff;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;line-height:36px">!</div>
          <div class="stack" style="gap:6px;width:168px"><p class="small" style="line-height:22px">Liste indisponible</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--rouge)"></i></div>
        </div>
        <p class="small" style="line-height:22px">Impossible de charger la liste. Réessaie dans un instant.</p>
        <a class="btn" data-go="favorites">Réessayer</a>
        <p class="small" style="line-height:22px">Erreur de chargement</p>
      </div>
      <a class="card" data-go="states-favorites" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="favorites">Réessayer</a>`,
  },

  /* Adresses */
  'states-addresses': {
    node: '5:25767', title: 'Adresses • États', nav: 'account',
    html: `
      <a class="back" data-go="addresses" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Adresses • États</h1>
      <a class="card" data-go="addresses-empty" style="padding:16px"><p class="p">Vide</p></a>
      <a class="card" data-go="addresses-loading" style="padding:16px"><p class="p">Chargement</p></a>
      <a class="card" data-go="addresses-offline" style="padding:16px"><p class="p">Hors connexion</p></a>
      <a class="card" data-go="addresses-error" style="padding:16px"><p class="p">Erreur</p></a>`,
    actions: `<a class="btn" data-go="addresses">Retour à la liste</a>`,
  },

  'addresses-empty': {
    node: '5:25843', title: 'Adresses • Vide', nav: 'account',
    html: `
      <a class="back" data-go="addresses" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Adresses • Vide</h1>
      <div class="card" style="max-width:316px;min-height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Rien pour le moment</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)">
          <div style="width:48px;height:48px;flex:none;border-radius:12px;background:#fff;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;line-height:36px">0</div>
          <div class="stack" style="gap:6px;width:168px"><p class="small" style="line-height:22px">Liste vide</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--vert)"></i></div>
        </div>
        <p class="small" style="line-height:22px">Ta liste est vide. Les nouveaux éléments apparaîtront ici.</p>
        <p class="small" style="line-height:22px">Liste vide</p>
      </div>
      <a class="card" data-go="states-addresses" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="addresses">Retour à la liste</a>`,
  },

  'addresses-loading': {
    node: '5:25923', title: 'Adresses • Chargement', nav: 'account',
    html: `
      <a class="back" data-go="addresses" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Adresses • Chargement</h1>
      <div class="card" style="max-width:316px;min-height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Chargement en cours</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)" role="progressbar" aria-label="Chargement">
          <div class="stack" style="gap:8px;width:100%">
            <i class="skeleton" style="display:block;width:210px;height:8px;border-radius:4px"></i>
            <i class="skeleton" style="display:block;width:160px;height:8px;border-radius:4px"></i>
            <i class="skeleton" style="display:block;width:190px;height:8px;border-radius:4px"></i>
          </div>
        </div>
        <p class="small" style="line-height:22px">Nous préparons ta liste. Encore un instant.</p>
        <p class="small" style="line-height:22px">Chargement</p>
      </div>
      <a class="card" data-go="states-addresses" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="addresses">Retour à la liste</a>`,
  },

  'addresses-offline': {
    node: '5:26002', title: 'Adresses • Hors connexion', nav: 'account',
    html: `
      <a class="back" data-go="addresses" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Adresses • Hors connexion</h1>
      <div class="card" style="max-width:316px;min-height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Hors connexion</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)">
          <div style="width:48px;height:48px;flex:none;border-radius:12px;background:var(--mangue);display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;line-height:36px">2</div>
          <div class="stack" style="gap:6px;width:168px"><p class="small" style="line-height:22px">Actions en attente</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--vert)"></i></div>
        </div>
        <p class="small" style="line-height:22px">Pas de connexion, tes actions partiront dès le retour du réseau</p>
        <p class="small" style="line-height:22px">Hors connexion</p>
      </div>
      <a class="card" data-go="states-addresses" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="addresses">Retour à la liste</a>`,
  },

  'addresses-error': {
    node: '5:26082', title: 'Adresses • Erreur', nav: 'account',
    html: `
      <a class="back" data-go="addresses" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/menagere/back.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Adresses • Erreur</h1>
      <div class="card" style="max-width:316px;min-height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Un souci est survenu</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)">
          <div style="width:48px;height:48px;flex:none;border-radius:12px;background:var(--rouge);color:#fff;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;line-height:36px">!</div>
          <div class="stack" style="gap:6px;width:168px"><p class="small" style="line-height:22px">Liste indisponible</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--rouge)"></i></div>
        </div>
        <p class="small" style="line-height:22px">Impossible de charger la liste. Réessaie dans un instant.</p>
        <a class="btn" data-go="addresses">Réessayer</a>
        <p class="small" style="line-height:22px">Erreur de chargement</p>
      </div>
      <a class="card" data-go="states-addresses" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="addresses">Réessayer</a>`,
  },
});
