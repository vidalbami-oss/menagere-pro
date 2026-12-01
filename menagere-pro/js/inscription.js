/* Inscriptions par profil : #/inscription/<menage|boutiquier|grossiste|preparateur|livreur>
   Un assistant par profil (étapes + validation + envoi du dossier), même mise en page :
     en-tête photo (reçue de l'accueil par élément partagé) · barre d'étapes · étape courante · bouton d'action
   État : champs texte en sessionStorage (mp.ins.<profil>), fichiers en mémoire (aperçu local, rien n'est envoyé).
   Historique : chaque étape ajoute une entrée → le bouton retour du téléphone revient à l'étape précédente.
   Parcours :
     Ménage      nom, prénom, e-mail, ville, téléphone → code OTP par SMS → accès direct (sans mot de passe) ;
                 vérification facultative ensuite (js/profil.js : photo, zone de localisation)
     Grossiste   confirmation → entreprise + localisation → documents (registre du commerce facultatif) → récap → dossier soumis
     Boutiquier  boutique + photo → articles (photo, nom, prix) → récap → dossier soumis
     Préparateur informations → pièces → récap → dossier à l'étude
     Livreur     informations → vidéo de la moto + documents → récap → dossier soumis
   Code (Ménage) : par SMS/WhatsApp ou par e-mail, envoyé et vérifié par le HQ (MP_CONFIG.otp, sinon le HQ relié :
   /api/otp/send et /api/otp/verify, en-tête X-App-Key). Aucun code n'est jamais tiré ni validé sur le téléphone.
   Connexion avec Google (MP_CONFIG.google.clientId, version web) : adresse vérifiée par le HQ, pas de code à saisir. */
