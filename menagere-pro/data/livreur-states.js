/* 05 · Livreur — états des listes */
MP.add('livreur', {
  /* Ma tournée */
  'states-tour': {
    node: '5:17912', title: 'Ma tournée', back: { go: '14-tour', label: 'Retour' }, nav: 'tour',
    html: `
      <p class="fs18" style="line-height:1.4">Contexte : Ma tournée</p>
      <p class="fs18" style="line-height:1.4">Choisir une situation simulée. Chaque vue revient à cette liste.</p>
      <a class="btn secondary" data-go="state-tour-empty">Vide</a>
      <a class="btn secondary" data-go="state-tour-loading">Chargement</a>
      <a class="btn secondary" data-go="state-tour-offline">Hors connexion</a>
      <a class="btn secondary" data-go="state-tour-error">Erreur</a>`,
    actions: `<a class="btn" data-go="14-tour">Retour à la liste</a>`,
  },
  'state-tour-empty': {
    node: '5:17976', title: 'Ma tournée', back: { go: '14-tour', label: 'Retour' }, nav: 'tour',
    html: `
      <p class="fs18" style="line-height:1.4">Contexte : Ma tournée</p>
      <div class="card" style="width:316px;min-height:340px;padding:20px;border-radius:16px">
        <p class="h2" style="line-height:28px">Aucun élément</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale);overflow:hidden"><span style="width:48px;height:48px;flex:none;border-radius:12px;background:#fff;color:var(--nuit);display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;line-height:36px">0</span><div class="stack" style="gap:6px;width:168px"><p class="small" style="line-height:22px">Liste vide</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--vert)"></i></div></div>
        <p class="small" style="line-height:22px">La liste est vide. Reviens au prochain créneau.</p>
        <p class="small" style="line-height:22px">Liste vide</p>
      </div>
      <p class="fs18" style="line-height:1.4">Aucun élément dans ma tournée. Vérifie le créneau assigné ou contacte l’aide.</p>`,
    actions: `<a class="btn" data-go="14-tour">Retour à la liste</a>`,
  },
  'state-tour-loading': {
    node: '5:18042', title: 'Ma tournée', back: { go: '14-tour', label: 'Retour' }, nav: 'tour',
    html: `
      <p class="fs18" style="line-height:1.4">Contexte : Ma tournée</p>
      <div class="card" style="width:316px;min-height:340px;padding:20px;border-radius:16px">
        <p class="h2" style="line-height:28px">Chargement en cours</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale);overflow:hidden" aria-label="Chargement">
          <div class="stack" style="gap:8px;width:244px">
            <i style="display:block;width:210px;height:8px;border-radius:4px;background:var(--bordure)"></i>
            <i style="display:block;width:160px;height:8px;border-radius:4px;background:var(--bordure)"></i>
            <i style="display:block;width:190px;height:8px;border-radius:4px;background:var(--bordure)"></i>
          </div>
        </div>
        <p class="small" style="line-height:22px">Nous préparons ta liste. Encore un instant.</p>
        <p class="small" style="line-height:22px">Chargement</p>
      </div>
      <p class="fs18" style="line-height:1.4">Chargement : ma tournée. Revenir à la liste exemple ci-dessous.</p>`,
    actions: `<a class="btn" data-go="14-tour">Retour à la liste</a>`,
  },
  'state-tour-offline': {
    node: '5:18107', title: 'Ma tournée', back: { go: '14-tour', label: 'Retour' }, nav: 'tour',
    html: `
      <p class="fs18" style="line-height:1.4">Contexte : Ma tournée</p>
      <div class="card" style="width:316px;min-height:340px;padding:20px;border-radius:16px">
        <p class="h2" style="line-height:28px">Hors connexion</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale);overflow:hidden"><span style="width:48px;height:48px;flex:none;border-radius:12px;background:var(--mangue);color:var(--nuit);display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;line-height:36px">2</span><div class="stack" style="gap:6px;width:168px"><p class="small" style="line-height:22px">Actions en attente</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--vert)"></i></div></div>
        <p class="small" style="line-height:22px">Hors connexion. Se reconnecter avant toute nouvelle action.</p>
        <p class="small" style="line-height:22px">Hors connexion</p>
      </div>
      <p class="fs18" style="line-height:1.4">Garder colis et justificatifs. Rétablir le réseau, puis réessayer cette liste.</p>`,
    actions: `<a class="btn" data-go="14-tour">Réessayer</a>`,
  },
  'state-tour-error': {
    node: '5:18173', title: 'Ma tournée', back: { go: '14-tour', label: 'Retour' }, nav: 'tour',
    html: `
      <p class="fs18" style="line-height:1.4">Contexte : Ma tournée</p>
      <div class="card" style="width:316px;min-height:340px;padding:20px;border-radius:16px">
        <p class="h2" style="line-height:28px">Un souci est survenu</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale);overflow:hidden"><span style="width:48px;height:48px;flex:none;border-radius:12px;background:var(--rouge);color:#fff;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;line-height:36px">!</span><div class="stack" style="gap:6px;width:168px"><p class="small" style="line-height:22px">Liste indisponible</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--rouge)"></i></div></div>
        <p class="small" style="line-height:22px">Impossible de charger la liste. Réessaie dans un instant.</p>
        <a class="btn" data-go="14-tour">Réessayer</a>
        <p class="small" style="line-height:22px">Erreur de chargement</p>
      </div>
      <p class="fs18" style="line-height:1.4">Réessayer. Si le problème persiste, contacter l’assistance terrain.</p>`,
    actions: `<a class="btn" data-go="14-tour">Réessayer</a>`,
  },
  /* Colis du grossiste */
  'states-parcels': {
    node: '5:18241', title: 'Colis du grossiste', back: { go: '16-collect', label: 'Retour' }, nav: 'tour',
    html: `
      <p class="fs18" style="line-height:1.4">Contexte : Colis du grossiste</p>
      <p class="fs18" style="line-height:1.4">Choisir une situation simulée. Chaque vue revient à cette liste.</p>
      <a class="btn secondary" data-go="state-parcels-empty">Vide</a>
      <a class="btn secondary" data-go="state-parcels-loading">Chargement</a>
      <a class="btn secondary" data-go="state-parcels-offline">Hors connexion</a>
      <a class="btn secondary" data-go="state-parcels-error">Erreur</a>`,
    actions: `<a class="btn" data-go="16-collect">Retour à la liste</a>`,
  },
  'state-parcels-empty': {
    node: '5:18305', title: 'Colis du grossiste', back: { go: '16-collect', label: 'Retour' }, nav: 'tour',
    html: `
      <p class="fs18" style="line-height:1.4">Contexte : Colis du grossiste</p>
      <div class="card" style="width:316px;min-height:340px;padding:20px;border-radius:16px">
        <p class="h2" style="line-height:28px">Aucun élément</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale);overflow:hidden"><span style="width:48px;height:48px;flex:none;border-radius:12px;background:#fff;color:var(--nuit);display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;line-height:36px">0</span><div class="stack" style="gap:6px;width:168px"><p class="small" style="line-height:22px">Liste vide</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--vert)"></i></div></div>
        <p class="small" style="line-height:22px">La liste est vide. Reviens au prochain créneau.</p>
        <p class="small" style="line-height:22px">Liste vide</p>
      </div>
      <p class="fs18" style="line-height:1.4">Aucun élément dans colis du grossiste. Vérifie le créneau assigné ou contacte l’aide.</p>`,
    actions: `<a class="btn" data-go="16-collect">Retour à la liste</a>`,
  },
  'state-parcels-loading': {
    node: '5:18371', title: 'Colis du grossiste', back: { go: '16-collect', label: 'Retour' }, nav: 'tour',
    html: `
      <p class="fs18" style="line-height:1.4">Contexte : Colis du grossiste</p>
      <div class="card" style="width:316px;min-height:340px;padding:20px;border-radius:16px">
        <p class="h2" style="line-height:28px">Chargement en cours</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale);overflow:hidden" aria-label="Chargement">
          <div class="stack" style="gap:8px;width:244px">
            <i style="display:block;width:210px;height:8px;border-radius:4px;background:var(--bordure)"></i>
            <i style="display:block;width:160px;height:8px;border-radius:4px;background:var(--bordure)"></i>
            <i style="display:block;width:190px;height:8px;border-radius:4px;background:var(--bordure)"></i>
          </div>
        </div>
        <p class="small" style="line-height:22px">Nous préparons ta liste. Encore un instant.</p>
        <p class="small" style="line-height:22px">Chargement</p>
      </div>
      <p class="fs18" style="line-height:1.4">Chargement : colis du grossiste. Revenir à la liste exemple ci-dessous.</p>`,
    actions: `<a class="btn" data-go="16-collect">Retour à la liste</a>`,
  },
  'state-parcels-offline': {
    node: '5:18436', title: 'Colis du grossiste', back: { go: '16-collect', label: 'Retour' }, nav: 'tour',
    html: `
      <p class="fs18" style="line-height:1.4">Contexte : Colis du grossiste</p>
      <div class="card" style="width:316px;min-height:340px;padding:20px;border-radius:16px">
        <p class="h2" style="line-height:28px">Hors connexion</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale);overflow:hidden"><span style="width:48px;height:48px;flex:none;border-radius:12px;background:var(--mangue);color:var(--nuit);display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;line-height:36px">2</span><div class="stack" style="gap:6px;width:168px"><p class="small" style="line-height:22px">Actions en attente</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--vert)"></i></div></div>
        <p class="small" style="line-height:22px">Hors connexion. Se reconnecter avant toute nouvelle action.</p>
        <p class="small" style="line-height:22px">Hors connexion</p>
      </div>
      <p class="fs18" style="line-height:1.4">Garder colis et justificatifs. Rétablir le réseau, puis réessayer cette liste.</p>`,
    actions: `<a class="btn" data-go="16-collect">Réessayer</a>`,
  },
  'state-parcels-error': {
    node: '5:18502', title: 'Colis du grossiste', back: { go: '16-collect', label: 'Retour' }, nav: 'tour',
    html: `
      <p class="fs18" style="line-height:1.4">Contexte : Colis du grossiste</p>
      <div class="card" style="width:316px;min-height:340px;padding:20px;border-radius:16px">
        <p class="h2" style="line-height:28px">Un souci est survenu</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale);overflow:hidden"><span style="width:48px;height:48px;flex:none;border-radius:12px;background:var(--rouge);color:#fff;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;line-height:36px">!</span><div class="stack" style="gap:6px;width:168px"><p class="small" style="line-height:22px">Liste indisponible</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--rouge)"></i></div></div>
        <p class="small" style="line-height:22px">Impossible de charger la liste. Réessaie dans un instant.</p>
        <a class="btn" data-go="16-collect">Réessayer</a>
        <p class="small" style="line-height:22px">Erreur de chargement</p>
      </div>
      <p class="fs18" style="line-height:1.4">Réessayer. Si le problème persiste, contacter l’assistance terrain.</p>`,
    actions: `<a class="btn" data-go="16-collect">Réessayer</a>`,
  },
  /* Colis de la boutique */
  'states-retail': {
    node: '5:18570', title: 'Colis de la boutique', back: { go: '16-retail', label: 'Retour' }, nav: 'tour',
    html: `
      <p class="fs18" style="line-height:1.4">Contexte : Colis de la boutique</p>
      <p class="fs18" style="line-height:1.4">Choisir une situation simulée. Chaque vue revient à cette liste.</p>
      <a class="btn secondary" data-go="state-retail-empty">Vide</a>
      <a class="btn secondary" data-go="state-retail-loading">Chargement</a>
      <a class="btn secondary" data-go="state-retail-offline">Hors connexion</a>
      <a class="btn secondary" data-go="state-retail-error">Erreur</a>`,
    actions: `<a class="btn" data-go="16-retail">Retour à la liste</a>`,
  },
  'state-retail-empty': {
    node: '5:18634', title: 'Colis de la boutique', back: { go: '16-retail', label: 'Retour' }, nav: 'tour',
    html: `
      <p class="fs18" style="line-height:1.4">Contexte : Colis de la boutique</p>
      <div class="card" style="width:316px;min-height:340px;padding:20px;border-radius:16px">
        <p class="h2" style="line-height:28px">Aucun élément</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale);overflow:hidden"><span style="width:48px;height:48px;flex:none;border-radius:12px;background:#fff;color:var(--nuit);display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;line-height:36px">0</span><div class="stack" style="gap:6px;width:168px"><p class="small" style="line-height:22px">Liste vide</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--vert)"></i></div></div>
        <p class="small" style="line-height:22px">La liste est vide. Reviens au prochain créneau.</p>
        <p class="small" style="line-height:22px">Liste vide</p>
      </div>
      <p class="fs18" style="line-height:1.4">Aucun élément dans colis de la boutique. Vérifie le créneau assigné ou contacte l’aide.</p>`,
    actions: `<a class="btn" data-go="16-retail">Retour à la liste</a>`,
  },
  'state-retail-loading': {
    node: '5:18700', title: 'Colis de la boutique', back: { go: '16-retail', label: 'Retour' }, nav: 'tour',
    html: `
      <p class="fs18" style="line-height:1.4">Contexte : Colis de la boutique</p>
      <div class="card" style="width:316px;min-height:340px;padding:20px;border-radius:16px">
        <p class="h2" style="line-height:28px">Chargement en cours</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale);overflow:hidden" aria-label="Chargement">
          <div class="stack" style="gap:8px;width:244px">
            <i style="display:block;width:210px;height:8px;border-radius:4px;background:var(--bordure)"></i>
            <i style="display:block;width:160px;height:8px;border-radius:4px;background:var(--bordure)"></i>
            <i style="display:block;width:190px;height:8px;border-radius:4px;background:var(--bordure)"></i>
          </div>
        </div>
        <p class="small" style="line-height:22px">Nous préparons ta liste. Encore un instant.</p>
        <p class="small" style="line-height:22px">Chargement</p>
      </div>
      <p class="fs18" style="line-height:1.4">Chargement : colis de la boutique. Revenir à la liste exemple ci-dessous.</p>`,
    actions: `<a class="btn" data-go="16-retail">Retour à la liste</a>`,
  },
  'state-retail-offline': {
    node: '5:18765', title: 'Colis de la boutique', back: { go: '16-retail', label: 'Retour' }, nav: 'tour',
    html: `
      <p class="fs18" style="line-height:1.4">Contexte : Colis de la boutique</p>
      <div class="card" style="width:316px;min-height:340px;padding:20px;border-radius:16px">
        <p class="h2" style="line-height:28px">Hors connexion</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale);overflow:hidden"><span style="width:48px;height:48px;flex:none;border-radius:12px;background:var(--mangue);color:var(--nuit);display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;line-height:36px">2</span><div class="stack" style="gap:6px;width:168px"><p class="small" style="line-height:22px">Actions en attente</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--vert)"></i></div></div>
        <p class="small" style="line-height:22px">Hors connexion. Se reconnecter avant toute nouvelle action.</p>
        <p class="small" style="line-height:22px">Hors connexion</p>
      </div>
      <p class="fs18" style="line-height:1.4">Garder colis et justificatifs. Rétablir le réseau, puis réessayer cette liste.</p>`,
    actions: `<a class="btn" data-go="16-retail">Réessayer</a>`,
  },
  'state-retail-error': {
    node: '5:18831', title: 'Colis de la boutique', back: { go: '16-retail', label: 'Retour' }, nav: 'tour',
    html: `
      <p class="fs18" style="line-height:1.4">Contexte : Colis de la boutique</p>
      <div class="card" style="width:316px;min-height:340px;padding:20px;border-radius:16px">
        <p class="h2" style="line-height:28px">Un souci est survenu</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale);overflow:hidden"><span style="width:48px;height:48px;flex:none;border-radius:12px;background:var(--rouge);color:#fff;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;line-height:36px">!</span><div class="stack" style="gap:6px;width:168px"><p class="small" style="line-height:22px">Liste indisponible</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--rouge)"></i></div></div>
        <p class="small" style="line-height:22px">Impossible de charger la liste. Réessaie dans un instant.</p>
        <a class="btn" data-go="16-retail">Réessayer</a>
        <p class="small" style="line-height:22px">Erreur de chargement</p>
      </div>
      <p class="fs18" style="line-height:1.4">Réessayer. Si le problème persiste, contacter l’assistance terrain.</p>`,
    actions: `<a class="btn" data-go="16-retail">Réessayer</a>`,
  },
  /* Gains du jour */
  'states-earnings': {
    node: '5:18899', title: 'Gains du jour', back: { go: '27-earnings', label: 'Retour' }, nav: 'earnings',
    html: `
      <p class="fs18" style="line-height:1.4">Contexte : Gains du jour</p>
      <p class="fs18" style="line-height:1.4">Choisir une situation simulée. Chaque vue revient à cette liste.</p>
      <a class="btn secondary" data-go="state-earnings-empty">Vide</a>
      <a class="btn secondary" data-go="state-earnings-loading">Chargement</a>
      <a class="btn secondary" data-go="state-earnings-offline">Hors connexion</a>
      <a class="btn secondary" data-go="state-earnings-error">Erreur</a>`,
    actions: `<a class="btn" data-go="27-earnings">Retour à la liste</a>`,
  },
  'state-earnings-empty': {
    node: '5:18963', title: 'Gains du jour', back: { go: '27-earnings', label: 'Retour' }, nav: 'earnings',
    html: `
      <p class="fs18" style="line-height:1.4">Contexte : Gains du jour</p>
      <div class="card" style="width:316px;min-height:340px;padding:20px;border-radius:16px">
        <p class="h2" style="line-height:28px">Aucun élément</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale);overflow:hidden"><span style="width:48px;height:48px;flex:none;border-radius:12px;background:#fff;color:var(--nuit);display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;line-height:36px">0</span><div class="stack" style="gap:6px;width:168px"><p class="small" style="line-height:22px">Liste vide</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--vert)"></i></div></div>
        <p class="small" style="line-height:22px">La liste est vide. Reviens au prochain créneau.</p>
        <p class="small" style="line-height:22px">Liste vide</p>
      </div>
      <p class="fs18" style="line-height:1.4">Aucun élément dans gains du jour. Vérifie le créneau assigné ou contacte l’aide.</p>`,
    actions: `<a class="btn" data-go="27-earnings">Retour à la liste</a>`,
  },
  'state-earnings-loading': {
    node: '5:19029', title: 'Gains du jour', back: { go: '27-earnings', label: 'Retour' }, nav: 'earnings',
    html: `
      <p class="fs18" style="line-height:1.4">Contexte : Gains du jour</p>
      <div class="card" style="width:316px;min-height:340px;padding:20px;border-radius:16px">
        <p class="h2" style="line-height:28px">Chargement en cours</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale);overflow:hidden" aria-label="Chargement">
          <div class="stack" style="gap:8px;width:244px">
            <i style="display:block;width:210px;height:8px;border-radius:4px;background:var(--bordure)"></i>
            <i style="display:block;width:160px;height:8px;border-radius:4px;background:var(--bordure)"></i>
            <i style="display:block;width:190px;height:8px;border-radius:4px;background:var(--bordure)"></i>
          </div>
        </div>
        <p class="small" style="line-height:22px">Nous préparons ta liste. Encore un instant.</p>
        <p class="small" style="line-height:22px">Chargement</p>
      </div>
      <p class="fs18" style="line-height:1.4">Chargement : gains du jour. Revenir à la liste exemple ci-dessous.</p>`,
    actions: `<a class="btn" data-go="27-earnings">Retour à la liste</a>`,
  },
  'state-earnings-offline': {
    node: '5:19094', title: 'Gains du jour', back: { go: '27-earnings', label: 'Retour' }, nav: 'earnings',
    html: `
      <p class="fs18" style="line-height:1.4">Contexte : Gains du jour</p>
      <div class="card" style="width:316px;min-height:340px;padding:20px;border-radius:16px">
        <p class="h2" style="line-height:28px">Hors connexion</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale);overflow:hidden"><span style="width:48px;height:48px;flex:none;border-radius:12px;background:var(--mangue);color:var(--nuit);display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;line-height:36px">2</span><div class="stack" style="gap:6px;width:168px"><p class="small" style="line-height:22px">Actions en attente</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--vert)"></i></div></div>
        <p class="small" style="line-height:22px">Hors connexion. Se reconnecter avant toute nouvelle action.</p>
        <p class="small" style="line-height:22px">Hors connexion</p>
      </div>
      <p class="fs18" style="line-height:1.4">Garder colis et justificatifs. Rétablir le réseau, puis réessayer cette liste.</p>`,
    actions: `<a class="btn" data-go="27-earnings">Réessayer</a>`,
  },
  'state-earnings-error': {
    node: '5:19160', title: 'Gains du jour', back: { go: '27-earnings', label: 'Retour' }, nav: 'earnings',
    html: `
      <p class="fs18" style="line-height:1.4">Contexte : Gains du jour</p>
      <div class="card" style="width:316px;min-height:340px;padding:20px;border-radius:16px">
        <p class="h2" style="line-height:28px">Un souci est survenu</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale);overflow:hidden"><span style="width:48px;height:48px;flex:none;border-radius:12px;background:var(--rouge);color:#fff;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;line-height:36px">!</span><div class="stack" style="gap:6px;width:168px"><p class="small" style="line-height:22px">Liste indisponible</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--rouge)"></i></div></div>
        <p class="small" style="line-height:22px">Impossible de charger la liste. Réessaie dans un instant.</p>
        <a class="btn" data-go="27-earnings">Réessayer</a>
        <p class="small" style="line-height:22px">Erreur de chargement</p>
      </div>
      <p class="fs18" style="line-height:1.4">Réessayer. Si le problème persiste, contacter l’assistance terrain.</p>`,
    actions: `<a class="btn" data-go="27-earnings">Réessayer</a>`,
  },
  /* Gains de la semaine */
  'states-week': {
    node: '5:19228', title: 'Gains de la semaine', back: { go: '28-week', label: 'Retour' }, nav: 'earnings',
    html: `
      <p class="fs18" style="line-height:1.4">Contexte : Gains de la semaine</p>
      <p class="fs18" style="line-height:1.4">Choisir une situation simulée. Chaque vue revient à cette liste.</p>
      <a class="btn secondary" data-go="state-week-empty">Vide</a>
      <a class="btn secondary" data-go="state-week-loading">Chargement</a>
      <a class="btn secondary" data-go="state-week-offline">Hors connexion</a>
      <a class="btn secondary" data-go="state-week-error">Erreur</a>`,
    actions: `<a class="btn" data-go="28-week">Retour à la liste</a>`,
  },
  'state-week-empty': {
    node: '5:19292', title: 'Gains de la semaine', back: { go: '28-week', label: 'Retour' }, nav: 'earnings',
    html: `
      <p class="fs18" style="line-height:1.4">Contexte : Gains de la semaine</p>
      <div class="card" style="width:316px;min-height:340px;padding:20px;border-radius:16px">
        <p class="h2" style="line-height:28px">Aucun élément</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale);overflow:hidden"><span style="width:48px;height:48px;flex:none;border-radius:12px;background:#fff;color:var(--nuit);display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;line-height:36px">0</span><div class="stack" style="gap:6px;width:168px"><p class="small" style="line-height:22px">Liste vide</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--vert)"></i></div></div>
        <p class="small" style="line-height:22px">La liste est vide. Reviens au prochain créneau.</p>
        <p class="small" style="line-height:22px">Liste vide</p>
      </div>
      <p class="fs18" style="line-height:1.4">Aucun élément dans gains de la semaine. Vérifie le créneau assigné ou contacte l’aide.</p>`,
    actions: `<a class="btn" data-go="28-week">Retour à la liste</a>`,
  },
  'state-week-loading': {
    node: '5:19358', title: 'Gains de la semaine', back: { go: '28-week', label: 'Retour' }, nav: 'earnings',
    html: `
      <p class="fs18" style="line-height:1.4">Contexte : Gains de la semaine</p>
      <div class="card" style="width:316px;min-height:340px;padding:20px;border-radius:16px">
        <p class="h2" style="line-height:28px">Chargement en cours</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale);overflow:hidden" aria-label="Chargement">
          <div class="stack" style="gap:8px;width:244px">
            <i style="display:block;width:210px;height:8px;border-radius:4px;background:var(--bordure)"></i>
            <i style="display:block;width:160px;height:8px;border-radius:4px;background:var(--bordure)"></i>
            <i style="display:block;width:190px;height:8px;border-radius:4px;background:var(--bordure)"></i>
          </div>
        </div>
        <p class="small" style="line-height:22px">Nous préparons ta liste. Encore un instant.</p>
        <p class="small" style="line-height:22px">Chargement</p>
      </div>
      <p class="fs18" style="line-height:1.4">Chargement : gains de la semaine. Revenir à la liste exemple ci-dessous.</p>`,
    actions: `<a class="btn" data-go="28-week">Retour à la liste</a>`,
  },
  'state-week-offline': {
    node: '5:19423', title: 'Gains de la semaine', back: { go: '28-week', label: 'Retour' }, nav: 'earnings',
    html: `
      <p class="fs18" style="line-height:1.4">Contexte : Gains de la semaine</p>
      <div class="card" style="width:316px;min-height:340px;padding:20px;border-radius:16px">
        <p class="h2" style="line-height:28px">Hors connexion</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale);overflow:hidden"><span style="width:48px;height:48px;flex:none;border-radius:12px;background:var(--mangue);color:var(--nuit);display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;line-height:36px">2</span><div class="stack" style="gap:6px;width:168px"><p class="small" style="line-height:22px">Actions en attente</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--vert)"></i></div></div>
        <p class="small" style="line-height:22px">Hors connexion. Se reconnecter avant toute nouvelle action.</p>
        <p class="small" style="line-height:22px">Hors connexion</p>
      </div>
      <p class="fs18" style="line-height:1.4">Garder colis et justificatifs. Rétablir le réseau, puis réessayer cette liste.</p>`,
    actions: `<a class="btn" data-go="28-week">Réessayer</a>`,
  },
  'state-week-error': {
    node: '5:19489', title: 'Gains de la semaine', back: { go: '28-week', label: 'Retour' }, nav: 'earnings',
    html: `
      <p class="fs18" style="line-height:1.4">Contexte : Gains de la semaine</p>
      <div class="card" style="width:316px;min-height:340px;padding:20px;border-radius:16px">
        <p class="h2" style="line-height:28px">Un souci est survenu</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale);overflow:hidden"><span style="width:48px;height:48px;flex:none;border-radius:12px;background:var(--rouge);color:#fff;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;line-height:36px">!</span><div class="stack" style="gap:6px;width:168px"><p class="small" style="line-height:22px">Liste indisponible</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--rouge)"></i></div></div>
        <p class="small" style="line-height:22px">Impossible de charger la liste. Réessaie dans un instant.</p>
        <a class="btn" data-go="28-week">Réessayer</a>
        <p class="small" style="line-height:22px">Erreur de chargement</p>
      </div>
      <p class="fs18" style="line-height:1.4">Réessayer. Si le problème persiste, contacter l’assistance terrain.</p>`,
    actions: `<a class="btn" data-go="28-week">Réessayer</a>`,
  },
  /* Historique de paie */
  'states-history': {
    node: '5:19557', title: 'Historique de paie', back: { go: '29-history', label: 'Retour' }, nav: 'earnings',
    html: `
      <p class="fs18" style="line-height:1.4">Contexte : Historique de paie</p>
      <p class="fs18" style="line-height:1.4">Choisir une situation simulée. Chaque vue revient à cette liste.</p>
      <a class="btn secondary" data-go="state-history-empty">Vide</a>
      <a class="btn secondary" data-go="state-history-loading">Chargement</a>
      <a class="btn secondary" data-go="state-history-offline">Hors connexion</a>
      <a class="btn secondary" data-go="state-history-error">Erreur</a>`,
    actions: `<a class="btn" data-go="29-history">Retour à la liste</a>`,
  },
  'state-history-empty': {
    node: '5:19621', title: 'Historique de paie', back: { go: '29-history', label: 'Retour' }, nav: 'earnings',
    html: `
      <p class="fs18" style="line-height:1.4">Contexte : Historique de paie</p>
      <div class="card" style="width:316px;min-height:340px;padding:20px;border-radius:16px">
        <p class="h2" style="line-height:28px">Aucun élément</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale);overflow:hidden"><span style="width:48px;height:48px;flex:none;border-radius:12px;background:#fff;color:var(--nuit);display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;line-height:36px">0</span><div class="stack" style="gap:6px;width:168px"><p class="small" style="line-height:22px">Liste vide</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--vert)"></i></div></div>
        <p class="small" style="line-height:22px">La liste est vide. Reviens au prochain créneau.</p>
        <p class="small" style="line-height:22px">Liste vide</p>
      </div>
      <p class="fs18" style="line-height:1.4">Aucun élément dans historique de paie. Vérifie le créneau assigné ou contacte l’aide.</p>`,
    actions: `<a class="btn" data-go="29-history">Retour à la liste</a>`,
  },
  'state-history-loading': {
    node: '5:19687', title: 'Historique de paie', back: { go: '29-history', label: 'Retour' }, nav: 'earnings',
    html: `
      <p class="fs18" style="line-height:1.4">Contexte : Historique de paie</p>
      <div class="card" style="width:316px;min-height:340px;padding:20px;border-radius:16px">
        <p class="h2" style="line-height:28px">Chargement en cours</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale);overflow:hidden" aria-label="Chargement">
          <div class="stack" style="gap:8px;width:244px">
            <i style="display:block;width:210px;height:8px;border-radius:4px;background:var(--bordure)"></i>
            <i style="display:block;width:160px;height:8px;border-radius:4px;background:var(--bordure)"></i>
            <i style="display:block;width:190px;height:8px;border-radius:4px;background:var(--bordure)"></i>
          </div>
        </div>
        <p class="small" style="line-height:22px">Nous préparons ta liste. Encore un instant.</p>
        <p class="small" style="line-height:22px">Chargement</p>
      </div>
      <p class="fs18" style="line-height:1.4">Chargement : historique de paie. Revenir à la liste exemple ci-dessous.</p>`,
    actions: `<a class="btn" data-go="29-history">Retour à la liste</a>`,
  },
  'state-history-offline': {
    node: '5:19752', title: 'Historique de paie', back: { go: '29-history', label: 'Retour' }, nav: 'earnings',
    html: `
      <p class="fs18" style="line-height:1.4">Contexte : Historique de paie</p>
      <div class="card" style="width:316px;min-height:340px;padding:20px;border-radius:16px">
        <p class="h2" style="line-height:28px">Hors connexion</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale);overflow:hidden"><span style="width:48px;height:48px;flex:none;border-radius:12px;background:var(--mangue);color:var(--nuit);display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;line-height:36px">2</span><div class="stack" style="gap:6px;width:168px"><p class="small" style="line-height:22px">Actions en attente</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--vert)"></i></div></div>
        <p class="small" style="line-height:22px">Hors connexion. Se reconnecter avant toute nouvelle action.</p>
        <p class="small" style="line-height:22px">Hors connexion</p>
      </div>
      <p class="fs18" style="line-height:1.4">Garder colis et justificatifs. Rétablir le réseau, puis réessayer cette liste.</p>`,
    actions: `<a class="btn" data-go="29-history">Réessayer</a>`,
  },
  'state-history-error': {
    node: '5:19818', title: 'Historique de paie', back: { go: '29-history', label: 'Retour' }, nav: 'earnings',
    html: `
      <p class="fs18" style="line-height:1.4">Contexte : Historique de paie</p>
      <div class="card" style="width:316px;min-height:340px;padding:20px;border-radius:16px">
        <p class="h2" style="line-height:28px">Un souci est survenu</p>
        <div class="row" style="width:100%;height:72px;padding:12px 16px;border-radius:12px;background:var(--vert-pale);overflow:hidden"><span style="width:48px;height:48px;flex:none;border-radius:12px;background:var(--rouge);color:#fff;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;line-height:36px">!</span><div class="stack" style="gap:6px;width:168px"><p class="small" style="line-height:22px">Liste indisponible</p><i style="display:block;width:140px;height:5px;border-radius:2px;background:var(--rouge)"></i></div></div>
        <p class="small" style="line-height:22px">Impossible de charger la liste. Réessaie dans un instant.</p>
        <a class="btn" data-go="29-history">Réessayer</a>
        <p class="small" style="line-height:22px">Erreur de chargement</p>
      </div>
      <p class="fs18" style="line-height:1.4">Réessayer. Si le problème persiste, contacter l’assistance terrain.</p>`,
    actions: `<a class="btn" data-go="29-history">Réessayer</a>`,
  },
});
