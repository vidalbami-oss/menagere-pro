<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Langue de la réponse : ?lang=en, puis en-tête Accept-Language, sinon français.
 * Langues prises en charge : config('app.supported_locales').
 * Aussi appelé pour les erreurs (bootstrap/app.php) : une route inconnue ne passe pas par ce middleware.
 */
class SetLocale
{
    public function handle(Request $request, Closure $next): Response
    {
        $locale = self::apply($request);

        $response = $next($request);
        $response->headers->set('Content-Language', $locale);

        return $response;
    }

    /** Choisit la langue de la requête, l'active et la renvoie. */
    public static function apply(Request $request): string
    {
        /** @var list<string> $supported */
        $supported = config('app.supported_locales', ['fr', 'en']);
        $locale = (string) config('app.locale');
        $asked = $request->query('lang');

        if (is_string($asked) && in_array($asked, $supported, true)) {
            $locale = $asked;
        } elseif ($request->headers->has('Accept-Language')) {
            // une langue demandée mais non prise en charge (de, es…) retombe sur le français
            $preferred = $request->getPreferredLanguage($supported);
            $locale = $preferred !== null && $preferred !== '' ? $preferred : $locale;
        }

        app()->setLocale($locale);

        return $locale;
    }
}
