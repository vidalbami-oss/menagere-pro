/* Configuration de Ménagère Pro HQ.
   relay      : adresse du serveur HQ. ''   → même origine que la page (server.js ou Vercel) ;
                null → aucune connexion (écran « Serveur indisponible »).
   transport  : 'poll' (REST, toutes les pollMs, défaut : seul possible sur Vercel) · 'sse' (Server-Sent Events) ·
                'ws' (WebSocket, wsUrl) — sse et ws : serveur Node local (server.js) seulement.
   token      : jeton opérateur envoyé avec les décisions (si le relais en exige un : PILOTAGE_TOKEN).
   Aucune donnée fictive : HQ n'affiche que les données du serveur. */
window.PILOTAGE_CONFIG = {
  relay: location.protocol.startsWith('http') ? '' : null,
  transport: 'poll',
  wsUrl: '',
  pollMs: 3000,
  token: '',
};
