/* Fonction Vercel unique de l'API du HQ : toutes les routes /api/* y sont réécrites (vercel.json).
   Même code que le serveur Node local (backend/http.js) ; l'interface est servie à côté, en statique (public-hq/). */
const { handle } = require('../backend/http');

module.exports = (req, res) => handle(req, res);
