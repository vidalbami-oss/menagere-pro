/* Enregistrement du service worker (fichier séparé : la politique de sécurité du site interdit les scripts en ligne) */
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js');
