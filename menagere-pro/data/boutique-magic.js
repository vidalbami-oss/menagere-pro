/* 02 · Boutique — liste magique de réassort (écrire, scanner, dicter, photographier)
   Le champ #m-magic-list est transformé par js/magic.js (saisie libre, suggestions, aperçu au prix de gros)
   et js/magic-modes.js (les 4 façons de remplir la liste). L'estimation répartit la commande par grossiste. */
MP.add('boutique', {
  'magic': {
    node: 'boutique-magic', title: 'Liste magique de réassort', nav: 'wholesalers',
    html: `
      <a class="back" style="gap:8px;font-size:16px;font-weight:700" data-go="wholesalers"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour</a>
      <h1 class="h1">Liste magique de réassort</h1>
      <p class="p">Écrivez, dictez ou photographiez ce qu’il vous faut. On compose la commande chez vos grossistes, au prix de gros.</p>
      <div class="field"><label for="m-magic-list">Votre liste</label><input id="m-magic-list" class="input" value="5 sacs de riz, 2 cartons d’huile, 50 kg de tomates"></div>
      <div class="field"><label for="m-magic-budget">Budget maximum</label><input id="m-magic-budget" class="input" inputmode="numeric" value="200 000 F"></div>`,
    actions: `<a class="btn" data-go="magic-estimate">Estimer ma commande</a>`,
  },

  'magic-estimate': {
    node: 'boutique-magic-estimate', title: 'Votre commande estimée', nav: 'wholesalers',
    html: `
      <a class="back" style="gap:8px;font-size:16px;font-weight:700" data-go="magic"><img class="icon" src="assets/icons/boutique/arrow-left.svg" alt="">Retour</a>
      <h1 class="h1">Votre commande estimée</h1>
      <span class="badge orange">À confirmer par les grossistes</span>
      <div class="stack w100 mg-est mg-est-host" style="gap:12px">
        <h2 class="h2">Dépôt du Vivrier</h2>
        <a class="card tight" data-go="wholesalecatalog"><p class="card-title">Riz parfumé brisé • 5 × Sac 25 kg</p><p class="card-text">5 × 14 000 F = 70 000 F</p></a>
        <h2 class="h2">Total • 71 000 F</h2>
        <p class="p">Marchandises 70 000 F + livraison 1 000 F. Prix de gros indicatifs.</p>
      </div>`,
    actions: `<a class="btn" data-go="supplycart">Envoyer au panier pro</a>`,
  },
});
