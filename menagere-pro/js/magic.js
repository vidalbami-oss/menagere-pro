/* Liste magique : saisie libre + « la suite » affichée au fil de la frappe.
   Principe :
   - Le champ est un <textarea> natif. Le script ne modifie JAMAIS sa valeur tout seul :
     il lit seulement ce que la ménagère tape. Le texte ne change que si elle accepte une suite
     (Tab, flèche →, ou toucher une suggestion), et seulement par ajout à la position du curseur.
   - Trois couches de « suite », du plus immédiat au plus calme :
     1. complétion fantôme (texte gris derrière le curseur), calculée à chaque frappe ;
     2. suggestions à toucher (compléter le mot, articles associés), mises à jour après 120 ms ;
     3. aperçu du panier (articles reconnus, prix indicatifs, budget), mis à jour après 250 ms.
   - L'aperçu est mis à jour ligne par ligne (clé stable) : seules les nouvelles lignes apparaissent
     en fondu, les autres ne bougent pas. Aucun re-rendu du champ, donc ni scintillement ni perte de focus. */
(function () {
  const MP = window.MP;
  const cat = () => (MP.catalogue && MP.catalogue.ALL) || [];

  /* ---------- Normalisation et lecture de la liste ---------- */
  const norm = (t) => String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, '’');
  const sing = (w) => (w.length > 3 ? w.replace(/(s|x)$/, '') : w);
  const words = (t) => norm(t).replace(/[^a-z0-9œ’ ]+/g, ' ').split(/\s+/).filter(Boolean).map(sing);

  // mots du quotidien → article du catalogue
  const ALIAS = {
    tomate: 'Tomate fraîche', riz: 'Riz local ivoirien', oignon: 'Oignon', huile: 'Huile végétale raffinée',
    poisson: 'Carpe (tilapia)', poulet: 'Poulet de chair', sucre: 'Sucre en poudre', lait: 'Lait en poudre',
    pain: 'Pain baguette', oeuf: 'Œufs', œuf: 'Œufs', banane: 'Banane plantain', igname: 'Igname kponan',
    attieke: 'Attiéké', piment: 'Piment frais', gombo: 'Gombo frais', aubergine: 'Aubergine locale (N’drowa)',
    savon: 'Savon de ménage', eau: 'Eau minérale', couche: 'Couches bébé taille 3', viande: 'Viande de bœuf',
    sel: 'Sel fin', cube: 'Bouillon en cubes', bouillon: 'Bouillon en cubes', ail: 'Ail', carotte: 'Carotte',
  };
  // « avec tes tomates, pense à… »
  const ASSOC = {
    'Tomate fraîche': ['Oignon', 'Piment frais'], 'Riz local ivoirien': ['Huile végétale raffinée', 'Bouillon en cubes'],
    'Riz parfumé': ['Huile végétale raffinée', 'Bouillon en cubes'], 'Carpe (tilapia)': ['Citron vert', 'Attiéké'],
    'Poulet de chair': ['Oignon', 'Ail'], 'Attiéké': ['Carpe (tilapia)', 'Piment frais'],
    'Pain baguette': ['Margarine', 'Lait en poudre'], 'Igname kponan': ['Huile végétale raffinée', 'Piment frais'],
    'Banane plantain': ['Huile végétale raffinée', 'Œufs'], 'Gombo frais': ['Poisson fumé (kong)', 'Piment frais'],
  };

  const FRESH = new Set(['legumes', 'fruits', 'poisson', 'viande', 'vivrier']);
  const NUM = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, demi: 0.5 };
  const UNIT = /^(kg|kilos?|g|grammes?|l|litres?|sacs?|tas|pi[eè]ces?|bo[iî]tes?|paquets?|bouteilles?|mains?|bottes?|plaquettes?|sachets?|boules?|cartons?|caisses?|lots?|r[eé]gimes?|bidons?|casiers?|seaux?|cageots?|colis|packs?|plateaux?)\b\.?/i;
  const QTY = /^(\d+(?:[.,]\d+)?(?![\d.,])|(?:un|une|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|demi)\b)\s*/i; // « 5kg » accepté

  // « 1 sac de 5 kg de riz » → { n: 1, unit: 'sac', kg: 5, rest: 'riz' }
  function parseFragment(raw) {
    let s = raw.trim(), n = 1, unit = '', kg = 0;
    const take = () => {
      const q = s.match(QTY); if (!q) return false;
      const v = NUM[q[1].toLowerCase()] ?? parseFloat(q[1].replace(',', '.'));
      s = s.slice(q[0].length);
      const u = s.match(UNIT);
      const uu = u ? norm(u[1]) : '';
      if (u) s = s.slice(u[0].length).trim();
      if (/^(kg|kilo)/.test(uu)) kg = v; else if (/^(g|gramme)/.test(uu)) kg = v / 1000;
      else if (/^(l|litre)/.test(uu)) kg = v; else { n = v; unit = uu; }
      s = s.replace(/^(de |d’|d'|du |des )/i, '').trim();
      return true;
    };
    if (take()) take(); // une seconde quantité : « sac de 5 kg »
    s = s.replace(/^(de |d’|d'|du |des |les |le |la |l’|l')/i, '').trim();
    return { n, unit, kg, rest: s };
  }

  function findItem(rest) {
    const w = words(rest); if (!w.length) return null;
    const all = cat(), q = w.join(' ');
    const exact = all.find((a) => words(a.name).join(' ') === q);
    const prefix = () => all.find((a) => words(a.name).slice(0, w.length).join(' ') === q);
    if (ALIAS[w[0]]) {
      // un nom plus précis l'emporte (« riz parfumé » → Riz parfumé, pas Riz local)
      return exact || (w.length > 1 && prefix()) || all.find((a) => a.name === ALIAS[w[0]]);
    }
    return exact || prefix()
      || all.find((a) => w.every((x) => words(a.name).some((y) => y.startsWith(x))));
  }

  // prix indicatif selon l'unité du catalogue (« 1 kg », « 500 g », « Sac 5 kg », « Pièce »…)
  function estimate(p, a) {
    const m = norm(a.unit).match(/(\d+(?:[.,]\d+)?)\s*(kg|g|l|ml|cl)\b/);
    let perKg = null;
    if (m) { const v = parseFloat(m[1].replace(',', '.')); const k = { kg: 1, g: 0.001, l: 1, ml: 0.001, cl: 0.01 }[m[2]]; perKg = a.price / (v * k); }
    if (p.kg && perKg) return Math.round((perKg * p.kg * p.n) / 25) * 25;
    if (p.kg && m) return a.price * p.n;
    return a.price * p.n;
  }

  /* Boutique : commande aux grossistes, au conditionnement de gros (sac, carton, caisse…) */
  let SPACE = 'menagere';
  const isPro = () => SPACE === 'boutique';
  // contenance d'un conditionnement en kg ou L : « Sac 25 kg » → 25, « Carton 12 × 1 L » → 12, « Carton 20 × 500 g » → 10
  function packKg(pack) {
    const t = norm(pack), k = { kg: 1, g: 0.001, l: 1, cl: 0.01, ml: 0.001 };
    const x = t.match(/(\d+)\s*×\s*(\d+(?:[.,]\d+)?)\s*(kg|g|l|cl|ml)\b/);
    if (x) return +x[1] * parseFloat(x[2].replace(',', '.')) * k[x[3]];
    const m = t.match(/(\d+(?:[.,]\d+)?)\s*(kg|g|l|cl|ml)\b/);
    return m ? parseFloat(m[1].replace(',', '.')) * k[m[2]] : null;
  }
  // « 50 kg de tomates » → 2 caisses de 25 kg ; « 5 sacs de riz » → 5 sacs
  function estimateGros(p, a) {
    const k = packKg(a.pack);
    let packs = p.n;
    if (p.kg) packs = k ? Math.ceil((p.kg * p.n) / k - 1e-9) : Math.round(p.kg * p.n);
    packs = Math.max(1, packs);
    return { packs, price: packs * a.packPrice };
  }
  const SUPPLIER = (a) => (FRESH.has(a.rayon) ? { id: 'frais', name: 'Coopérative du Frais', min: 5000 } : { id: 'vivrier', name: 'Dépôt du Vivrier', min: 15000 });

  const SEP = /\s*(?:,|;|\n|\s+et\s+|\s+puis\s+)\s*/i;
  function parseList(text, gros = isPro()) {
    const out = [];
    text.split(SEP).forEach((frag, i) => {
      if (!frag.trim()) return;
      const p = parseFragment(frag), a = p.rest.length >= 2 ? findItem(p.rest) : null;
      const g = a && gros ? estimateGros(p, a) : null;
      out.push({ key: norm(frag.trim()), frag: frag.trim(), item: a, qty: p, packs: g ? g.packs : 0, price: a ? (g ? g.price : estimate(p, a)) : 0, i });
    });
    return out;
  }

  /* ---------- Complétion du mot en cours ---------- */
  // Ce qui suit la dernière séparation, quantité retirée : « 2 kg de tom » → « tom »
  function tailOf(text) {
    const frag = text.split(SEP).pop();
    const p = parseFragment(frag);
    return { frag, tail: frag.endsWith(' ') && !p.rest ? '' : p.rest };
  }
  function completions(text) {
    const { tail } = tailOf(text);
    if (tail.length < 2 || /\s$/.test(text)) return [];
    const t = norm(tail);
    const seen = new Set(), out = [];
    const push = (name) => {
      const n = norm(name); if (!n.startsWith(t) || n === t || seen.has(n)) return;
      seen.add(n); out.push({ name, suffix: name.slice(tail.length).toLowerCase() });
    };
    Object.keys(ALIAS).forEach((k) => { if (k.startsWith(t)) push(ALIAS[k]); });
    cat().forEach((a) => push(a.name));
    return out.slice(0, 3);
  }

  const fcfa = (n) => n.toLocaleString('fr-FR').replace(/ | /g, ' ') + ' F';
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const phraseFor = (a) => {
    const u = norm(a.unit), name = a.name.toLowerCase();
    const de = /^[aeiouhœy]/.test(norm(name)) ? 'd’' : 'de ';
    if (isPro()) return `1 ${norm(a.pack).split(' ')[0]} ${de}${name}`;
    if (/^1 kg$/.test(u)) return `1 kg ${de}${name}`;
    if (/^(tas|botte|main|piece|boule|sachet)/.test(u)) return `1 ${u.split(' ')[0]} ${de}${name}`;
    return `1 ${name}`;
  };

  /* ---------- Insertion sans casser la frappe ---------- */
  function insertAtCaret(ta, text) {
    ta.focus();
    // execCommand garde l'historique d'annulation (Ctrl+Z) ; repli sur setRangeText
    if (!document.execCommand || !document.execCommand('insertText', false, text)) {
      const s = ta.selectionStart, e = ta.selectionEnd;
      ta.setRangeText(text, s, e, 'end');
      ta.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }
  function appendItem(ta, a) {
    ta.focus();
    const v = ta.value;
    ta.setSelectionRange(v.length, v.length);
    const sep = !v.trim() ? '' : /[,;\n]\s*$/.test(v) ? (/\s$/.test(v) ? '' : ' ') : ', ';
    insertAtCaret(ta, sep + phraseFor(a));
  }

  /* ---------- Mémoire de la liste (sessionStorage) ---------- */
  const KEY = () => (isPro() ? 'mp.magic.boutique' : 'mp.magic');
  function readSaved() { try { return JSON.parse(sessionStorage.getItem(KEY()) || 'null'); } catch (_) { return null; } }
  function save(obj) { try { sessionStorage.setItem(KEY(), JSON.stringify({ ...(readSaved() || {}), ...obj })); } catch (_) {} }

  // D'où vient-on en ouvrant l'estimation ? Seule la liste tapée remplace l'exemple ;
  // les parcours voix et photo gardent leur exemple fixe.
  document.addEventListener('click', (e) => {
    if (!e.target.closest('[data-go="estimate"], [data-go="magic-estimate"]')) return;
    if (/^#\/(menagere|boutique)\//.test(location.hash)) SPACE = location.hash.split('/')[1];
    const ta = document.querySelector('#m-magic-list[data-mg]');
    if (ta) {
      const b = document.querySelector('#m-magic-budget');
      save({ src: 'magic', text: ta.value, budget: parseInt(((b && b.value) || '').replace(/\D/g, ''), 10) || 0, budgetText: b ? b.value : null });
    } else save({ src: 'other' });
  }, true);

  const fmtNum = (v) => String(Math.round(v * 100) / 100).replace('.', ',');
  function qtyLabel(r) {
    const q = r.qty, a = r.item;
    if (r.packs) return `${fmtNum(r.packs)} × ${a.pack}`;
    if (q.kg) { const t = q.kg * q.n; return t < 1 ? `${fmtNum(t * 1000)} g` : `${fmtNum(t)} kg`; }
    if (q.unit) return `${fmtNum(q.n)} ${q.unit}`;
    return q.n > 1 ? `${fmtNum(q.n)} × ${a.unit}` : a.unit;
  }

  // Écran « Ton panier estimé » : remplace l'exemple par la liste tapée
  function renderEstimate(root) {
    const s = readSaved();
    if (!s || s.src !== 'magic') return;
    const cards = [...root.querySelectorAll('a.card.tight[data-go="product"]')];
    const h2 = [...root.querySelectorAll('p.h2')].find((p) => /Estimation/.test(p.textContent));
    if (!cards.length && !h2) return;
    const anchor = cards[0] || h2;
    const host = document.createElement('div');
    host.className = 'stack w100 mg-est';
    host.style.gap = '12px';
    const rows = parseList(s.text || '');
    if (!rows.length) {
      host.innerHTML = `<p class="p">Ta liste est vide pour le moment.</p><a class="card tight" data-go="magic"><p class="card-title">Écrire ma liste</p><p class="card-text">Ajoute tes articles, on estime ton panier.</p></a>`;
    } else {
      let total = 0, unknown = 0;
      const html = rows.map((r) => {
        if (!r.item) { unknown++; return `<div class="card tight mg-est-unknown"><p class="card-title">${esc(r.frag)}</p><p class="card-text">À préciser · on le cherchera pour toi</p></div>`; }
        total += r.price;
        const where = FRESH.has(r.item.rayon) ? 'Marché de Cocody' : 'Boutique du quartier';
        return `<a class="card tight" data-go="product">${MP.catalogue.thumb(r.item, false, 'line-thumb cat-thumb')}<p class="card-title">${esc(r.item.name)} • ${esc(qtyLabel(r))}</p><p class="card-text">${where} • ≈ ${fcfa(r.price)}</p></a>`;
      }).join('');
      const fee = 500, sum = total + fee, budget = s.budget || 0;
      const budgetTxt = !budget ? '' : sum <= budget ? ` Budget ${fcfa(budget)} respecté.` : ` <span class="mg-over">Budget ${fcfa(budget)} dépassé de ${fcfa(sum - budget)}.</span>`;
      host.innerHTML = `${html}
        <p class="h2">Estimation • ${fcfa(sum)}</p>
        <p class="p">Produits ${fcfa(total)} + livraison ${fcfa(fee)}.${budgetTxt}${unknown ? ` ${unknown} article${unknown > 1 ? 's' : ''} à préciser, hors estimation.` : ''} Disponibilité à confirmer.</p>`;
    }
    anchor.before(host);
    cards.forEach((c) => c.remove());
    if (h2) { const next = h2.nextElementSibling; if (next && next.matches('p.p')) next.remove(); h2.remove(); }
  }

  // Écran boutique « Votre commande estimée » : la liste répartie par grossiste, au prix de gros
  function renderGrosEstimate(root) {
    const host = root.querySelector('.mg-est-host');
    if (!host) return;
    const s = readSaved() || {};
    const rows = parseList(s.text || '', true);
    if (!rows.length) {
      host.innerHTML = '<p class="p">Votre liste est vide pour le moment.</p><a class="card tight" data-go="magic"><p class="card-title">Écrire ma liste de réassort</p><p class="card-text">Ajoutez vos articles, on répartit la commande entre vos grossistes.</p></a>';
      return;
    }
    const groups = new Map(), unknown = [];
    rows.forEach((r) => {
      if (!r.item) { unknown.push(r); return; }
      const sup = SUPPLIER(r.item);
      if (!groups.has(sup.id)) groups.set(sup.id, { sup, rows: [], total: 0 });
      const g = groups.get(sup.id); g.rows.push(r); g.total += r.price;
    });
    let total = 0, html = '';
    groups.forEach(({ sup, rows: rs, total: t }) => {
      total += t;
      const ok = t >= sup.min;
      html += `<h2 class="h2">${esc(sup.name)}</h2>` + rs.map((r) => `<a class="card tight" data-go="wholesalecatalog">${MP.catalogue.thumb(r.item, true, 'line-thumb cat-thumb')}<p class="card-title">${esc(r.item.name)} • ${esc(qtyLabel(r))}</p><p class="card-text">${fmtNum(r.packs)} × ${fcfa(r.item.packPrice)} = <b class="t-deep">${fcfa(r.price)}</b></p></a>`).join('')
        + `<p class="small ${ok ? 't-green' : 'mg-over'}">Sous-total ${fcfa(t)} • ${ok ? `minimum ${fcfa(sup.min)} atteint` : `il manque ${fcfa(sup.min - t)} pour le minimum de ${fcfa(sup.min)}`}</p>`;
    });
    if (unknown.length) html += '<h2 class="h2">À préciser</h2>' + unknown.map((r) => `<div class="card tight"><p class="card-title">${esc(r.frag)}</p><p class="card-text">Introuvable chez vos grossistes · précisez le nom</p></div>`).join('');
    const fee = 1000, budget = s.budget || 0, sum = total + fee;
    const budgetTxt = !budget ? '' : sum <= budget ? ` Budget ${fcfa(budget)} respecté.` : ` <span class="mg-over">Budget ${fcfa(budget)} dépassé de ${fcfa(sum - budget)}.</span>`;
    html += `<h2 class="h2">Total • ${fcfa(sum)}</h2><p class="p">Marchandises ${fcfa(total)} + livraison ${fcfa(fee)}.${budgetTxt} Prix de gros indicatifs, quantités confirmées par chaque grossiste.</p>`;
    host.innerHTML = html;
  }

  /* ---------- Montage sur l'écran « magic » ---------- */
  function mount(root) {
    const old = root.querySelector('#m-magic-list');
    if (!old || old.dataset.mg) return;
    const field = old.closest('.field');
    const budgetIn = root.querySelector('#m-magic-budget');

    const box = document.createElement('div');
    box.className = 'mg-box';
    box.innerHTML = `
      <div class="mg-mirror" aria-hidden="true"><span class="mg-typed"></span><span class="mg-ghost"></span></div>
      <textarea id="m-magic-list" class="input mg-input" rows="2" autocomplete="off" autocapitalize="sentences" spellcheck="true"
        aria-describedby="mg-help" aria-autocomplete="inline" data-mg="1"></textarea>`;
    old.replaceWith(box);
    const ta = box.querySelector('textarea');
    // au retour sur l'écran, on retrouve la liste telle qu'elle a été laissée
    const saved = readSaved();
    ta.value = saved && typeof saved.text === 'string' ? saved.text : old.value;
    if (saved && saved.budgetText != null && budgetIn) budgetIn.value = saved.budgetText;
    const typed = box.querySelector('.mg-typed'), ghost = box.querySelector('.mg-ghost');

    const help = document.createElement('p');
    help.id = 'mg-help'; help.className = 'small mg-help';
    help.textContent = isPro() ? 'Écrivez librement : « 5 sacs de riz, 2 cartons d’huile, 50 kg de tomates ». Touchez une suggestion, ou Tab, pour l’ajouter.' : 'Écris librement. Sépare tes articles par une virgule ou un retour à la ligne. Touche une suggestion, ou Tab, pour l’ajouter.';
    const sugg = document.createElement('div');
    sugg.className = 'mg-sugg'; sugg.setAttribute('role', 'group'); sugg.setAttribute('aria-label', 'Suggestions');
    const prev = document.createElement('section');
    prev.className = 'mg-preview'; prev.setAttribute('aria-live', 'polite');
    prev.innerHTML = `<p class="mg-prev-title">${isPro() ? 'Votre commande se compose' : 'Ton panier se compose'}</p><div class="mg-rows"></div><p class="mg-total"></p>`;
    field.append(help, sugg);
    field.after(prev);
    const rowsEl = prev.querySelector('.mg-rows'), totalEl = prev.querySelector('.mg-total');

    let composing = false, ghostText = '', t1 = 0, t2 = 0;

    // hauteur auto : le texte ne défile jamais, le calque fantôme reste aligné
    const grow = () => { ta.style.height = 'auto'; ta.style.height = Math.max(96, ta.scrollHeight + 2) + 'px'; };

    // 1. fantôme : immédiat, seulement si le curseur est en fin de texte
    function paintGhost() {
      const atEnd = ta.selectionStart === ta.value.length && ta.selectionEnd === ta.value.length;
      const c = !composing && atEnd && document.activeElement === ta ? completions(ta.value)[0] : null;
      ghostText = c ? c.suffix : '';
      typed.textContent = ta.value;
      ghost.textContent = ghostText;
      box.classList.toggle('has-ghost', !!ghostText);
    }

    // 2. suggestions à toucher
    function paintSugg() {
      const list = completions(ta.value);
      const parsed = parseList(ta.value);
      const have = new Set(parsed.filter((r) => r.item).map((r) => r.item.name));
      const last = [...parsed].reverse().find((r) => r.item);
      const assoc = last ? (ASSOC[last.item.name] || []).filter((n) => !have.has(n)).map((n) => cat().find((a) => a.name === n)).filter(Boolean) : [];
      const html = [
        ...list.map((c) => `<button type="button" class="mg-chip mg-complete" data-suffix="${esc(c.suffix)}">${esc(c.name)}</button>`),
        ...(list.length ? [] : assoc.slice(0, 2).map((a) => `<button type="button" class="mg-chip mg-add" data-name="${esc(a.name)}" data-unit="${esc(a.unit)}">+ ${esc(a.name)}</button>`)),
      ].join('');
      if (sugg.dataset.html === html) return; // rien n'a changé : on ne touche pas au DOM
      sugg.dataset.html = html;
      sugg.innerHTML = html;
      sugg.querySelectorAll('.mg-chip').forEach((b, i) => { b.style.animationDelay = i * 40 + 'ms'; });
      sugg.classList.toggle('on', !!html);
    }

    // 3. aperçu : diff par clé, les lignes existantes ne bougent pas
    function paintPreview() {
      const parsed = parseList(ta.value);
      const keep = new Map([...rowsEl.children].map((el) => [el.dataset.key, el]));
      const seen = new Set();
      let total = 0, unknown = 0;
      parsed.forEach((r, idx) => {
        let key = r.key; while (seen.has(key)) key += '·'; seen.add(key);
        let el = keep.get(key);
        if (!el) { el = document.createElement('div'); el.className = 'mg-row mg-in'; el.dataset.key = key; }
        const html = r.item
          ? `<span class="mg-row-name">${esc(r.frag)}</span><span class="mg-row-meta">${esc(r.item.name)} · ${isPro() ? esc(qtyLabel(r) + ' · ' + SUPPLIER(r.item).name) : esc(r.item.rayonName)}</span><b class="mg-row-price">≈ ${fcfa(r.price)}</b>`
          : `<span class="mg-row-name">${esc(r.frag)}</span><span class="mg-row-meta">On le cherchera pour toi</span><b class="mg-row-price mg-q">à préciser</b>`;
        if (el.dataset.html !== html) { el.innerHTML = html; el.dataset.html = html; }
        el.classList.toggle('is-unknown', !r.item);
        if (rowsEl.children[idx] !== el) rowsEl.insertBefore(el, rowsEl.children[idx] || null);
        keep.delete(key);
        total += r.price; if (!r.item) unknown++;
      });
      keep.forEach((el) => { el.classList.add('mg-out'); setTimeout(() => el.remove(), 160); });
      const budget = parseInt(((budgetIn && budgetIn.value) || '').replace(/\D/g, ''), 10) || 0;
      const fee = parsed.length ? (isPro() ? 1000 : 500) : 0;
      prev.classList.toggle('on', parsed.length > 0);
      totalEl.innerHTML = parsed.length
        ? `Estimation ≈ <b>${fcfa(total + fee)}</b> <span class="small">(dont livraison ${fcfa(fee)}${unknown ? `, ${unknown} article${unknown > 1 ? 's' : ''} à préciser` : ''})</span>`
          + (budget ? (total + fee <= budget ? ` · <span class="t-green">budget ${fcfa(budget)} respecté</span>` : ` · <span class="mg-over">au-dessus du budget de ${fcfa(total + fee - budget)}</span>`) : '')
        : '';
      saveNow();
    }
    const saveNow = () => {
      const budget = parseInt(((budgetIn && budgetIn.value) || '').replace(/\D/g, ''), 10) || 0;
      save({ text: ta.value, budget, budgetText: budgetIn ? budgetIn.value : null });
    };
    ta.addEventListener('blur', saveNow);

    const schedule = () => {
      grow(); paintGhost();
      clearTimeout(t1); clearTimeout(t2);
      t1 = setTimeout(paintSugg, 120);
      t2 = setTimeout(paintPreview, 250);
    };

    function acceptGhost() {
      if (!ghostText) return false;
      const s = ghostText; ghostText = '';
      insertAtCaret(ta, s + ', ');
      return true;
    }

    ta.addEventListener('input', schedule);
    ta.addEventListener('compositionstart', () => { composing = true; paintGhost(); });
    ta.addEventListener('compositionend', () => { composing = false; schedule(); });
    ['keyup', 'click', 'focus', 'select'].forEach((ev) => ta.addEventListener(ev, paintGhost));
    // curseur déplacé (doigt, souris, flèches) : le fantôme n'apparaît qu'en fin de texte
    const onSel = () => { if (!ta.isConnected) return document.removeEventListener('selectionchange', onSel); if (document.activeElement === ta) paintGhost(); };
    document.addEventListener('selectionchange', onSel);
    ta.addEventListener('blur', () => { ghost.textContent = ''; box.classList.remove('has-ghost'); });
    ta.addEventListener('scroll', () => { box.querySelector('.mg-mirror').scrollTop = ta.scrollTop; });
    ta.addEventListener('keydown', (e) => {
      // Tab / → acceptent la suite seulement s'il y en a une ; sinon la touche garde son rôle normal
      if ((e.key === 'Tab' && !e.shiftKey) || (e.key === 'ArrowRight' && ta.selectionStart === ta.value.length)) {
        if (ghostText && acceptGhost()) e.preventDefault();
      } else if (e.key === 'Escape' && ghostText) { ghostText = ''; ghost.textContent = ''; box.classList.remove('has-ghost'); }
    });
    if (budgetIn) budgetIn.addEventListener('input', () => { clearTimeout(t2); t2 = setTimeout(paintPreview, 250); });

    // pointerdown + preventDefault : toucher une suggestion ne retire pas le focus du champ
    sugg.addEventListener('pointerdown', (e) => { if (e.target.closest('.mg-chip')) e.preventDefault(); });
    sugg.addEventListener('click', (e) => {
      const b = e.target.closest('.mg-chip'); if (!b) return;
      if (b.classList.contains('mg-complete')) {
        ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length);
        insertAtCaret(ta, b.dataset.suffix + ', ');
      } else {
        const a = cat().find((x) => x.name === b.dataset.name && x.unit === b.dataset.unit);
        if (a) appendItem(ta, a);
      }
    });

    grow(); paintGhost(); paintSugg(); paintPreview();
  }

  const prevEnter = MP.flow.enter;
  MP.flow.enter = function (space, screen, root) {
    prevEnter(space, screen, root);
    if ((space !== 'menagere' && space !== 'boutique') || !root) return;
    SPACE = space;
    if (space === 'menagere' && screen === 'estimate') renderEstimate(root);
    else if (space === 'boutique' && screen === 'magic-estimate') renderGrosEstimate(root);
    else mount(root);
  };

  MP.magic = { parseList, completions, findItem };
})();
