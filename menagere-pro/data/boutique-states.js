/* 02 · Boutique — états des listes */
MP.add('boutique', {
  /* Paniers — états */
  'states-baskets': {
    node: '5:26164', title: 'Paniers • États', nav: 'baskets',
    html: `
      <a class="back" data-go="baskets" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Paniers • États</h1>
      <a class="card" data-go="baskets-empty" style="padding:16px"><p class="p">Vide</p></a>
      <a class="card" data-go="baskets-loading" style="padding:16px"><p class="p">Chargement</p></a>
      <a class="card" data-go="baskets-offline" style="padding:16px"><p class="p">Hors connexion</p></a>
      <a class="card" data-go="baskets-error" style="padding:16px"><p class="p">Erreur</p></a>`,
    actions: `<a class="btn" data-go="baskets">Retour à la liste</a>`,
  },

  'baskets-empty': {
    node: '5:26239', title: 'Paniers • Vide', nav: 'baskets',
    html: `
      <a class="back" data-go="baskets" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Paniers • Vide</h1>
      <div class="card" style="width:316px;max-width:100%;height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Rien pour le moment</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)">
          <div class="fs24 b" style="width:48px;height:48px;flex:none;border-radius:12px;background:#fff;display:flex;align-items:center;justify-content:center;line-height:36px">0</div>
          <div style="display:flex;flex-direction:column;gap:6px;width:168px"><p class="small" style="line-height:22px">Liste vide</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--vert)"></i></div>
        </div>
        <p class="small" style="line-height:22px">Votre liste est vide. Les nouveaux éléments apparaîtront ici.</p>
        <p class="small" style="line-height:22px">Liste vide</p>
      </div>
      <a class="card" data-go="states-baskets" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="baskets">Retour à la liste</a>`,
  },

  'baskets-loading': {
    node: '5:26318', title: 'Paniers • Chargement', nav: 'baskets',
    html: `
      <a class="back" data-go="baskets" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Paniers • Chargement</h1>
      <div class="card" style="width:316px;max-width:100%;height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Chargement en cours</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)" role="img" aria-label="Chargement de la liste">
          <div style="display:flex;flex-direction:column;gap:8px;width:244px">
            <i class="skeleton" style="display:block;width:210px;height:8px;border-radius:4px;background-color:var(--bordure)"></i>
            <i class="skeleton" style="display:block;width:160px;height:8px;border-radius:4px;background-color:var(--bordure)"></i>
            <i class="skeleton" style="display:block;width:190px;height:8px;border-radius:4px;background-color:var(--bordure)"></i>
          </div>
        </div>
        <p class="small" style="line-height:22px">Nous préparons votre liste. Encore un instant.</p>
        <p class="small" style="line-height:22px">Chargement</p>
      </div>
      <a class="card" data-go="states-baskets" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="baskets">Retour à la liste</a>`,
  },

  'baskets-offline': {
    node: '5:26396', title: 'Paniers • Hors connexion', nav: 'baskets',
    html: `
      <a class="back" data-go="baskets" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Paniers • Hors connexion</h1>
      <div class="card" style="width:316px;max-width:100%;height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Hors connexion</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)">
          <div class="fs24 b" style="width:48px;height:48px;flex:none;border-radius:12px;background:var(--mangue);display:flex;align-items:center;justify-content:center;line-height:36px">2</div>
          <div style="display:flex;flex-direction:column;gap:6px;width:168px"><p class="small" style="line-height:22px">Actions en attente</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--vert)"></i></div>
        </div>
        <p class="small" style="line-height:22px">Pas de connexion, vos actions partiront dès le retour du réseau</p>
        <p class="small" style="line-height:22px">Hors connexion</p>
      </div>
      <a class="card" data-go="states-baskets" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="baskets">Retour à la liste</a>`,
  },

  'baskets-error': {
    node: '5:26475', title: 'Paniers • Erreur', nav: 'baskets',
    html: `
      <a class="back" data-go="baskets" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Paniers • Erreur</h1>
      <div class="card" style="width:316px;max-width:100%;height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Un souci est survenu</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)">
          <div class="fs24 b t-white" style="width:48px;height:48px;flex:none;border-radius:12px;background:var(--rouge);display:flex;align-items:center;justify-content:center;line-height:36px">!</div>
          <div style="display:flex;flex-direction:column;gap:6px;width:168px"><p class="small" style="line-height:22px">Liste indisponible</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--rouge)"></i></div>
        </div>
        <p class="small" style="line-height:22px">Impossible de charger la liste. Veuillez réessayer.</p>
        <a class="btn" data-go="baskets">Réessayer</a>
        <p class="small" style="line-height:22px">Erreur de chargement</p>
      </div>
      <a class="card" data-go="states-baskets" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="baskets">Réessayer</a>`,
  },

  /* Préparation — états */
  'states-prepare': {
    node: '5:26556', title: 'Préparation • États', nav: 'baskets',
    html: `
      <a class="back" data-go="prepare" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Préparation • États</h1>
      <a class="card" data-go="prepare-empty" style="padding:16px"><p class="p">Vide</p></a>
      <a class="card" data-go="prepare-loading" style="padding:16px"><p class="p">Chargement</p></a>
      <a class="card" data-go="prepare-offline" style="padding:16px"><p class="p">Hors connexion</p></a>
      <a class="card" data-go="prepare-error" style="padding:16px"><p class="p">Erreur</p></a>`,
    actions: `<a class="btn" data-go="prepare">Retour à la liste</a>`,
  },

  'prepare-empty': {
    node: '5:26631', title: 'Préparation • Vide', nav: 'baskets',
    html: `
      <a class="back" data-go="prepare" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Préparation • Vide</h1>
      <div class="card" style="width:316px;max-width:100%;height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Rien pour le moment</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)">
          <div class="fs24 b" style="width:48px;height:48px;flex:none;border-radius:12px;background:#fff;display:flex;align-items:center;justify-content:center;line-height:36px">0</div>
          <div style="display:flex;flex-direction:column;gap:6px;width:168px"><p class="small" style="line-height:22px">Liste vide</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--vert)"></i></div>
        </div>
        <p class="small" style="line-height:22px">Votre liste est vide. Les nouveaux éléments apparaîtront ici.</p>
        <p class="small" style="line-height:22px">Liste vide</p>
      </div>
      <a class="card" data-go="states-prepare" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="prepare">Retour à la liste</a>`,
  },

  'prepare-loading': {
    node: '5:26710', title: 'Préparation • Chargement', nav: 'baskets',
    html: `
      <a class="back" data-go="prepare" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Préparation • Chargement</h1>
      <div class="card" style="width:316px;max-width:100%;height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Chargement en cours</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)" role="img" aria-label="Chargement de la liste">
          <div style="display:flex;flex-direction:column;gap:8px;width:244px">
            <i class="skeleton" style="display:block;width:210px;height:8px;border-radius:4px;background-color:var(--bordure)"></i>
            <i class="skeleton" style="display:block;width:160px;height:8px;border-radius:4px;background-color:var(--bordure)"></i>
            <i class="skeleton" style="display:block;width:190px;height:8px;border-radius:4px;background-color:var(--bordure)"></i>
          </div>
        </div>
        <p class="small" style="line-height:22px">Nous préparons votre liste. Encore un instant.</p>
        <p class="small" style="line-height:22px">Chargement</p>
      </div>
      <a class="card" data-go="states-prepare" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="prepare">Retour à la liste</a>`,
  },

  'prepare-offline': {
    node: '5:26788', title: 'Préparation • Hors connexion', nav: 'baskets',
    html: `
      <a class="back" data-go="prepare" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Préparation • Hors connexion</h1>
      <div class="card" style="width:316px;max-width:100%;height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Hors connexion</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)">
          <div class="fs24 b" style="width:48px;height:48px;flex:none;border-radius:12px;background:var(--mangue);display:flex;align-items:center;justify-content:center;line-height:36px">2</div>
          <div style="display:flex;flex-direction:column;gap:6px;width:168px"><p class="small" style="line-height:22px">Actions en attente</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--vert)"></i></div>
        </div>
        <p class="small" style="line-height:22px">Pas de connexion, vos actions partiront dès le retour du réseau</p>
        <p class="small" style="line-height:22px">Hors connexion</p>
      </div>
      <a class="card" data-go="states-prepare" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="prepare">Retour à la liste</a>`,
  },

  'prepare-error': {
    node: '5:26867', title: 'Préparation • Erreur', nav: 'baskets',
    html: `
      <a class="back" data-go="prepare" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Préparation • Erreur</h1>
      <div class="card" style="width:316px;max-width:100%;height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Un souci est survenu</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)">
          <div class="fs24 b t-white" style="width:48px;height:48px;flex:none;border-radius:12px;background:var(--rouge);display:flex;align-items:center;justify-content:center;line-height:36px">!</div>
          <div style="display:flex;flex-direction:column;gap:6px;width:168px"><p class="small" style="line-height:22px">Liste indisponible</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--rouge)"></i></div>
        </div>
        <p class="small" style="line-height:22px">Impossible de charger la liste. Veuillez réessayer.</p>
        <a class="btn" data-go="prepare">Réessayer</a>
        <p class="small" style="line-height:22px">Erreur de chargement</p>
      </div>
      <a class="card" data-go="states-prepare" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="prepare">Réessayer</a>`,
  },

  /* Grossistes — états */
  'states-wholesalers': {
    node: '5:26948', title: 'Grossistes • États', nav: 'wholesalers',
    html: `
      <a class="back" data-go="wholesalers" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Grossistes • États</h1>
      <a class="card" data-go="wholesalers-empty" style="padding:16px"><p class="p">Vide</p></a>
      <a class="card" data-go="wholesalers-loading" style="padding:16px"><p class="p">Chargement</p></a>
      <a class="card" data-go="wholesalers-offline" style="padding:16px"><p class="p">Hors connexion</p></a>
      <a class="card" data-go="wholesalers-error" style="padding:16px"><p class="p">Erreur</p></a>`,
    actions: `<a class="btn" data-go="wholesalers">Retour à la liste</a>`,
  },

  'wholesalers-empty': {
    node: '5:27023', title: 'Grossistes • Vide', nav: 'wholesalers',
    html: `
      <a class="back" data-go="wholesalers" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Grossistes • Vide</h1>
      <div class="card" style="width:316px;max-width:100%;height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Rien pour le moment</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)">
          <div class="fs24 b" style="width:48px;height:48px;flex:none;border-radius:12px;background:#fff;display:flex;align-items:center;justify-content:center;line-height:36px">0</div>
          <div style="display:flex;flex-direction:column;gap:6px;width:168px"><p class="small" style="line-height:22px">Liste vide</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--vert)"></i></div>
        </div>
        <p class="small" style="line-height:22px">Votre liste est vide. Les nouveaux éléments apparaîtront ici.</p>
        <p class="small" style="line-height:22px">Liste vide</p>
      </div>
      <a class="card" data-go="states-wholesalers" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="wholesalers">Retour à la liste</a>`,
  },

  'wholesalers-loading': {
    node: '5:27102', title: 'Grossistes • Chargement', nav: 'wholesalers',
    html: `
      <a class="back" data-go="wholesalers" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Grossistes • Chargement</h1>
      <div class="card" style="width:316px;max-width:100%;height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Chargement en cours</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)" role="img" aria-label="Chargement de la liste">
          <div style="display:flex;flex-direction:column;gap:8px;width:244px">
            <i class="skeleton" style="display:block;width:210px;height:8px;border-radius:4px;background-color:var(--bordure)"></i>
            <i class="skeleton" style="display:block;width:160px;height:8px;border-radius:4px;background-color:var(--bordure)"></i>
            <i class="skeleton" style="display:block;width:190px;height:8px;border-radius:4px;background-color:var(--bordure)"></i>
          </div>
        </div>
        <p class="small" style="line-height:22px">Nous préparons votre liste. Encore un instant.</p>
        <p class="small" style="line-height:22px">Chargement</p>
      </div>
      <a class="card" data-go="states-wholesalers" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="wholesalers">Retour à la liste</a>`,
  },

  'wholesalers-offline': {
    node: '5:27180', title: 'Grossistes • Hors connexion', nav: 'wholesalers',
    html: `
      <a class="back" data-go="wholesalers" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Grossistes • Hors connexion</h1>
      <div class="card" style="width:316px;max-width:100%;height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Hors connexion</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)">
          <div class="fs24 b" style="width:48px;height:48px;flex:none;border-radius:12px;background:var(--mangue);display:flex;align-items:center;justify-content:center;line-height:36px">2</div>
          <div style="display:flex;flex-direction:column;gap:6px;width:168px"><p class="small" style="line-height:22px">Actions en attente</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--vert)"></i></div>
        </div>
        <p class="small" style="line-height:22px">Pas de connexion, vos actions partiront dès le retour du réseau</p>
        <p class="small" style="line-height:22px">Hors connexion</p>
      </div>
      <a class="card" data-go="states-wholesalers" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="wholesalers">Retour à la liste</a>`,
  },

  'wholesalers-error': {
    node: '5:27259', title: 'Grossistes • Erreur', nav: 'wholesalers',
    html: `
      <a class="back" data-go="wholesalers" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Grossistes • Erreur</h1>
      <div class="card" style="width:316px;max-width:100%;height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Un souci est survenu</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)">
          <div class="fs24 b t-white" style="width:48px;height:48px;flex:none;border-radius:12px;background:var(--rouge);display:flex;align-items:center;justify-content:center;line-height:36px">!</div>
          <div style="display:flex;flex-direction:column;gap:6px;width:168px"><p class="small" style="line-height:22px">Liste indisponible</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--rouge)"></i></div>
        </div>
        <p class="small" style="line-height:22px">Impossible de charger la liste. Veuillez réessayer.</p>
        <a class="btn" data-go="wholesalers">Réessayer</a>
        <p class="small" style="line-height:22px">Erreur de chargement</p>
      </div>
      <a class="card" data-go="states-wholesalers" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="wholesalers">Réessayer</a>`,
  },

  /* Catalogue de gros — états */
  'states-wholesalecatalog': {
    node: '5:27340', title: 'Catalogue de gros • États', nav: 'wholesalers',
    html: `
      <a class="back" data-go="wholesalecatalog" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Catalogue de gros • États</h1>
      <a class="card" data-go="wholesalecatalog-empty" style="padding:16px"><p class="p">Vide</p></a>
      <a class="card" data-go="wholesalecatalog-loading" style="padding:16px"><p class="p">Chargement</p></a>
      <a class="card" data-go="wholesalecatalog-offline" style="padding:16px"><p class="p">Hors connexion</p></a>
      <a class="card" data-go="wholesalecatalog-error" style="padding:16px"><p class="p">Erreur</p></a>`,
    actions: `<a class="btn" data-go="wholesalecatalog">Retour à la liste</a>`,
  },

  'wholesalecatalog-empty': {
    node: '5:27415', title: 'Catalogue de gros • Vide', nav: 'wholesalers',
    html: `
      <a class="back" data-go="wholesalecatalog" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Catalogue de gros • Vide</h1>
      <div class="card" style="width:316px;max-width:100%;height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Rien pour le moment</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)">
          <div class="fs24 b" style="width:48px;height:48px;flex:none;border-radius:12px;background:#fff;display:flex;align-items:center;justify-content:center;line-height:36px">0</div>
          <div style="display:flex;flex-direction:column;gap:6px;width:168px"><p class="small" style="line-height:22px">Liste vide</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--vert)"></i></div>
        </div>
        <p class="small" style="line-height:22px">Votre liste est vide. Les nouveaux éléments apparaîtront ici.</p>
        <p class="small" style="line-height:22px">Liste vide</p>
      </div>
      <a class="card" data-go="states-wholesalecatalog" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="wholesalecatalog">Retour à la liste</a>`,
  },

  'wholesalecatalog-loading': {
    node: '5:27494', title: 'Catalogue de gros • Chargement', nav: 'wholesalers',
    html: `
      <a class="back" data-go="wholesalecatalog" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Catalogue de gros • Chargement</h1>
      <div class="card" style="width:316px;max-width:100%;height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Chargement en cours</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)" role="img" aria-label="Chargement de la liste">
          <div style="display:flex;flex-direction:column;gap:8px;width:244px">
            <i class="skeleton" style="display:block;width:210px;height:8px;border-radius:4px;background-color:var(--bordure)"></i>
            <i class="skeleton" style="display:block;width:160px;height:8px;border-radius:4px;background-color:var(--bordure)"></i>
            <i class="skeleton" style="display:block;width:190px;height:8px;border-radius:4px;background-color:var(--bordure)"></i>
          </div>
        </div>
        <p class="small" style="line-height:22px">Nous préparons votre liste. Encore un instant.</p>
        <p class="small" style="line-height:22px">Chargement</p>
      </div>
      <a class="card" data-go="states-wholesalecatalog" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="wholesalecatalog">Retour à la liste</a>`,
  },

  'wholesalecatalog-offline': {
    node: '5:27572', title: 'Catalogue de gros • Hors connexion', nav: 'wholesalers',
    html: `
      <a class="back" data-go="wholesalecatalog" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Catalogue de gros • Hors connexion</h1>
      <div class="card" style="width:316px;max-width:100%;height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Hors connexion</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)">
          <div class="fs24 b" style="width:48px;height:48px;flex:none;border-radius:12px;background:var(--mangue);display:flex;align-items:center;justify-content:center;line-height:36px">2</div>
          <div style="display:flex;flex-direction:column;gap:6px;width:168px"><p class="small" style="line-height:22px">Actions en attente</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--vert)"></i></div>
        </div>
        <p class="small" style="line-height:22px">Pas de connexion, vos actions partiront dès le retour du réseau</p>
        <p class="small" style="line-height:22px">Hors connexion</p>
      </div>
      <a class="card" data-go="states-wholesalecatalog" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="wholesalecatalog">Retour à la liste</a>`,
  },

  'wholesalecatalog-error': {
    node: '5:27651', title: 'Catalogue de gros • Erreur', nav: 'wholesalers',
    html: `
      <a class="back" data-go="wholesalecatalog" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Catalogue de gros • Erreur</h1>
      <div class="card" style="width:316px;max-width:100%;height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Un souci est survenu</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)">
          <div class="fs24 b t-white" style="width:48px;height:48px;flex:none;border-radius:12px;background:var(--rouge);display:flex;align-items:center;justify-content:center;line-height:36px">!</div>
          <div style="display:flex;flex-direction:column;gap:6px;width:168px"><p class="small" style="line-height:22px">Liste indisponible</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--rouge)"></i></div>
        </div>
        <p class="small" style="line-height:22px">Impossible de charger la liste. Veuillez réessayer.</p>
        <a class="btn" data-go="wholesalecatalog">Réessayer</a>
        <p class="small" style="line-height:22px">Erreur de chargement</p>
      </div>
      <a class="card" data-go="states-wholesalecatalog" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="wholesalecatalog">Réessayer</a>`,
  },

  /* Panier pro — états */
  'states-supplycart': {
    node: '5:27732', title: 'Panier pro • États', nav: 'wholesalers',
    html: `
      <a class="back" data-go="supplycart" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Panier pro • États</h1>
      <a class="card" data-go="supplycart-empty" style="padding:16px"><p class="p">Vide</p></a>
      <a class="card" data-go="supplycart-loading" style="padding:16px"><p class="p">Chargement</p></a>
      <a class="card" data-go="supplycart-offline" style="padding:16px"><p class="p">Hors connexion</p></a>
      <a class="card" data-go="supplycart-error" style="padding:16px"><p class="p">Erreur</p></a>`,
    actions: `<a class="btn" data-go="supplycart">Retour à la liste</a>`,
  },

  'supplycart-empty': {
    node: '5:27807', title: 'Panier pro • Vide', nav: 'wholesalers',
    html: `
      <a class="back" data-go="supplycart" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Panier pro • Vide</h1>
      <div class="card" style="width:316px;max-width:100%;height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Rien pour le moment</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)">
          <div class="fs24 b" style="width:48px;height:48px;flex:none;border-radius:12px;background:#fff;display:flex;align-items:center;justify-content:center;line-height:36px">0</div>
          <div style="display:flex;flex-direction:column;gap:6px;width:168px"><p class="small" style="line-height:22px">Liste vide</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--vert)"></i></div>
        </div>
        <p class="small" style="line-height:22px">Votre liste est vide. Les nouveaux éléments apparaîtront ici.</p>
        <p class="small" style="line-height:22px">Liste vide</p>
      </div>
      <a class="card" data-go="states-supplycart" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="supplycart">Retour à la liste</a>`,
  },

  'supplycart-loading': {
    node: '5:27886', title: 'Panier pro • Chargement', nav: 'wholesalers',
    html: `
      <a class="back" data-go="supplycart" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Panier pro • Chargement</h1>
      <div class="card" style="width:316px;max-width:100%;height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Chargement en cours</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)" role="img" aria-label="Chargement de la liste">
          <div style="display:flex;flex-direction:column;gap:8px;width:244px">
            <i class="skeleton" style="display:block;width:210px;height:8px;border-radius:4px;background-color:var(--bordure)"></i>
            <i class="skeleton" style="display:block;width:160px;height:8px;border-radius:4px;background-color:var(--bordure)"></i>
            <i class="skeleton" style="display:block;width:190px;height:8px;border-radius:4px;background-color:var(--bordure)"></i>
          </div>
        </div>
        <p class="small" style="line-height:22px">Nous préparons votre liste. Encore un instant.</p>
        <p class="small" style="line-height:22px">Chargement</p>
      </div>
      <a class="card" data-go="states-supplycart" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="supplycart">Retour à la liste</a>`,
  },

  'supplycart-offline': {
    node: '5:27964', title: 'Panier pro • Hors connexion', nav: 'wholesalers',
    html: `
      <a class="back" data-go="supplycart" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Panier pro • Hors connexion</h1>
      <div class="card" style="width:316px;max-width:100%;height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Hors connexion</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)">
          <div class="fs24 b" style="width:48px;height:48px;flex:none;border-radius:12px;background:var(--mangue);display:flex;align-items:center;justify-content:center;line-height:36px">2</div>
          <div style="display:flex;flex-direction:column;gap:6px;width:168px"><p class="small" style="line-height:22px">Actions en attente</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--vert)"></i></div>
        </div>
        <p class="small" style="line-height:22px">Pas de connexion, vos actions partiront dès le retour du réseau</p>
        <p class="small" style="line-height:22px">Hors connexion</p>
      </div>
      <a class="card" data-go="states-supplycart" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="supplycart">Retour à la liste</a>`,
  },

  'supplycart-error': {
    node: '5:28043', title: 'Panier pro • Erreur', nav: 'wholesalers',
    html: `
      <a class="back" data-go="supplycart" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Panier pro • Erreur</h1>
      <div class="card" style="width:316px;max-width:100%;height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Un souci est survenu</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)">
          <div class="fs24 b t-white" style="width:48px;height:48px;flex:none;border-radius:12px;background:var(--rouge);display:flex;align-items:center;justify-content:center;line-height:36px">!</div>
          <div style="display:flex;flex-direction:column;gap:6px;width:168px"><p class="small" style="line-height:22px">Liste indisponible</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--rouge)"></i></div>
        </div>
        <p class="small" style="line-height:22px">Impossible de charger la liste. Veuillez réessayer.</p>
        <a class="btn" data-go="supplycart">Réessayer</a>
        <p class="small" style="line-height:22px">Erreur de chargement</p>
      </div>
      <a class="card" data-go="states-supplycart" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="supplycart">Réessayer</a>`,
  },

  /* Réception — états */
  'states-receive': {
    node: '5:28124', title: 'Réception • États', nav: 'wholesalers',
    html: `
      <a class="back" data-go="receive" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Réception • États</h1>
      <a class="card" data-go="receive-empty" style="padding:16px"><p class="p">Vide</p></a>
      <a class="card" data-go="receive-loading" style="padding:16px"><p class="p">Chargement</p></a>
      <a class="card" data-go="receive-offline" style="padding:16px"><p class="p">Hors connexion</p></a>
      <a class="card" data-go="receive-error" style="padding:16px"><p class="p">Erreur</p></a>`,
    actions: `<a class="btn" data-go="receive">Retour à la liste</a>`,
  },

  'receive-empty': {
    node: '5:28199', title: 'Réception • Vide', nav: 'wholesalers',
    html: `
      <a class="back" data-go="receive" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Réception • Vide</h1>
      <div class="card" style="width:316px;max-width:100%;height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Rien pour le moment</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)">
          <div class="fs24 b" style="width:48px;height:48px;flex:none;border-radius:12px;background:#fff;display:flex;align-items:center;justify-content:center;line-height:36px">0</div>
          <div style="display:flex;flex-direction:column;gap:6px;width:168px"><p class="small" style="line-height:22px">Liste vide</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--vert)"></i></div>
        </div>
        <p class="small" style="line-height:22px">Votre liste est vide. Les nouveaux éléments apparaîtront ici.</p>
        <p class="small" style="line-height:22px">Liste vide</p>
      </div>
      <a class="card" data-go="states-receive" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="receive">Retour à la liste</a>`,
  },

  'receive-loading': {
    node: '5:28278', title: 'Réception • Chargement', nav: 'wholesalers',
    html: `
      <a class="back" data-go="receive" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Réception • Chargement</h1>
      <div class="card" style="width:316px;max-width:100%;height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Chargement en cours</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)" role="img" aria-label="Chargement de la liste">
          <div style="display:flex;flex-direction:column;gap:8px;width:244px">
            <i class="skeleton" style="display:block;width:210px;height:8px;border-radius:4px;background-color:var(--bordure)"></i>
            <i class="skeleton" style="display:block;width:160px;height:8px;border-radius:4px;background-color:var(--bordure)"></i>
            <i class="skeleton" style="display:block;width:190px;height:8px;border-radius:4px;background-color:var(--bordure)"></i>
          </div>
        </div>
        <p class="small" style="line-height:22px">Nous préparons votre liste. Encore un instant.</p>
        <p class="small" style="line-height:22px">Chargement</p>
      </div>
      <a class="card" data-go="states-receive" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="receive">Retour à la liste</a>`,
  },

  'receive-offline': {
    node: '5:28356', title: 'Réception • Hors connexion', nav: 'wholesalers',
    html: `
      <a class="back" data-go="receive" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Réception • Hors connexion</h1>
      <div class="card" style="width:316px;max-width:100%;height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Hors connexion</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)">
          <div class="fs24 b" style="width:48px;height:48px;flex:none;border-radius:12px;background:var(--mangue);display:flex;align-items:center;justify-content:center;line-height:36px">2</div>
          <div style="display:flex;flex-direction:column;gap:6px;width:168px"><p class="small" style="line-height:22px">Actions en attente</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--vert)"></i></div>
        </div>
        <p class="small" style="line-height:22px">Pas de connexion, vos actions partiront dès le retour du réseau</p>
        <p class="small" style="line-height:22px">Hors connexion</p>
      </div>
      <a class="card" data-go="states-receive" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="receive">Retour à la liste</a>`,
  },

  'receive-error': {
    node: '5:28435', title: 'Réception • Erreur', nav: 'wholesalers',
    html: `
      <a class="back" data-go="receive" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Réception • Erreur</h1>
      <div class="card" style="width:316px;max-width:100%;height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Un souci est survenu</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)">
          <div class="fs24 b t-white" style="width:48px;height:48px;flex:none;border-radius:12px;background:var(--rouge);display:flex;align-items:center;justify-content:center;line-height:36px">!</div>
          <div style="display:flex;flex-direction:column;gap:6px;width:168px"><p class="small" style="line-height:22px">Liste indisponible</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--rouge)"></i></div>
        </div>
        <p class="small" style="line-height:22px">Impossible de charger la liste. Veuillez réessayer.</p>
        <a class="btn" data-go="receive">Réessayer</a>
        <p class="small" style="line-height:22px">Erreur de chargement</p>
      </div>
      <a class="card" data-go="states-receive" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="receive">Réessayer</a>`,
  },

  /* Produits — états */
  'states-products': {
    node: '5:28516', title: 'Produits • États', nav: 'products',
    html: `
      <a class="back" data-go="products" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Produits • États</h1>
      <a class="card" data-go="products-empty" style="padding:16px"><p class="p">Vide</p></a>
      <a class="card" data-go="products-loading" style="padding:16px"><p class="p">Chargement</p></a>
      <a class="card" data-go="products-offline" style="padding:16px"><p class="p">Hors connexion</p></a>
      <a class="card" data-go="products-error" style="padding:16px"><p class="p">Erreur</p></a>`,
    actions: `<a class="btn" data-go="products">Retour à la liste</a>`,
  },

  'products-empty': {
    node: '5:28591', title: 'Produits • Vide', nav: 'products',
    html: `
      <a class="back" data-go="products" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Produits • Vide</h1>
      <div class="card" style="width:316px;max-width:100%;height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Rien pour le moment</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)">
          <div class="fs24 b" style="width:48px;height:48px;flex:none;border-radius:12px;background:#fff;display:flex;align-items:center;justify-content:center;line-height:36px">0</div>
          <div style="display:flex;flex-direction:column;gap:6px;width:168px"><p class="small" style="line-height:22px">Liste vide</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--vert)"></i></div>
        </div>
        <p class="small" style="line-height:22px">Votre liste est vide. Les nouveaux éléments apparaîtront ici.</p>
        <p class="small" style="line-height:22px">Liste vide</p>
      </div>
      <a class="card" data-go="states-products" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="products">Retour à la liste</a>`,
  },

  'products-loading': {
    node: '5:28670', title: 'Produits • Chargement', nav: 'products',
    html: `
      <a class="back" data-go="products" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Produits • Chargement</h1>
      <div class="card" style="width:316px;max-width:100%;height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Chargement en cours</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)" role="img" aria-label="Chargement de la liste">
          <div style="display:flex;flex-direction:column;gap:8px;width:244px">
            <i class="skeleton" style="display:block;width:210px;height:8px;border-radius:4px;background-color:var(--bordure)"></i>
            <i class="skeleton" style="display:block;width:160px;height:8px;border-radius:4px;background-color:var(--bordure)"></i>
            <i class="skeleton" style="display:block;width:190px;height:8px;border-radius:4px;background-color:var(--bordure)"></i>
          </div>
        </div>
        <p class="small" style="line-height:22px">Nous préparons votre liste. Encore un instant.</p>
        <p class="small" style="line-height:22px">Chargement</p>
      </div>
      <a class="card" data-go="states-products" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="products">Retour à la liste</a>`,
  },

  'products-offline': {
    node: '5:28748', title: 'Produits • Hors connexion', nav: 'products',
    html: `
      <a class="back" data-go="products" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Produits • Hors connexion</h1>
      <div class="card" style="width:316px;max-width:100%;height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Hors connexion</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)">
          <div class="fs24 b" style="width:48px;height:48px;flex:none;border-radius:12px;background:var(--mangue);display:flex;align-items:center;justify-content:center;line-height:36px">2</div>
          <div style="display:flex;flex-direction:column;gap:6px;width:168px"><p class="small" style="line-height:22px">Actions en attente</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--vert)"></i></div>
        </div>
        <p class="small" style="line-height:22px">Pas de connexion, vos actions partiront dès le retour du réseau</p>
        <p class="small" style="line-height:22px">Hors connexion</p>
      </div>
      <a class="card" data-go="states-products" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="products">Retour à la liste</a>`,
  },

  'products-error': {
    node: '5:28827', title: 'Produits • Erreur', nav: 'products',
    html: `
      <a class="back" data-go="products" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Produits • Erreur</h1>
      <div class="card" style="width:316px;max-width:100%;height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Un souci est survenu</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)">
          <div class="fs24 b t-white" style="width:48px;height:48px;flex:none;border-radius:12px;background:var(--rouge);display:flex;align-items:center;justify-content:center;line-height:36px">!</div>
          <div style="display:flex;flex-direction:column;gap:6px;width:168px"><p class="small" style="line-height:22px">Liste indisponible</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--rouge)"></i></div>
        </div>
        <p class="small" style="line-height:22px">Impossible de charger la liste. Veuillez réessayer.</p>
        <a class="btn" data-go="products">Réessayer</a>
        <p class="small" style="line-height:22px">Erreur de chargement</p>
      </div>
      <a class="card" data-go="states-products" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="products">Réessayer</a>`,
  },

  /* Ventes — états */
  'states-sales': {
    node: '5:28908', title: 'Ventes • États', nav: 'account',
    html: `
      <a class="back" data-go="sales" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Ventes • États</h1>
      <a class="card" data-go="sales-empty" style="padding:16px"><p class="p">Vide</p></a>
      <a class="card" data-go="sales-loading" style="padding:16px"><p class="p">Chargement</p></a>
      <a class="card" data-go="sales-offline" style="padding:16px"><p class="p">Hors connexion</p></a>
      <a class="card" data-go="sales-error" style="padding:16px"><p class="p">Erreur</p></a>`,
    actions: `<a class="btn" data-go="sales">Retour à la liste</a>`,
  },

  'sales-empty': {
    node: '5:28983', title: 'Ventes • Vide', nav: 'account',
    html: `
      <a class="back" data-go="sales" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Ventes • Vide</h1>
      <div class="card" style="width:316px;max-width:100%;height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Rien pour le moment</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)">
          <div class="fs24 b" style="width:48px;height:48px;flex:none;border-radius:12px;background:#fff;display:flex;align-items:center;justify-content:center;line-height:36px">0</div>
          <div style="display:flex;flex-direction:column;gap:6px;width:168px"><p class="small" style="line-height:22px">Liste vide</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--vert)"></i></div>
        </div>
        <p class="small" style="line-height:22px">Votre liste est vide. Les nouveaux éléments apparaîtront ici.</p>
        <p class="small" style="line-height:22px">Liste vide</p>
      </div>
      <a class="card" data-go="states-sales" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="sales">Retour à la liste</a>`,
  },

  'sales-loading': {
    node: '5:29062', title: 'Ventes • Chargement', nav: 'account',
    html: `
      <a class="back" data-go="sales" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Ventes • Chargement</h1>
      <div class="card" style="width:316px;max-width:100%;height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Chargement en cours</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)" role="img" aria-label="Chargement de la liste">
          <div style="display:flex;flex-direction:column;gap:8px;width:244px">
            <i class="skeleton" style="display:block;width:210px;height:8px;border-radius:4px;background-color:var(--bordure)"></i>
            <i class="skeleton" style="display:block;width:160px;height:8px;border-radius:4px;background-color:var(--bordure)"></i>
            <i class="skeleton" style="display:block;width:190px;height:8px;border-radius:4px;background-color:var(--bordure)"></i>
          </div>
        </div>
        <p class="small" style="line-height:22px">Nous préparons votre liste. Encore un instant.</p>
        <p class="small" style="line-height:22px">Chargement</p>
      </div>
      <a class="card" data-go="states-sales" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="sales">Retour à la liste</a>`,
  },

  'sales-offline': {
    node: '5:29140', title: 'Ventes • Hors connexion', nav: 'account',
    html: `
      <a class="back" data-go="sales" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Ventes • Hors connexion</h1>
      <div class="card" style="width:316px;max-width:100%;height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Hors connexion</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)">
          <div class="fs24 b" style="width:48px;height:48px;flex:none;border-radius:12px;background:var(--mangue);display:flex;align-items:center;justify-content:center;line-height:36px">2</div>
          <div style="display:flex;flex-direction:column;gap:6px;width:168px"><p class="small" style="line-height:22px">Actions en attente</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--vert)"></i></div>
        </div>
        <p class="small" style="line-height:22px">Pas de connexion, vos actions partiront dès le retour du réseau</p>
        <p class="small" style="line-height:22px">Hors connexion</p>
      </div>
      <a class="card" data-go="states-sales" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="sales">Retour à la liste</a>`,
  },

  'sales-error': {
    node: '5:29219', title: 'Ventes • Erreur', nav: 'account',
    html: `
      <a class="back" data-go="sales" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Ventes • Erreur</h1>
      <div class="card" style="width:316px;max-width:100%;height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Un souci est survenu</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)">
          <div class="fs24 b t-white" style="width:48px;height:48px;flex:none;border-radius:12px;background:var(--rouge);display:flex;align-items:center;justify-content:center;line-height:36px">!</div>
          <div style="display:flex;flex-direction:column;gap:6px;width:168px"><p class="small" style="line-height:22px">Liste indisponible</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--rouge)"></i></div>
        </div>
        <p class="small" style="line-height:22px">Impossible de charger la liste. Veuillez réessayer.</p>
        <a class="btn" data-go="sales">Réessayer</a>
        <p class="small" style="line-height:22px">Erreur de chargement</p>
      </div>
      <a class="card" data-go="states-sales" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="sales">Réessayer</a>`,
  },

  /* Versements — états */
  'states-payout': {
    node: '5:29300', title: 'Versements • États', nav: 'account',
    html: `
      <a class="back" data-go="payout" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Versements • États</h1>
      <a class="card" data-go="payout-empty" style="padding:16px"><p class="p">Vide</p></a>
      <a class="card" data-go="payout-loading" style="padding:16px"><p class="p">Chargement</p></a>
      <a class="card" data-go="payout-offline" style="padding:16px"><p class="p">Hors connexion</p></a>
      <a class="card" data-go="payout-error" style="padding:16px"><p class="p">Erreur</p></a>`,
    actions: `<a class="btn" data-go="payout">Retour à la liste</a>`,
  },

  'payout-empty': {
    node: '5:29375', title: 'Versements • Vide', nav: 'account',
    html: `
      <a class="back" data-go="payout" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Versements • Vide</h1>
      <div class="card" style="width:316px;max-width:100%;height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Rien pour le moment</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)">
          <div class="fs24 b" style="width:48px;height:48px;flex:none;border-radius:12px;background:#fff;display:flex;align-items:center;justify-content:center;line-height:36px">0</div>
          <div style="display:flex;flex-direction:column;gap:6px;width:168px"><p class="small" style="line-height:22px">Liste vide</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--vert)"></i></div>
        </div>
        <p class="small" style="line-height:22px">Votre liste est vide. Les nouveaux éléments apparaîtront ici.</p>
        <p class="small" style="line-height:22px">Liste vide</p>
      </div>
      <a class="card" data-go="states-payout" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="payout">Retour à la liste</a>`,
  },

  'payout-loading': {
    node: '5:29454', title: 'Versements • Chargement', nav: 'account',
    html: `
      <a class="back" data-go="payout" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Versements • Chargement</h1>
      <div class="card" style="width:316px;max-width:100%;height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Chargement en cours</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)" role="img" aria-label="Chargement de la liste">
          <div style="display:flex;flex-direction:column;gap:8px;width:244px">
            <i class="skeleton" style="display:block;width:210px;height:8px;border-radius:4px;background-color:var(--bordure)"></i>
            <i class="skeleton" style="display:block;width:160px;height:8px;border-radius:4px;background-color:var(--bordure)"></i>
            <i class="skeleton" style="display:block;width:190px;height:8px;border-radius:4px;background-color:var(--bordure)"></i>
          </div>
        </div>
        <p class="small" style="line-height:22px">Nous préparons votre liste. Encore un instant.</p>
        <p class="small" style="line-height:22px">Chargement</p>
      </div>
      <a class="card" data-go="states-payout" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="payout">Retour à la liste</a>`,
  },

  'payout-offline': {
    node: '5:29532', title: 'Versements • Hors connexion', nav: 'account',
    html: `
      <a class="back" data-go="payout" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Versements • Hors connexion</h1>
      <div class="card" style="width:316px;max-width:100%;height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Hors connexion</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)">
          <div class="fs24 b" style="width:48px;height:48px;flex:none;border-radius:12px;background:var(--mangue);display:flex;align-items:center;justify-content:center;line-height:36px">2</div>
          <div style="display:flex;flex-direction:column;gap:6px;width:168px"><p class="small" style="line-height:22px">Actions en attente</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--vert)"></i></div>
        </div>
        <p class="small" style="line-height:22px">Pas de connexion, vos actions partiront dès le retour du réseau</p>
        <p class="small" style="line-height:22px">Hors connexion</p>
      </div>
      <a class="card" data-go="states-payout" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="payout">Retour à la liste</a>`,
  },

  'payout-error': {
    node: '5:29611', title: 'Versements • Erreur', nav: 'account',
    html: `
      <a class="back" data-go="payout" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Versements • Erreur</h1>
      <div class="card" style="width:316px;max-width:100%;height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Un souci est survenu</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)">
          <div class="fs24 b t-white" style="width:48px;height:48px;flex:none;border-radius:12px;background:var(--rouge);display:flex;align-items:center;justify-content:center;line-height:36px">!</div>
          <div style="display:flex;flex-direction:column;gap:6px;width:168px"><p class="small" style="line-height:22px">Liste indisponible</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--rouge)"></i></div>
        </div>
        <p class="small" style="line-height:22px">Impossible de charger la liste. Veuillez réessayer.</p>
        <a class="btn" data-go="payout">Réessayer</a>
        <p class="small" style="line-height:22px">Erreur de chargement</p>
      </div>
      <a class="card" data-go="states-payout" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="payout">Réessayer</a>`,
  },

  /* Employés — états */
  'states-employees': {
    node: '5:29692', title: 'Employés • États', nav: 'account',
    html: `
      <a class="back" data-go="employees" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Employés • États</h1>
      <a class="card" data-go="employees-empty" style="padding:16px"><p class="p">Vide</p></a>
      <a class="card" data-go="employees-loading" style="padding:16px"><p class="p">Chargement</p></a>
      <a class="card" data-go="employees-offline" style="padding:16px"><p class="p">Hors connexion</p></a>
      <a class="card" data-go="employees-error" style="padding:16px"><p class="p">Erreur</p></a>`,
    actions: `<a class="btn" data-go="employees">Retour à la liste</a>`,
  },

  'employees-empty': {
    node: '5:29767', title: 'Employés • Vide', nav: 'account',
    html: `
      <a class="back" data-go="employees" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Employés • Vide</h1>
      <div class="card" style="width:316px;max-width:100%;height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Rien pour le moment</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)">
          <div class="fs24 b" style="width:48px;height:48px;flex:none;border-radius:12px;background:#fff;display:flex;align-items:center;justify-content:center;line-height:36px">0</div>
          <div style="display:flex;flex-direction:column;gap:6px;width:168px"><p class="small" style="line-height:22px">Liste vide</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--vert)"></i></div>
        </div>
        <p class="small" style="line-height:22px">Votre liste est vide. Les nouveaux éléments apparaîtront ici.</p>
        <p class="small" style="line-height:22px">Liste vide</p>
      </div>
      <a class="card" data-go="states-employees" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="employees">Retour à la liste</a>`,
  },

  'employees-loading': {
    node: '5:29846', title: 'Employés • Chargement', nav: 'account',
    html: `
      <a class="back" data-go="employees" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Employés • Chargement</h1>
      <div class="card" style="width:316px;max-width:100%;height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Chargement en cours</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)" role="img" aria-label="Chargement de la liste">
          <div style="display:flex;flex-direction:column;gap:8px;width:244px">
            <i class="skeleton" style="display:block;width:210px;height:8px;border-radius:4px;background-color:var(--bordure)"></i>
            <i class="skeleton" style="display:block;width:160px;height:8px;border-radius:4px;background-color:var(--bordure)"></i>
            <i class="skeleton" style="display:block;width:190px;height:8px;border-radius:4px;background-color:var(--bordure)"></i>
          </div>
        </div>
        <p class="small" style="line-height:22px">Nous préparons votre liste. Encore un instant.</p>
        <p class="small" style="line-height:22px">Chargement</p>
      </div>
      <a class="card" data-go="states-employees" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="employees">Retour à la liste</a>`,
  },

  'employees-offline': {
    node: '5:29924', title: 'Employés • Hors connexion', nav: 'account',
    html: `
      <a class="back" data-go="employees" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Employés • Hors connexion</h1>
      <div class="card" style="width:316px;max-width:100%;height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Hors connexion</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)">
          <div class="fs24 b" style="width:48px;height:48px;flex:none;border-radius:12px;background:var(--mangue);display:flex;align-items:center;justify-content:center;line-height:36px">2</div>
          <div style="display:flex;flex-direction:column;gap:6px;width:168px"><p class="small" style="line-height:22px">Actions en attente</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--vert)"></i></div>
        </div>
        <p class="small" style="line-height:22px">Pas de connexion, vos actions partiront dès le retour du réseau</p>
        <p class="small" style="line-height:22px">Hors connexion</p>
      </div>
      <a class="card" data-go="states-employees" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="employees">Retour à la liste</a>`,
  },

  'employees-error': {
    node: '5:30003', title: 'Employés • Erreur', nav: 'account',
    html: `
      <a class="back" data-go="employees" style="gap:8px;font-size:16px"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour à la liste</a>
      <h1 class="h1">Employés • Erreur</h1>
      <div class="card" style="width:316px;max-width:100%;height:340px;padding:20px;gap:12px">
        <p class="h2" style="line-height:28px">Un souci est survenu</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale)">
          <div class="fs24 b t-white" style="width:48px;height:48px;flex:none;border-radius:12px;background:var(--rouge);display:flex;align-items:center;justify-content:center;line-height:36px">!</div>
          <div style="display:flex;flex-direction:column;gap:6px;width:168px"><p class="small" style="line-height:22px">Liste indisponible</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--rouge)"></i></div>
        </div>
        <p class="small" style="line-height:22px">Impossible de charger la liste. Veuillez réessayer.</p>
        <a class="btn" data-go="employees">Réessayer</a>
        <p class="small" style="line-height:22px">Erreur de chargement</p>
      </div>
      <a class="card" data-go="states-employees" style="padding:16px"><p class="p">Tous les états de cette liste</p></a>`,
    actions: `<a class="btn" data-go="employees">Réessayer</a>`,
  },
});
