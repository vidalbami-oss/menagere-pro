/* Configuration de l'application.
   DiddiSend : laisser baseUrl vide = mode simulation.
   En production, pointer baseUrl vers un proxy serveur qui ajoute la clé d'API (ne pas mettre la clé ici). */
window.MP_CONFIG = {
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
