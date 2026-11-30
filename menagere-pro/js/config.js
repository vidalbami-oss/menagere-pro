/* Configuration de l'application.
   DiddiSend : laisser baseUrl vide = mode simulation.
   En production, pointer baseUrl vers un proxy serveur qui ajoute la clé d'API (ne pas mettre la clé ici). */
window.MP_CONFIG = {
  /* Vérification d'identité (KYC) : plafonds en francs CFA par niveau (1 téléphone, 2 identité, 3 entreprise).
     Garder les mêmes valeurs que HQ (variables KYC_N1_COMMANDE, KYC_N1_MOIS, KYC_N2_…). */
  kyc: {
    plafonds: { 1: { commande: 500000, mois: 1000000 }, 2: { commande: 2000000, mois: 6000000 }, 3: { commande: 5000000, mois: 15000000 } },
    versements: { 1: 0, 2: 5000000, 3: 25000000 }, // professionnels : versements de gains par mois
  },
  diddisend: {
    baseUrl: '',
    apiKey: '',
  },
  /* Lecture des listes photographiées (écriture manuscrite).
     endpoint vide = TextDetector du navigateur s'il existe, sinon lecture simulée (démo).
     Le service reçoit un POST multipart « image » et répond { lines: [...] } ou { text: "..." }. */
  ocr: {
    endpoint: '',
  },
  /* Codes de vérification par SMS (inscription). URLs vides = code de démonstration affiché à l'écran.
     sendUrl : POST { phone }        verifyUrl : POST { phone, code } → 200 si le code est bon. */
  otp: {
    sendUrl: '',
    verifyUrl: '',
  },
  /* Centre de pilotage interne (application séparée, dossier ../pilotage) : adresse du relais temps réel.
     Vide = http://localhost:5180 en développement local, désactivé ailleurs. */
  pilotage: {
    endpoint: '',
    appKey: 'dev-app-key',   // doit correspondre à APP_KEY du serveur HQ
  },
  /* Sonnerie des commandes (js/sonnerie.js) : fichier .mp3/.wav personnel par rôle, facultatif.
     Vide ou illisible = sonnerie générée (double carillon : boutique, grossiste ; rythmée : préparateur, livreur). */
  sonnerie: {
    fichiers: { grossiste: '', boutique: '', preparateur: '', livreur: '' },
  },
  /* Notifications Push Web (js/push.js, sw.js). server : serveur d'envoi (tools/push-server.js ou votre back-end),
     vide = http://localhost:5190 en développement local. vapidPublicKey : vide = lue sur {server}/push/vapid. */
  push: {
    server: '',
    vapidPublicKey: '',
  },
};
