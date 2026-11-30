/* Configuration de Ménagère Pro HQ.
   relay      : adresse du relais temps réel (server.js ou votre back-end).
                ''   → même origine que la page (page servie par server.js) ;
                null → aucune connexion : simulation seule.
   transport  : 'poll' (REST, toutes les pollMs, défaut : seul possible sur Vercel) · 'sse' (Server-Sent Events) ·
                'ws' (WebSocket, wsUrl) — sse et ws : serveur Node local (server.js) seulement.
   token      : jeton opérateur envoyé avec les décisions (si le relais en exige un : PILOTAGE_TOKEN).
   simulation : génère des événements réalistes en plus du flux réel (désactivable à l'écran). */
window.PILOTAGE_CONFIG = {
  relay: location.protocol.startsWith('http') ? '' : null,
  transport: 'poll',
  wsUrl: '',
  pollMs: 3000,
  token: '',
  simulation: true,
  // allowDemo : false = jamais de données simulées (version publiée) ; si le serveur est injoignable,
  // l'interface affiche une erreur avec « Réessayer » au lieu de basculer en démonstration
  allowDemo: true,
  simulationEveryMs: [4000, 9000],
};
