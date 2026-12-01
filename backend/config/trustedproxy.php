<?php

/*
| Proxys de confiance devant l'application : Caddy dans la pile Docker, puis Cloudflare.
| TRUSTED_PROXIES : « * » (tous, si seul Caddy peut joindre l'application), ou adresses / plages séparées
| par des virgules. Lu par le middleware TrustProxies de Laravel ; compatible avec config:cache.
*/
$proxies = (string) env('TRUSTED_PROXIES', '127.0.0.1');

return [
    'proxies' => $proxies === '*' ? '*' : array_values(array_filter(array_map('trim', explode(',', $proxies)))),
];