(function () {
  const MP = window.MP;
  const reduce = () => !!(MP.motion && MP.motion.reduce);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fcfa = (n) => Number(n || 0).toLocaleString('fr-FR').replace(/ | /g, ' ') + ' F';
  const COMMUNES = ['Abobo', 'Adjamé', 'Attécoubé', 'Bingerville', 'Cocody', 'Koumassi', 'Marcory', 'Plateau', 'Port-Bouët', 'Songon', 'Treichville', 'Yopougon'];
  const MARCHES = ['Marché de Cocody', 'Marché de Gbossimé', 'Marché d’Adjamé', 'Marché de Treichville', 'Marché de Yopougon', 'Marché d’Abobo', 'Marché de Marcory'];

  const ICON = {
    back: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    cam: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.3l1.2-1.8A1.5 1.5 0 0 1 10.2 3.5h3.6a1.5 1.5 0 0 1 1.2.7L16.2 6h1.3A2.5 2.5 0 0 1 20 8.5v8a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="12" cy="12.3" r="3.4" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    video: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><rect x="3" y="6" width="13" height="12" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m16 10.5 5-3v9l-5-3z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    doc: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M7 3h7l5 5v13H7z M14 3v5h5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    file: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 7a2 2 0 0 1 2-2h4l2 2h6a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    pin: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="9.5" r="2.5" fill="currentColor"/></svg>',
    eye: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
  };

  /* ---------- Définition des parcours ---------- */
  const FLOWS = {
    menage: { title: 'Inscription Ménage', lead: 'Deux étapes, sans mot de passe.', steps: ['identite', 'otp'] },
    grossiste: { title: 'Inscription Grossiste', lead: 'Ton dossier est vérifié par notre équipe.', steps: ['confirmer', 'entreprise', 'otp', 'documents', 'kyc', 'recap'] },
    boutiquier: { title: 'Inscription Boutiquier', lead: 'Ta boutique, tes articles, tes prix.', steps: ['boutique', 'otp', 'articles', 'kyc', 'recap'] },
    preparateur: { title: 'Inscription Préparateur', lead: 'Envoie ton dossier, on l’étudie.', steps: ['infos', 'otp', 'pieces', 'kyc', 'recap'] },
    livreur: { title: 'Inscription Livreur', lead: 'Filme ta moto et envoie tes papiers.', steps: ['infos', 'otp', 'moto', 'kyc', 'recap'] },
  };
  const VILLES = ['Abidjan', 'Bouaké', 'Yamoussoukro', 'San-Pédro', 'Daloa', 'Korhogo', 'Man', 'Grand-Bassam', 'Gagnoa', 'Abengourou', 'Autre ville'];
  const STEP_NAMES = { identite: 'Toi', otp: 'Code', confirmer: 'Profil', entreprise: 'Entreprise', documents: 'Documents', recap: 'Envoi', boutique: 'Boutique', articles: 'Articles', infos: 'Informations', pieces: 'Pièces', moto: 'Moto', kyc: 'Identité' };

  let S = null; // état courant : { id, step, data, files, otp, root }

  // données d'identité sensibles : gardées en mémoire le temps du formulaire, envoyées au HQ, jamais stockées sur le téléphone
  const SENSIBLE = ['pieceNum', 'naissance', 'nationalite', 'expiration', 'ppe', 'ppeFonction', 'fonds'];
  const strip = (o) => Object.fromEntries(Object.entries(o || {}).filter(([k]) => !SENSIBLE.includes(k)));
  const load = (id) => { try { return JSON.parse(sessionStorage.getItem('mp.ins.' + id)) || {}; } catch (_) { return {}; } };
  const save = () => { try { sessionStorage.setItem('mp.ins.' + S.id, JSON.stringify(strip(S.data))); } catch (_) {} };

  /* ---------- Petits composants ---------- */
  const v = (k) => esc(S.data[k] == null ? '' : S.data[k]);
  function input(k, label, o = {}) {
    const opt = o.optional ? ' <span class="ins-opt">facultatif</span>' : '';
    const pre = o.prefix ? `<span class="ins-prefix">${o.prefix}</span>` : '';
    return `<div class="ins-field${o.prefix ? ' has-prefix' : ''}" data-f="${k}"><label for="ins-${k}">${label}${opt}</label>
      <div class="ins-in">${pre}<input id="ins-${k}" class="input" name="${k}" value="${v(k)}" ${o.type ? `type="${o.type}"` : ''} ${o.mode ? `inputmode="${o.mode}"` : ''} ${o.ac ? `autocomplete="${o.ac}"` : ''} ${o.list ? `list="${o.list}"` : ''} ${o.ph ? `placeholder="${esc(o.ph)}"` : ''}></div>
      <p class="ins-err" aria-live="polite"></p></div>`;
  }
  function select(k, label, options, o = {}) {
    return `<div class="ins-field" data-f="${k}"><label for="ins-${k}">${label}${o.optional ? ' <span class="ins-opt">facultatif</span>' : ''}</label>
      <select id="ins-${k}" class="input" name="${k}"><option value="">Choisir…</option>${options.map((x) => `<option${S.data[k] === x ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select>
      <p class="ins-err" aria-live="polite"></p></div>`;
  }
  function chips(k, label, options) {
    return `<div class="ins-field" data-f="${k}"><span class="ins-label">${label}</span><div class="ins-chips" role="radiogroup" aria-label="${esc(label)}">
      ${options.map((x) => `<button type="button" class="ins-chip${S.data[k] === x ? ' on' : ''}" role="radio" aria-checked="${S.data[k] === x}" data-chip="${k}" data-val="${esc(x)}">${esc(x)}</button>`).join('')}</div>
      <p class="ins-err" aria-live="polite"></p></div>`;
  }
  /* téléversement : photo (appareil photo ou galerie), document (image ou PDF), vidéo (caméra ou import) */
  function upload(k, label, o = {}) {
    const kind = o.kind || 'image';
    const accept = kind === 'video' ? 'video/*' : kind === 'doc' ? 'image/*,application/pdf' : 'image/*';
    const capVerb = kind === 'video' ? 'Filmer' : 'Prendre une photo';
    const capture = o.capture || 'environment';
    return `<div class="ins-up${o.small ? ' small' : ''}" data-up="${k}" data-kind="${kind}" data-f="${k}">
      <span class="ins-label">${label}${o.optional ? ' <span class="ins-opt">facultatif</span>' : ''}</span>
      ${o.hint ? `<p class="ins-hint">${esc(o.hint)}</p>` : ''}
      <div class="ins-up-zone">
        <div class="ins-up-empty">
          <span class="ins-up-ic">${kind === 'video' ? ICON.video : kind === 'doc' ? ICON.doc : ICON.cam}</span>
          <div class="ins-up-btns">
            <label class="btn ins-up-cap">${kind === 'video' ? ICON.video : ICON.cam}<span>${capVerb}</span><input type="file" accept="${accept}" capture="${capture}" hidden></label>
            <label class="btn secondary ins-up-pick">${ICON.file}<span>${kind === 'doc' ? 'Choisir un fichier' : 'Galerie'}</span><input type="file" accept="${accept}" hidden></label>
          </div>
        </div>
        <div class="ins-up-prev" hidden></div>
      </div>
      <p class="ins-err" aria-live="polite"></p></div>`;
  }
  function paintUpload(el) {
    const k = el.dataset.up, f = S.files[k], prev = el.querySelector('.ins-up-prev'), empty = el.querySelector('.ins-up-empty');
    if (!f) { prev.hidden = true; prev.innerHTML = ''; empty.hidden = false; el.classList.remove('has-file'); return; }
    empty.hidden = true; prev.hidden = false; el.classList.add('has-file');
    const media = f.type.startsWith('video/') ? `<video src="${f.url}" playsinline muted controls preload="metadata"></video>`
      : f.type.startsWith('image/') ? `<img src="${f.url}" alt="Aperçu">` : `<span class="ins-pdf">${ICON.doc}<b>PDF</b></span>`;
    prev.innerHTML = `<div class="ins-up-media">${media}</div>
      <div class="ins-up-meta"><b>${esc(f.name)}</b><span class="ins-up-info">${(f.size / 1048576).toFixed(1).replace('.', ',')} Mo${f.duration ? ' · ' + Math.round(f.duration) + ' s' : ''}</span>
        <span class="ins-bar"><i></i></span><span class="ins-up-state">Envoi…</span>
        <span class="ins-up-actions"><label class="ins-link">Remplacer<input type="file" accept="${el.querySelector('input[type=file]').accept}" hidden></label><button type="button" class="ins-link" data-rm="${k}">Retirer</button></span></div>`;
    // envoi simulé : barre qui se remplit puis « Ajouté »
    const bar = prev.querySelector('.ins-bar i'), state = prev.querySelector('.ins-up-state');
    if (f.done || reduce()) { bar.style.transform = 'scaleX(1)'; state.textContent = 'Ajouté'; prev.classList.add('done'); f.done = true; }
    else {
      // la barre s'anime ; l'état « Ajouté » ne dépend pas de l'affichage (onglet en arrière-plan)
      setTimeout(() => { bar.style.transform = 'scaleX(1)'; }, 20);
      setTimeout(() => { f.done = true; if (state.isConnected) { state.textContent = 'Ajouté'; prev.classList.add('done'); } }, 780);
    }
    const vid = prev.querySelector('video');
    if (vid) vid.addEventListener('loadedmetadata', () => {
      f.duration = vid.duration;
      prev.querySelector('.ins-up-info').textContent = `${(f.size / 1048576).toFixed(1).replace('.', ',')} Mo · ${Math.round(vid.duration)} s`;
      const err = el.querySelector('.ins-err');
      err.textContent = vid.duration < 5 ? 'Vidéo courte : fais le tour complet de la moto (10 à 20 s).' : '';
      err.classList.toggle('warn', vid.duration < 5);
    }, { once: true });
  }
  function takeFile(el, file) {
    const kind = el.dataset.kind, err = el.querySelector('.ins-err');
    const okType = kind === 'video' ? file.type.startsWith('video/') : kind === 'doc' ? (file.type.startsWith('image/') || file.type === 'application/pdf') : file.type.startsWith('image/');
    const max = kind === 'video' ? 200 : 15;
    err.classList.remove('warn');
    if (!okType) { err.textContent = kind === 'video' ? 'Choisis une vidéo.' : kind === 'doc' ? 'Choisis une photo ou un PDF.' : 'Choisis une photo.'; shake(el); return; }
    if (file.size > max * 1048576) { err.textContent = `Fichier trop lourd (${max} Mo maximum).`; shake(el); return; }
    err.textContent = '';
    const old = S.files[el.dataset.up]; if (old) URL.revokeObjectURL(old.url);
    S.files[el.dataset.up] = { name: file.name || 'fichier', size: file.size, type: file.type, url: URL.createObjectURL(file) };
    paintUpload(el);
    el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
    onChange();
  }
  const shake = (el) => { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); };

  /* ---------- Étapes ---------- */
  const STEPS = {
    identite: () => `<h2 class="ins-h">Faisons connaissance</h2>
      ${S.data.googleOk ? `<p class="ins-note ok ins-google-ok">✓ Connecté avec Google : <b>${esc(S.data.email)}</b>. <button type="button" class="ins-link" data-google-out>Changer</button></p>`
        : googleReady() ? '<div class="ins-google" data-google></div><p class="ins-or"><span>ou</span></p>' : ''}
      <div class="ins-two">${input('nom', 'Nom', { ac: 'family-name' })}${input('prenom', 'Prénom', { ac: 'given-name' })}</div>
      ${S.data.googleOk ? '' : input('email', 'E-mail', { type: 'email', ac: 'email', optional: S.data.canal !== 'E-mail', ph: 'awa@exemple.ci' })}
      ${select('ville', 'Ville', VILLES)}
      ${input('tel', 'Numéro de téléphone', { type: 'tel', mode: 'numeric', ac: 'tel-national', prefix: '+225', ph: '07 12 34 56 78' })}
      ${S.data.googleOk ? '<p class="ins-note ok">Pas de code à recevoir : Google a déjà vérifié ton adresse.</p>' : `${chips('canal', 'Recevoir mon code par', [otpCanal(), 'E-mail'])}
      <p class="ins-note ok">Pas de mot de passe : tu reçois un code ${S.data.canal === 'E-mail' ? 'par e-mail' : 'par ' + otpCanal() + ' sur ce numéro'}, c’est tout.</p>`}`,
    otp: () => S.data.googleOk ? `<h2 class="ins-h">Dernière étape</h2>
      <p class="ins-p">Ton adresse <b>${esc(S.data.email)}</b> est vérifiée par Google. Accepte les conditions pour créer ton compte.</p>
      ${cguField()}` : `<h2 class="ins-h">Entre le code reçu</h2>
      <p class="ins-p">Code à 6 chiffres envoyé ${byMail() ? `à <b>${esc(S.data.email)}</b>` : `au <b>+225 ${esc(fmtTel(S.data.tel))}</b>`}. <button type="button" class="ins-link" data-go-step="0">Modifier</button></p>
      <div class="ins-otp" role="group" aria-label="Code à 6 chiffres">${[0, 1, 2, 3, 4, 5].map((i) => `<input class="ins-otp-d" inputmode="numeric" autocomplete="${i ? 'off' : 'one-time-code'}" maxlength="1" aria-label="Chiffre ${i + 1}" style="--i:${i}">`).join('')}</div>
      <p class="ins-err ins-otp-err" aria-live="polite"></p>
      <p class="ins-small"><button type="button" class="ins-link" data-resend disabled>Renvoyer le code</button> <span class="ins-timer"></span></p>
      ${cguField()}`,

    confirmer: () => `<div class="ins-confirm">
      <h2 class="ins-h">Tu veux t’inscrire en tant que Grossiste&nbsp;?</h2>
      <p class="ins-p">Les grossistes vendent en gros (cartons, sacs, lots) aux boutiques du quartier. Seules les boutiques validées voient ton catalogue et tes prix.</p>
      <div class="ins-col"><button type="button" class="btn" data-next>Oui, je suis grossiste</button><a class="btn secondary" href="#/">Non, choisir un autre profil</a></div></div>`,
    entreprise: () => `<h2 class="ins-h">Ton entreprise</h2>
      ${input('raison', 'Nom de l’entreprise', { ac: 'organization' })}
      ${input('responsable', 'Responsable', { ac: 'name' })}
      ${input('tel', 'Téléphone', { type: 'tel', mode: 'numeric', prefix: '+225', ph: '07 12 34 56 78' })}
      <h3 class="ins-h3">Localisation</h3>
      ${select('commune', 'Commune', COMMUNES)}
      ${input('adresse', 'Quartier et repère', { ph: 'Zone industrielle, après la station…' })}
      <div class="ins-geo"><button type="button" class="btn secondary ins-geo-btn" data-geo>${ICON.pin}<span>Utiliser ma position</span></button><span class="ins-geo-out">${v('geo')}</span></div>`,
    documents: () => `<h2 class="ins-h">Tes documents</h2>
      <div class="ins-box">
        ${input('rccm', 'Registre du commerce (n° RCCM)', { optional: true, ph: 'CI-ABJ-2026-B-12345' })}
        ${upload('rccm_doc', 'Copie du registre du commerce', { kind: 'doc', optional: true })}
        <p class="ins-note" data-rccm-note></p>
      </div>
      ${upload('id_doc', 'Pièce d’identité du responsable', { kind: 'doc', hint: 'CNI, passeport ou carte consulaire, lisible.' })}
      ${upload('depot', 'Photo du dépôt ou de l’entrepôt', { kind: 'image', optional: true })}`,

    boutique: () => `<h2 class="ins-h">Ta boutique</h2>
      ${input('boutique', 'Nom de la boutique', { ac: 'organization' })}
      <div class="ins-two">${input('gerant', 'Gérant', { ac: 'name' })}${input('tel', 'Téléphone', { type: 'tel', mode: 'numeric', prefix: '+225' })}</div>
      ${select('commune', 'Commune', COMMUNES)}
      ${input('adresse', 'Quartier et repère', { ph: 'Riviera 2, en face de la pharmacie' })}
      ${upload('photo_boutique', 'Photo de la boutique', { kind: 'image', hint: 'La devanture, prise de face, en plein jour.' })}`,
    articles: () => {
      if (!S.data.articles || !S.data.articles.length) S.data.articles = [{ nom: '', prix: '' }];
      const names = (MP.catalogue && MP.catalogue.ALL || []).map((a) => `<option value="${esc(a.name + ' · ' + a.unit)}">`).join('');
      return `<h2 class="ins-h">Tes articles et tes prix</h2>
        <p class="ins-p">Ajoute au moins un article. La photo aide les clientes à choisir.</p>
        <datalist id="ins-cat">${names}</datalist>
        <div class="ins-arts">${S.data.articles.map((a, i) => artRow(a, i)).join('')}</div>
        <button type="button" class="btn secondary" data-add-art>+ Ajouter un article</button>
        <p class="ins-err ins-arts-err" aria-live="polite"></p>`;
    },
    infos: () => S.id === 'livreur' ? `<h2 class="ins-h">Tes informations</h2>
      <div class="ins-two">${input('prenom', 'Prénom', { ac: 'given-name' })}${input('nom', 'Nom', { ac: 'family-name' })}</div>
      ${input('tel', 'Téléphone', { type: 'tel', mode: 'numeric', prefix: '+225' })}
      ${select('commune', 'Commune où tu livres', COMMUNES)}
      ${chips('vehicule', 'Ton deux-roues', ['Moto', 'Scooter', 'Vélo'])}
      <div class="ins-two">${input('immat', 'Immatriculation', { ph: '1234 AB 01' })}${input('permis', 'N° de permis', { optional: S.data.vehicule === 'Vélo' })}</div>`
      : `<h2 class="ins-h">Tes informations</h2>
      <div class="ins-two">${input('prenom', 'Prénom', { ac: 'given-name' })}${input('nom', 'Nom', { ac: 'family-name' })}</div>
      ${input('tel', 'Téléphone', { type: 'tel', mode: 'numeric', prefix: '+225' })}
      ${select('marche', 'Ton marché habituel', MARCHES)}
      ${chips('experience', 'Ton expérience', ['Je débute', '1 à 3 ans', 'Plus de 3 ans'])}`,
    pieces: () => `<h2 class="ins-h">Tes pièces</h2>
      ${upload('id_recto', 'Pièce d’identité · recto', { kind: 'doc' })}
      ${upload('id_verso', 'Pièce d’identité · verso', { kind: 'doc', optional: true })}
      ${upload('selfie', 'Photo de toi', { kind: 'image', capture: 'user', hint: 'De face, visage bien visible.' })}
      ${upload('domicile', 'Justificatif de domicile', { kind: 'doc', optional: true })}`,
    moto: () => `<h2 class="ins-h">Ta moto et tes papiers</h2>
      ${upload('video_moto', 'Vidéo de ta moto', { kind: 'video', hint: 'Fais le tour complet en 10 à 20 secondes : plaque, pneus, phares.' })}
      ${upload('permis_doc', 'Permis de conduire', { kind: 'doc', optional: S.data.vehicule === 'Vélo', small: true })}
      ${upload('carte_grise', 'Carte grise', { kind: 'doc', optional: S.data.vehicule === 'Vélo', small: true })}
      ${upload('id_doc', 'Pièce d’identité', { kind: 'doc', small: true })}`,
    /* Identité (KYC, lutte contre le blanchiment) : obligatoire pour les professionnels avant tout versement */
    kyc: () => {
      const K = MP.kyc || {};
      const G = K.GESTES || ['tiens ta pièce d’identité à côté de ton visage'];
      if (!S.data.geste) { S.data.geste = G[Math.floor(Math.random() * G.length)]; save(); }
      const selfieHere = S.id !== 'preparateur'; // le préparateur a déjà envoyé son selfie à l'étape « Pièces »
      return `<h2 class="ins-h">Vérification d’identité</h2>
        <p class="ins-kyc-note">🔒 Obligatoire pour recevoir tes paiements (règles contre le blanchiment d’argent). Seule l’équipe de vérification voit ces informations.</p>
        <div class="ins-two">${input('naissance', 'Date de naissance', { type: 'date' })}${select('nationalite', 'Nationalité', K.NATIONALITES || ['Ivoirienne', 'Autre'])}</div>
        ${chips('pieceType', 'Ta pièce d’identité', K.PIECES || ['CNI', 'Passeport', 'Carte consulaire'])}
        <div class="ins-two">${input('pieceNum', 'Numéro de la pièce', { ph: 'CI 0012 3456 78' })}${input('expiration', 'Valable jusqu’au', { type: 'date' })}</div>
        ${S.id === 'boutiquier' ? upload('id_doc', 'Photo de la pièce d’identité du gérant', { kind: 'doc', hint: 'Posée à plat, les 4 coins visibles.' }) : ''}
        ${selfieHere ? upload('selfie', 'Selfie de vérification', { kind: 'image', capture: 'user', hint: `Consigne : ${S.data.geste}. Visage bien visible.` }) : ''}
        ${chips('ppe', 'Toi ou un proche, exercez-vous une fonction publique importante ?', ['Non', 'Oui, moi', 'Oui, un proche'])}
        ${S.data.ppe && S.data.ppe !== 'Non' ? input('ppeFonction', 'Quelle fonction ?', { ph: 'Maire, député, directeur d’une société publique…' }) : ''}
        ${S.id === 'grossiste' || S.id === 'boutiquier' ? select('fonds', 'Origine principale de ton argent', K.FONDS || ['Revenus de mon commerce', 'Autre']) : ''}
        <div class="ins-field" data-f="consentKyc"><label class="ins-check"><input type="checkbox" name="consentKyc" ${S.data.consentKyc ? 'checked' : ''}><span>J’accepte que Ménagère Pro vérifie mon identité et conserve ces informations le temps exigé par la réglementation.</span></label><p class="ins-err" aria-live="polite"></p></div>`;
    },
    recap: () => {
      const rows = recapRows().map(([k, val]) => `<div class="ins-rc-row"><span>${esc(k)}</span><b>${val}</b></div>`).join('');
      const files = Object.entries(S.files).map(([k, f]) => `<span class="ins-rc-file">${f.type.startsWith('image/') ? `<img src="${f.url}" alt="">` : f.type.startsWith('video/') ? ICON.video : ICON.doc}<em>${esc(LABELS[k] || k)}</em></span>`).join('');
      return `<h2 class="ins-h">Vérifie et envoie</h2>
        <div class="ins-rc">${rows}</div>
        ${files ? `<div class="ins-rc-files">${files}</div>` : ''}
        ${S.id === 'grossiste' ? `<p class="ins-note ${S.data.rccm || S.files.rccm_doc ? 'ok' : ''}">${S.data.rccm || S.files.rccm_doc ? 'Ton registre du commerce sera vérifié par notre équipe.' : 'Sans registre du commerce : ton dossier sera étudié à partir de ta localisation et de tes pièces.'}</p>` : ''}
        <label class="ins-check"><input type="checkbox" name="atteste" ${S.data.atteste ? 'checked' : ''}><span>J’atteste que ces informations sont exactes.</span></label>
        <p class="ins-err ins-check-err" aria-live="polite"></p>
        <div class="ins-field" data-f="consentCgu"><label class="ins-check"><input type="checkbox" name="consentCgu" ${S.data.consentCgu ? 'checked' : ''}><span>J’accepte les <a href="legal/cgu.html" target="_blank" rel="noopener">conditions générales d’utilisation</a> et la <a href="legal/confidentialite.html" target="_blank" rel="noopener">politique de confidentialité</a>.</span></label><p class="ins-err" aria-live="polite"></p></div>`;
    },
  };
  const LABELS = { rccm_doc: 'Registre', id_doc: 'Pièce d’identité', depot: 'Dépôt', photo_boutique: 'Boutique', id_recto: 'Identité recto', id_verso: 'Identité verso', selfie: 'Photo', domicile: 'Domicile', video_moto: 'Vidéo moto', permis_doc: 'Permis', carte_grise: 'Carte grise' };

  function artRow(a, i) {
    return `<div class="ins-art" data-art="${i}">
      ${upload('art_' + i, 'Photo', { kind: 'image', small: true, optional: true })}
      <div class="ins-art-f">
        <div class="ins-field"><label for="ins-an-${i}">Article</label><input id="ins-an-${i}" class="input" data-art-k="nom" value="${esc(a.nom)}" list="ins-cat" placeholder="Riz parfumé · Sac 5 kg"></div>
        <div class="ins-field"><label for="ins-ap-${i}">Prix</label><div class="ins-in has-suffix"><input id="ins-ap-${i}" class="input" data-art-k="prix" inputmode="numeric" value="${esc(a.prix)}" placeholder="3 500"><span class="ins-suffix">F</span></div></div>
      </div>
      <button type="button" class="ins-art-rm" data-rm-art="${i}" aria-label="Retirer cet article">×</button></div>`;
  }
  const fmtTel = (t) => String(t || '').replace(/\D/g, '').replace(/(\d{2})(?=\d)/g, '$1 ').trim();
  function recapRows() {
    const d = S.data, r = [];
    const name = [d.prenom, d.nom].filter(Boolean).join(' ');
    if (S.id === 'grossiste') r.push(['Entreprise', esc(d.raison)], ['Responsable', esc(d.responsable)], ['Téléphone', '+225 ' + esc(fmtTel(d.tel))], ['Localisation', esc([d.adresse, d.commune].filter(Boolean).join(', ')) + (d.geo ? `<small>${esc(d.geo)}</small>` : '')], ['Registre du commerce', d.rccm ? esc(d.rccm) : S.files.rccm_doc ? 'Copie jointe' : 'Non renseigné']);
    if (S.id === 'boutiquier') { r.push(['Boutique', esc(d.boutique)], ['Gérant', esc(d.gerant)], ['Téléphone', '+225 ' + esc(fmtTel(d.tel))], ['Adresse', esc([d.adresse, d.commune].filter(Boolean).join(', '))]); (d.articles || []).filter((a) => a.nom).forEach((a) => r.push([a.nom, fcfa(String(a.prix).replace(/\D/g, ''))])); }
    if (S.id === 'preparateur') r.push(['Nom', esc(name)], ['Téléphone', '+225 ' + esc(fmtTel(d.tel))], ['Marché', esc(d.marche)], ['Expérience', esc(d.experience)]);
    if (S.id === 'livreur') r.push(['Nom', esc(name)], ['Téléphone', '+225 ' + esc(fmtTel(d.tel))], ['Commune', esc(d.commune)], ['Véhicule', esc([d.vehicule, d.immat].filter(Boolean).join(' · '))], ['Permis', esc(d.permis || '—')]);
    if (d.pieceType) r.push(['Identité', esc(`${d.pieceType} · n° ${String(d.pieceNum || '').replace(/.(?=.{3})/g, '•')}`) + `<small>valable jusqu’au ${esc(new Date(d.expiration).toLocaleDateString('fr-FR'))}</small>`]);
    return r;
  }

  /* ---------- Validation ---------- */
  const telOk = (t) => /^(01|05|07|25|27)\d{8}$/.test(String(t || '').replace(/\D/g, ''));
  function validate(step) {
    const d = S.data, e = {};
    const need = (k, msg) => { if (!String(d[k] || '').trim()) e[k] = msg || 'À renseigner'; };
    const file = (k, msg) => { if (!S.files[k]) e[k] = msg || 'Ajoute ce document'; };
    if (step === 'identite') { need('nom'); need('prenom'); need('ville', 'Choisis ta ville'); if (!telOk(d.tel)) e.tel = 'Numéro à 10 chiffres (ex. 07 12 34 56 78)'; if (d.email && !/^\S+@\S+\.\S+$/.test(d.email)) e.email = 'Adresse e-mail invalide'; if (!d.googleOk && d.canal === 'E-mail' && !d.email) e.email = 'Indique ton e-mail pour recevoir le code'; if (!d.googleOk && !d.canal) e.canal = 'Choisis comment recevoir ton code'; }
    if (step === 'entreprise') { need('raison'); need('responsable'); if (!telOk(d.tel)) e.tel = 'Numéro à 10 chiffres'; need('commune', 'Choisis ta commune'); if (!d.adresse && !d.geo) e.adresse = 'Indique un repère ou utilise ta position'; }
    if (step === 'documents') file('id_doc', 'La pièce d’identité est demandée');
    if (step === 'boutique') { need('boutique'); need('gerant'); if (!telOk(d.tel)) e.tel = 'Numéro à 10 chiffres'; need('commune', 'Choisis ta commune'); file('photo_boutique', 'Ajoute une photo de ta boutique'); }
    if (step === 'articles') { const ok = (d.articles || []).filter((a) => a.nom.trim() && +String(a.prix).replace(/\D/g, '') > 0); if (!ok.length) e.articles = 'Ajoute au moins un article avec son prix'; }
    if (step === 'infos') { need('prenom'); need('nom'); if (!telOk(d.tel)) e.tel = 'Numéro à 10 chiffres';
      if (S.id === 'livreur') { need('commune', 'Choisis ta commune'); need('vehicule', 'Choisis ton deux-roues'); if (d.vehicule !== 'Vélo') { need('immat'); need('permis'); } }
      else { need('marche', 'Choisis ton marché'); need('experience', 'Choisis une réponse'); } }
    if (step === 'pieces') { file('id_recto', 'Le recto de la pièce est demandé'); file('selfie', 'Ajoute une photo de toi'); }
    if (step === 'moto') { file('video_moto', 'La vidéo de la moto est demandée'); file('id_doc', 'La pièce d’identité est demandée'); if (d.vehicule !== 'Vélo') { file('permis_doc', 'Le permis est demandé'); file('carte_grise', 'La carte grise est demandée'); } }
    if (step === 'kyc') {
      const today = new Date().toISOString().slice(0, 10);
      if (!d.naissance) e.naissance = 'Indique ta date de naissance';
      else { const age = (Date.now() - new Date(d.naissance)) / 31557600000; if (age < 18) e.naissance = 'Il faut avoir 18 ans ou plus'; else if (age > 110) e.naissance = 'Date à vérifier'; }
      need('nationalite', 'Choisis ta nationalité'); need('pieceType', 'Choisis ta pièce');
      if (String(d.pieceNum || '').replace(/[^A-Za-z0-9]/g, '').length < 5) e.pieceNum = 'Numéro trop court';
      if (!d.expiration) e.expiration = 'Indique la date de validité'; else if (d.expiration < today) e.expiration = 'Pièce expirée : utilise une pièce valide';
      if (S.id === 'boutiquier') file('id_doc', 'Ajoute la photo de ta pièce');
      if (S.id !== 'preparateur') file('selfie', 'Ajoute ton selfie');
      need('ppe', 'Choisis une réponse'); if (d.ppe && d.ppe !== 'Non') need('ppeFonction', 'Indique la fonction');
      if (S.id === 'grossiste' || S.id === 'boutiquier') need('fonds', 'Choisis une réponse');
      if (!d.consentKyc) e.consentKyc = 'Coche la case pour continuer';
    }
    if (step === 'otp' && !d.otpOk && !d.googleOk) e.otp = 'Entre le code reçu par ' + otpCanal();
    if (step === 'recap' && !d.atteste) e.atteste = 'Coche la case pour envoyer ton dossier';
    // consentement actif aux CGU et à la confidentialité (case non pré-cochée), à l'étape finale de chaque parcours
    if ((step === 'otp' || step === 'recap') && !d.consentCgu) e.consentCgu = 'Coche la case pour accepter les conditions et créer ton compte';
    return e;
  }
  function showErrors(e) {
    const body = S.root.querySelector('.ins-body');
    body.querySelectorAll('.ins-err').forEach((x) => { if (!x.classList.contains('warn')) x.textContent = ''; });
    body.querySelectorAll('.is-bad').forEach((x) => x.classList.remove('is-bad'));
    let first = null;
    Object.entries(e).forEach(([k, msg]) => {
      const f = k === 'articles' ? body.querySelector('.ins-arts-err') : k === 'atteste' ? body.querySelector('.ins-check-err') : body.querySelector(`[data-f="${k}"] .ins-err`);
      const host = k === 'articles' || k === 'atteste' ? f : body.querySelector(`[data-f="${k}"]`);
      if (f) f.textContent = msg;
      if (host) { host.classList.add('is-bad'); shake(host); first = first || host; }
    });
    if (first) { first.scrollIntoView({ behavior: reduce() ? 'auto' : 'smooth', block: 'center' }); const i = first.querySelector('input:not([type=file]), select'); if (i) i.focus({ preventScroll: true }); }
  }

  /* ---------- OTP ---------- */
  const otpCfg = () => (window.MP_CONFIG && window.MP_CONFIG.otp) || {};
  // canal annoncé à l'utilisateur : MP_CONFIG.otp.canal (« SMS » avec Orange, « WhatsApp » avec Twilio ou Meta)
  function otpCanal() { return otpCfg().canal || 'SMS'; }
  // en-têtes du HQ : clé du canal application, la même que js/sync.js (« dev-app-key » en local, sinon pilotage.appKey)
  const otpHeaders = () => ({ 'Content-Type': 'application/json', 'X-App-Key': (MP.sync && MP.sync.key) || (window.MP_CONFIG && window.MP_CONFIG.pilotage && window.MP_CONFIG.pilotage.appKey) || '' });
  const otpPhone = () => '+225' + String(S.data.tel).replace(/\D/g, '');
  const byMail = () => S.data.canal === 'E-mail' && !!S.data.email;
  const otpWho = () => (byMail() ? { email: String(S.data.email).trim() } : { phone: otpPhone() });
  // adresses du service des codes : MP_CONFIG.otp, sinon le HQ relié (js/sync.js)
  const hq = () => (MP.sync && MP.sync.enabled && MP.sync.base) || '';
  const otpUrl = (k) => otpCfg()[k] || (hq() ? hq() + (k === 'sendUrl' ? '/api/otp/send' : '/api/otp/verify') : '');
  const cguField = () => `<div class="ins-field" data-f="consentCgu"><label class="ins-check"><input type="checkbox" name="consentCgu" ${S.data.consentCgu ? 'checked' : ''}><span>J’accepte les <a href="legal/cgu.html" target="_blank" rel="noopener">conditions générales d’utilisation</a> et la <a href="legal/confidentialite.html" target="_blank" rel="noopener">politique de confidentialité</a>.</span></label><p class="ins-err" aria-live="polite"></p></div>`;

  /* ---------- Connexion avec Google (Google Identity Services, version web) ----------
     MP_CONFIG.google.clientId : identifiant client OAuth « Application Web » (le même que GOOGLE_CLIENT_ID du HQ).
     Le jeton reçu est vérifié par le HQ (POST /api/auth/google) : seule une adresse vérifiée par Google est acceptée.
     Absent dans l'APK Android : Google refuse la connexion dans une vue web intégrée (il faut le module natif). */
  const gid = () => (window.MP_CONFIG && window.MP_CONFIG.google && window.MP_CONFIG.google.clientId) || '';
  const googleReady = () => !!gid() && !!hq() && !window.Capacitor;
  let gisP = null;
  const loadGis = () => gisP || (gisP = new Promise((ok, ko) => { const sc = document.createElement('script'); sc.src = 'https://accounts.google.com/gsi/client'; sc.async = true; sc.onload = ok; sc.onerror = () => { gisP = null; ko(new Error('gis')); }; document.head.appendChild(sc); }));
  async function mountGoogle() {
    const el = S.root.querySelector('[data-google]'); if (!el) return;
    try { await loadGis(); } catch (_) { el.innerHTML = '<p class="ins-small">Connexion Google indisponible pour le moment.</p>'; return; }
    google.accounts.id.initialize({ client_id: gid(), callback: onGoogle, ux_mode: 'popup', context: 'signup' });
    google.accounts.id.renderButton(el, { theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with', locale: 'fr', width: Math.min(400, el.clientWidth || 320) });
  }
  async function onGoogle(res) {
    try {
      const r = await fetch(hq() + '/api/auth/google', { method: 'POST', headers: otpHeaders(), body: JSON.stringify({ credential: res.credential }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) { MP.toast && MP.toast(j.error ? 'Google : ' + j.error : 'Connexion Google impossible'); return; }
      S.googleCred = res.credential; // la session est ouverte à la création du compte, avec le numéro saisi
      Object.assign(S.data, { googleOk: true, email: j.email, prenom: S.data.prenom || j.prenom, nom: S.data.nom || j.nom, canal: 'E-mail' });
      save(); paintStep(0); MP.toast && MP.toast('Connecté avec Google');
    } catch (_) { MP.toast && MP.toast('Pas de connexion : réessaie'); }
  }
  async function sendOtp() {
    const c = otpCfg();
    S.otp = { code: null, tries: 0, at: Date.now() };
    const sendUrl = otpUrl('sendUrl');
    if (sendUrl) {
      const err = S.root.querySelector('.ins-otp-err');
      let msg = '';
      try {
        const r = await fetch(sendUrl, { method: 'POST', headers: otpHeaders(), body: JSON.stringify(Object.assign(otpWho(), { lang: (document.documentElement.lang || 'fr').slice(0, 2) })) });
        if (!r.ok) { const j = await r.json().catch(() => ({})); msg = (j.error ? j.error.charAt(0).toUpperCase() + j.error.slice(1) : 'Envoi du code impossible') + '.'; }
      } catch (e) { console.warn('[otp] envoi', e); msg = 'Pas de connexion : le code n’a pas pu être envoyé. Réessaie.'; }
      if (err) err.textContent = msg;
    } else { const err = S.root.querySelector('.ins-otp-err'); if (err) err.textContent = 'L’envoi des codes n’est pas disponible pour le moment. Réessaie plus tard' + (googleReady() ? ' ou continue avec Google.' : '.'); }
    let left = 30; const btn = S.root.querySelector('[data-resend]'), t = S.root.querySelector('.ins-timer');
    if (!btn) return; btn.disabled = true;
    clearInterval(S.otpTimer);
    const tick = () => { if (!t.isConnected) return clearInterval(S.otpTimer); t.textContent = left > 0 ? `dans ${left} s` : ''; if (left-- <= 0) { btn.disabled = false; clearInterval(S.otpTimer); } };
    tick(); S.otpTimer = setInterval(tick, 1000);
  }
  async function checkOtp(code) {
    const c = otpCfg();
    const verifyUrl = otpUrl('verifyUrl');
    if (verifyUrl) {
      try {
        const r = await fetch(verifyUrl, { method: 'POST', headers: otpHeaders(), body: JSON.stringify(Object.assign(otpWho(), { code, tel: otpPhone() })) });
        if (r.status === 410 || r.status === 429) S.otp.tries = 4; // code expiré ou essais épuisés côté serveur : « Trop d’essais »
        if (!r.ok) return false;
        const j = await r.json().catch(() => ({}));
        if (j.token && MP.sync && MP.sync.setSession) MP.sync.setSession(j.token, { telVerifie: !byMail() });
        return true;
      } catch (_) { return false; }
    }
    return false; // aucun service de codes : jamais de validation locale
  }
  function bindOtp(body) {
    const ds = [...body.querySelectorAll('.ins-otp-d')], err = body.querySelector('.ins-otp-err'), box = body.querySelector('.ins-otp');
    const code = () => ds.map((d) => d.value).join('');
    const fill = (str, from = 0) => { str.replace(/\D/g, '').split('').slice(0, 6 - from).forEach((ch, i) => { ds[from + i].value = ch; }); };
    async function maybe() {
      if (code().length < 6) return;
      box.classList.add('checking'); ds.forEach((d) => d.blur());
      const ok = await checkOtp(code());
      box.classList.remove('checking');
      if (ok) {
        box.classList.add('ok'); err.textContent = ''; S.data.otpOk = true; save();
        await wait(reduce() ? 0 : 650); go(+1);
      } else {
        S.otp.tries++;
        box.classList.remove('bad'); void box.offsetWidth; box.classList.add('bad');
        err.textContent = S.otp.tries >= 5 ? 'Trop d’essais. Demande un nouveau code.' : `Code incorrect. Il te reste ${5 - S.otp.tries} essai${5 - S.otp.tries > 1 ? 's' : ''}.`;
        setTimeout(() => { ds.forEach((d) => (d.value = '')); box.classList.remove('bad'); if (S.otp.tries < 5) ds[0].focus(); }, 450);
      }
    }
    ds.forEach((d, i) => {
      d.addEventListener('input', () => {
        if (d.value.length > 1) fill(d.value, i);
        d.value = d.value.replace(/\D/g, '').slice(0, 1);
        if (d.value) { d.classList.remove('pop'); void d.offsetWidth; d.classList.add('pop'); if (i < 5) ds[i + 1].focus(); }
        maybe();
      });
      d.addEventListener('keydown', (e) => {
        if (e.key === 'Backspace' && !d.value && i > 0) { ds[i - 1].value = ''; ds[i - 1].focus(); e.preventDefault(); }
        if (e.key === 'ArrowLeft' && i > 0) ds[i - 1].focus();
        if (e.key === 'ArrowRight' && i < 5) ds[i + 1].focus();
      });
      d.addEventListener('paste', (e) => { e.preventDefault(); fill((e.clipboardData || window.clipboardData).getData('text'), 0); ds[Math.min(5, code().length)].focus(); maybe(); });
      d.addEventListener('focus', () => d.select());
    });
    setTimeout(() => ds[0].focus({ preventScroll: true }), reduce() ? 0 : 380);
  }

  /* ---------- Rendu ---------- */
  function shell(p, flow) {
    const steps = flow.steps;
    return `<div class="ins" data-profile="${p.id}">
      <header class="ins-hero">
        <img class="ins-hero-img" src="${MP.univers.src(p)}" data-fb="${p.fb}" alt="" style="object-position:${p.pos}">
        <span class="ins-hero-shade" aria-hidden="true"></span>
        <button type="button" class="ins-back" data-back aria-label="Retour">${ICON.back}</button>
        <div class="ins-hero-txt"><p class="ins-eyebrow">${esc(p.name)}</p><h1 class="ins-title">${esc(flow.title)}</h1><p class="ins-lead">${esc(flow.lead)}</p></div>
      </header>
      <ol class="ins-steps" aria-label="Étapes">${steps.map((s, i) => `<li data-i="${i}"><i><b></b></i><span>${STEP_NAMES[s]}</span></li>`).join('')}</ol>
      <form class="ins-body" novalidate autocomplete="on"></form>
      <div class="ins-action"><button type="button" class="btn ins-next" data-next>Continuer</button></div>
    </div>`;
  }
  function paintSteps() {
    const flow = FLOWS[S.id];
    S.root.querySelectorAll('.ins-steps li').forEach((li, i) => { li.classList.toggle('done', i < S.step); li.classList.toggle('on', i === S.step); li.setAttribute('aria-current', i === S.step ? 'step' : 'false'); });
    const name = flow.steps[S.step];
    const btn = S.root.querySelector('.ins-next'), act = S.root.querySelector('.ins-action');
    act.hidden = (name === 'otp' && !S.data.googleOk) || name === 'confirmer';
    btn.textContent = name === 'recap' ? 'Envoyer mon dossier' : name === 'identite' ? (S.data.googleOk ? 'Continuer' : 'Recevoir mon code') : name === 'otp' ? 'Créer mon compte' : 'Continuer';
  }
  function paintStep(dir) {
    const flow = FLOWS[S.id], name = flow.steps[S.step], body = S.root.querySelector('.ins-body');
    body.style.setProperty('--dx', dir > 0 ? '28px' : dir < 0 ? '-28px' : '0px');
    body.innerHTML = `<div class="ins-step" data-step="${name}">${STEPS[name]()}</div>`;
    body.classList.remove('in'); void body.offsetWidth; body.classList.add('in');
    body.querySelectorAll('[data-up]').forEach(paintUpload);
    paintSteps();
    if (name === 'otp' && !S.data.googleOk) { bindOtp(body); sendOtp(); }
    if (name === 'identite') mountGoogle();
    if (name === 'documents') paintRccm();
  }
  function paintRccm() {
    const n = S.root.querySelector('[data-rccm-note]'); if (!n) return;
    const has = !!(S.data.rccm || S.files.rccm_doc);
    n.classList.toggle('ok', has);
    n.textContent = has ? 'Ton registre du commerce sera vérifié par notre équipe.' : 'Facultatif : sans registre, ton dossier sera étudié à partir de ta localisation et de tes pièces.';
  }
  function onChange() { if (S && FLOWS[S.id].steps[S.step] === 'documents') paintRccm(); }

  function go(dir, opts = {}) {
    const flow = FLOWS[S.id], name = flow.steps[S.step];
    if (dir > 0) {
      const e = validate(name);
      if (Object.keys(e).length) { showErrors(e); return; }
      // dernière étape : envoi du dossier (Ménage : dès que le code SMS est validé)
      if (name === 'recap' || S.step === flow.steps.length - 1) return submit();
      S.step++;
      if (!opts.noHistory) history.pushState({ ins: S.id, step: S.step }, '', location.href);
    } else S.step = Math.max(0, S.step + dir);
    paintStep(dir);
    S.root.querySelector('.ins').scrollTo?.(0, 0); window.scrollTo({ top: 0, behavior: reduce() ? 'auto' : 'smooth' });
  }

  /* ---------- Envoi ---------- */
  async function submit() {
    const btn = S.root.querySelector('.ins-next');
    btn.disabled = true; btn.classList.add('loading'); btn.innerHTML = '<span class="ins-spin" aria-hidden="true"></span>Envoi en cours…';
    await wait(reduce() ? 0 : 1200);
    // connexion Google : session de l'appareil, liée au numéro saisi (sinon le HQ refuse les envois)
    if (S.data.googleOk && !(MP.sync && MP.sync.hasSession && MP.sync.hasSession())) {
      let ok = false;
      if (S.googleCred) {
        try {
          const r = await fetch(hq() + '/api/auth/google', { method: 'POST', headers: otpHeaders(), body: JSON.stringify({ credential: S.googleCred, tel: otpPhone() }) });
          const j = await r.json().catch(() => ({}));
          if (r.ok && j.token && MP.sync && MP.sync.setSession) { MP.sync.setSession(j.token, { telVerifie: false }); ok = true; }
        } catch (_) {}
      }
      if (!ok) {
        btn.disabled = false; btn.classList.remove('loading'); btn.textContent = 'Créer mon compte';
        delete S.data.googleOk; S.googleCred = null; save();
        MP.toast && MP.toast('La connexion Google a expiré : reconnecte-toi.'); history.back(); return;
      }
    }
    const d = Object.assign({}, S.data);
    // preuve de l'acceptation : version, date et heure (envoyée avec le dossier et gardée sur le téléphone)
    d.consentCgu = MP.legal ? MP.legal.record(S.id) : { version: '1.0', acceptedAt: new Date().toISOString() };
    if (S.id === 'menage') {
      // profil du ménage : base de la vérification facultative (photo, zone) faite plus tard
      const prev = (MP.profil && MP.profil.get()) || {};
      MP.profil && MP.profil.save(Object.assign(prev, { nom: d.nom, prenom: d.prenom, email: d.email || '', ville: d.ville, tel: String(d.tel).replace(/\D/g, ''), otp: true, inscritLe: Date.now() }));
    }
    // pièces (photos, PDF, vidéo de la moto) téléversées vers le centre de pilotage quand il est joignable
    const fichiersIds = {};
    if (MP.sync && MP.sync.enabled && MP.sync.upload) {
      const ref = S.id + '-' + Date.now().toString(36);
      for (const [k, f] of Object.entries(S.files)) {
        try { const blob = await (await fetch(f.url)).blob(); const id = await MP.sync.upload(blob, { ref, label: LABELS[k] || (k.startsWith('art_') ? 'Photo article' : k) }); if (id) fichiersIds[k] = id; } catch (_) { /* la pièce reste sur l'appareil */ }
      }
    }
    try {
      const all = JSON.parse(localStorage.getItem('mp.dossiers') || '[]');
      const videoDuree = S.files.video_moto && S.files.video_moto.duration ? Math.round(S.files.video_moto.duration) : undefined;
      const dossier = { profil: S.id, data: d, fichiers: Object.fromEntries(Object.entries(S.files).map(([k, f]) => [k, f.name])), fichiersIds, videoDuree, envoyeLe: new Date().toISOString(), statut: S.id === 'menage' ? 'actif' : 'en_verification' };
      // le dossier complet part au centre de pilotage ; le téléphone n'en garde qu'une version sans pièce, naissance, nationalité, PPE
      if (MP.sync && MP.sync.enabled) MP.sync.emit('inscription', dossier);
      all.push(Object.assign({}, dossier, { data: strip(d), relaye: true }));
      localStorage.setItem('mp.dossiers', JSON.stringify(all.slice(-20)));
    } catch (_) {}
    if (MP.kyc && S.id !== 'menage') MP.kyc.fromInscription(DONE[S.id](d).role, d);
    try { sessionStorage.removeItem('mp.ins.' + S.id); } catch (_) {}
    done();
  }
  const DONE = {
    menage: (d) => ({ h: `Bienvenue ${esc(d.prenom || '')} !`, p: 'Ton compte est prêt. Tu peux commander au marché et dans les boutiques de ton quartier.', cta: 'Commencer mes courses', role: 'menagere', to: 'home', registered: true }),
    grossiste: () => ({ h: 'Dossier envoyé', p: 'Notre équipe vérifie ton dossier et te recontacte pour la suite. Ton catalogue sera visible des boutiques après validation.', cta: 'Suivre mon dossier', role: 'grossiste', to: 'pending', timeline: true }),
    boutiquier: () => ({ h: 'Dossier envoyé', p: 'Ta boutique, tes photos et tes prix sont en vérification. Tu reçois un SMS dès que ton compte est validé.', cta: 'Suivre ma validation', role: 'boutique', to: 'validation', timeline: true }),
    preparateur: () => ({ h: 'Dossier à l’étude', p: 'Ton dossier sera étudié et validé par l’équipe. On te prévient par SMS.', cta: 'Découvrir l’espace préparateur', role: 'preparateur', to: '03-slot', timeline: true }),
    livreur: () => ({ h: 'Dossier envoyé', p: 'Ta vidéo et tes papiers sont en vérification. Tu pourras prendre des tournées après validation.', cta: 'Suivre ma validation', role: 'livreur', to: '09-pending', timeline: true }),
  };
  function done() {
    const r = DONE[S.id](S.data), body = S.root.querySelector('.ins-body');
    S.root.querySelector('.ins-steps').classList.add('all-done');
    S.root.querySelectorAll('.ins-steps li').forEach((li) => { li.classList.add('done'); li.classList.remove('on'); });
    S.root.querySelector('.ins-action').hidden = true;
    body.style.setProperty('--dx', '0px');
    body.innerHTML = `<div class="ins-step ins-done">
      <svg class="ins-tick" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="28"/><path d="M20 33l8 8 16-17"/></svg>
      <h2 class="ins-h">${r.h}</h2><p class="ins-p">${r.p}</p>
      ${r.timeline ? `<ol class="ins-tl"><li class="ok"><b></b>Dossier reçu</li><li class="now"><b></b>Vérification par l’équipe</li><li><b></b>Validation et accès complet</li></ol>` : ''}
      <button type="button" class="btn" data-finish>${esc(r.cta)}</button>
      ${S.id === 'menage' ? '<button type="button" class="btn secondary" data-verify>Vérifier mon profil <span class="ins-opt">facultatif</span></button><p class="ins-small center">Photo et quartier : tu pourras les ajouter quand tu veux.</p>' : '<a class="ins-link center" href="#/">Revenir à l’accueil</a>'}</div>`;
    body.classList.remove('in'); void body.offsetWidth; body.classList.add('in');
    const finish = (verify) => {
      MP.store.setRole(r.role);
      if (r.registered) MP.store.setRegistered(r.role);
      location.hash = `#/${r.role}/${r.to}`;
      if (verify && MP.profil) setTimeout(() => MP.profil.open(), 450);
    };
    body.querySelector('[data-finish]').addEventListener('click', () => finish(false));
    const v = body.querySelector('[data-verify]'); if (v) v.addEventListener('click', () => finish(true));
    if (MP.toast) MP.toast(S.id === 'menage' ? 'Compte créé' : 'Dossier envoyé');
  }

  /* ---------- Élément partagé depuis l'accueil ---------- */
  function landHero(root) {
    const h = MP.univers && MP.univers.handoff;
    const img = root.querySelector('.ins-hero-img');
    if (!h || !h.ghost || reduce()) { if (h && h.ghost) h.ghost.remove(); MP.univers && (MP.univers.handoff = null); return; }
    MP.univers.handoff = null;
    const g = h.ghost, from = h.rect, to = img.getBoundingClientRect();
    root.querySelector('.ins').classList.add('is-landing');
    g.style.cssText = `left:${to.left}px;top:${to.top}px;width:${to.width}px;height:${to.height}px;border-radius:0`;
    const sx = from.width / to.width, sy = from.height / to.height, dx = from.left - to.left, dy = from.top - to.top;
    const N = 14, ease = (t) => 1 - Math.pow(1 - t, 4), a = [], b = [];
    for (let k = 0; k <= N; k++) { const e = ease(k / N), cx = sx + (1 - sx) * e, cy = sy + (1 - sy) * e; a.push({ transform: `translate(${dx * (1 - e)}px,${dy * (1 - e)}px) scale(${cx},${cy})` }); b.push({ transform: `scale(${1 / cx},${1 / cy})` }); }
    const an = g.animate(a, { duration: 520, easing: 'linear' });
    g.firstElementChild.animate(b, { duration: 520, easing: 'linear' });
    let landed = false;
    const end = () => { if (landed) return; landed = true; root.querySelector('.ins')?.classList.remove('is-landing'); g.classList.add('out'); setTimeout(() => g.remove(), 200); };
    an.onfinish = an.oncancel = end;
    // garde-fou : onglet en arrière-plan = animation suspendue, on termine quand même
    setTimeout(end, 900);
  }

  /* ---------- Montage ---------- */
  function bind(root) {
    const box = root.querySelector('.ins');
    box.addEventListener('input', (e) => {
      const t = e.target;
      if (t.dataset.artK) { const i = +t.closest('[data-art]').dataset.art; S.data.articles[i][t.dataset.artK] = t.value; save(); return; }
      if (t.classList.contains('ins-otp-d') || t.type === 'file') return;
      if (t.name) { S.data[t.name] = t.type === 'checkbox' ? t.checked : t.value; save(); onChange(); const f = t.closest('.is-bad'); if (f) { f.classList.remove('is-bad'); const er = f.querySelector('.ins-err'); if (er) er.textContent = ''; } }
    });
    box.addEventListener('change', (e) => {
      const t = e.target;
      if (t.type === 'file') { const up = t.closest('[data-up]'); if (up && t.files[0]) takeFile(up, t.files[0]); t.value = ''; return; }
      if (t.name) { S.data[t.name] = t.type === 'checkbox' ? t.checked : t.value; save(); onChange(); }
    });
    box.addEventListener('click', (e) => {
      const t = e.target;
      if (t.closest('[data-next]')) { e.preventDefault(); go(+1); return; }
      if (t.closest('[data-back]')) { e.preventDefault(); if (history.state && history.state.ins) history.back(); else location.hash = '#/'; return; }
      const gs = t.closest('[data-go-step]'); if (gs) { e.preventDefault(); history.back(); return; }
      const chip = t.closest('[data-chip]');
      if (chip) { S.data[chip.dataset.chip] = chip.dataset.val; save(); chip.parentElement.querySelectorAll('.ins-chip').forEach((c) => { const on = c === chip; c.classList.toggle('on', on); c.setAttribute('aria-checked', on); }); const f = chip.closest('.is-bad'); if (f) { f.classList.remove('is-bad'); f.querySelector('.ins-err').textContent = ''; } if (['vehicule', 'ppe', 'canal'].includes(chip.dataset.chip)) paintStep(0); return; }
      const rm = t.closest('[data-rm]');
      if (rm) { const k = rm.dataset.rm; if (S.files[k]) URL.revokeObjectURL(S.files[k].url); delete S.files[k]; paintUpload(rm.closest('[data-up]')); onChange(); return; }
      if (t.closest('[data-add-art]')) {
        S.data.articles.push({ nom: '', prix: '' }); save();
        const list = box.querySelector('.ins-arts'); list.insertAdjacentHTML('beforeend', artRow(S.data.articles.at(-1), S.data.articles.length - 1));
        const row = list.lastElementChild; row.classList.add('new'); paintUpload(row.querySelector('[data-up]')); row.querySelector('[data-art-k=nom]').focus(); return;
      }
      const ra = t.closest('[data-rm-art]');
      if (ra) {
        const i = +ra.dataset.rmArt; S.data.articles.splice(i, 1); delete S.files['art_' + i];
        // renumérote les photos des articles suivants
        for (let j = i; j < S.data.articles.length; j++) { if (S.files['art_' + (j + 1)]) { S.files['art_' + j] = S.files['art_' + (j + 1)]; delete S.files['art_' + (j + 1)]; } }
        save(); const row = ra.closest('.ins-art'); row.classList.add('gone'); setTimeout(() => paintStep(0), reduce() ? 0 : 180); return;
      }
      if (t.closest('[data-resend]')) { const ds = box.querySelectorAll('.ins-otp-d'); ds.forEach((d) => (d.value = '')); box.querySelector('.ins-otp-err').textContent = ''; sendOtp(); ds[0].focus(); MP.toast && MP.toast('Nouveau code envoyé'); return; }
      if (t.closest('[data-geo]')) { locate(t.closest('[data-geo]')); }
      if (t.closest('[data-google-out]')) { delete S.data.googleOk; S.data.email = ''; save(); paintStep(0); }
    });
    box.querySelector('.ins-body').addEventListener('submit', (e) => { e.preventDefault(); go(+1); });
    box.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('input:not([type=checkbox]):not(.ins-otp-d)') && !e.target.list) { e.preventDefault(); go(+1); } });
  }
  function locate(btn) {
    const out = S.root.querySelector('.ins-geo-out');
    if (!navigator.geolocation) { out.textContent = 'Position indisponible : indique un repère.'; return; }
    btn.disabled = true; out.textContent = 'Recherche de ta position…'; btn.classList.add('busy');
    navigator.geolocation.getCurrentPosition((p) => {
      btn.disabled = false; btn.classList.remove('busy');
      S.data.geo = `GPS ${p.coords.latitude.toFixed(5)}, ${p.coords.longitude.toFixed(5)} (± ${Math.round(p.coords.accuracy)} m)`; save();
      out.textContent = S.data.geo; out.classList.add('ok');
      const f = S.root.querySelector('[data-f="adresse"].is-bad'); if (f) { f.classList.remove('is-bad'); f.querySelector('.ins-err').textContent = ''; }
    }, (err) => {
      btn.disabled = false; btn.classList.remove('busy');
      out.textContent = err.code === 1 ? 'Localisation refusée : indique un quartier et un repère.' : 'Position introuvable : indique un repère.';
    }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 });
  }

  let popBound = false;
  function mount(root, id) {
    const p = MP.univers && MP.univers.PROFILES.find((x) => x.id === id);
    if (!p || !FLOWS[id]) { location.replace('#/'); return; }
    if (S && S.id !== id) Object.values(S.files).forEach((f) => URL.revokeObjectURL(f.url));
    const keepFiles = S && S.id === id ? S.files : {};
    S = { id, step: 0, data: load(id), files: keepFiles, root };
    delete S.data.otpOk;
    document.title = `${FLOWS[id].title} · Ménagère Pro`;
    root.innerHTML = shell(p, FLOWS[id]);
    MP.univers.bindFallback(root);
    bind(root);
    history.replaceState({ ins: id, step: 0 }, '', location.href);
    paintStep(0);
    // animations en @keyframes : pas besoin d'attendre une image pour les lancer
    root.querySelector('.ins').classList.add('is-in');
    landHero(root);
    window.scrollTo(0, 0);
    if (!popBound) {
      popBound = true;
      addEventListener('popstate', (e) => {
        if (!S || !S.root.querySelector('.ins') || !e.state || e.state.ins !== S.id) return;
        const target = e.state.step | 0;
        if (target === S.step) return;
        // l'OTP ne se rejoue pas en revenant en arrière après validation
        const dir = target < S.step ? -1 : 1;
        if (dir > 0 && Object.keys(validate(FLOWS[S.id].steps[S.step])).length) { history.back(); return; }
        S.step = target; paintStep(dir);
      });
    }
  }

  MP.inscription = { mount, FLOWS };
})();
