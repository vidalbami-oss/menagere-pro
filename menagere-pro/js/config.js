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
  },
  /* Lecture des listes photographiées (écriture manuscrite).
     endpoint vide = TextDetector du navigateur s'il existe, sinon la personne écrit sa liste (aucune lecture inventée).
     Le service reçoit un POST multipart « image » et répond { lines: [...] } ou { text: "..." }. */
  ocr: {
    endpoint: '',
  },
  /* Codes de vérification (inscription) envoyés par le HQ (pilotage/backend/otp.js, pilotage/OTP-WHATSAPP.md) :
     SMS Orange (OTP_PROVIDER=orange), WhatsApp (twilio, meta) ou e-mail (RESEND_API_KEY). URLs vides = le HQ relié (pilotage.endpoint).
     Une fois le fournisseur configuré sur le HQ :
       sendUrl: 'https://menagere-pro-hq.vercel.app/api/otp/send', verifyUrl: 'https://menagere-pro-hq.vercel.app/api/otp/verify'
     sendUrl : POST { phone, lang }   verifyUrl : POST { phone, code } → 200 si le code est bon (en-tête X-App-Key = pilotage.appKey).
     canal : mot affiché à l'utilisateur (« SMS » avec Orange, « WhatsApp » avec Twilio ou Meta). */
  /* Connexion avec Google (inscription Ménage, version web) : identifiant client OAuth « Application Web »
     (console.cloud.google.com › Identifiants), le même que GOOGLE_CLIENT_ID du HQ. Vide = bouton masqué. */
  /* Assistance : numéro appelé par le bouton « Appeler l’assistance » (vide = message « bientôt disponible »). */
  assistance: {
    tel: '',
  },
  google: {
    clientId: '574316953024-kqmsei24lqiqpmtnsb2ksksasdv3kju6.apps.googleusercontent.com', // projet Google Cloud « Menagere Pro », client « Ménagère Pro (web) »
  },
  otp: {
    sendUrl: '',
    verifyUrl: '',
    canal: 'SMS',
  },
  /* Centre de pilotage interne (dossier ../pilotage) : interface et API publiées sur Vercel.
     En développement local (localhost avec un port, hors APK), js/sync.js utilise http://localhost:5180 et « dev-app-key ».
     appKey = APP_KEY du HQ. Publique par nature (lisible dans l'app, faille C1 connue) : elle identifie le canal
     de l'application, elle ne protège aucun secret. */
  pilotage: {
    endpoint: 'https://menagere-pro-hq.vercel.app',
    appKey: 'mp-app-wau39TLFmsXwncHrimUJiin0BOBibJLp',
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
