<?php

use App\Http\Middleware\SecurityHeaders;
use App\Http\Middleware\SetLocale;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Exceptions\ThrottleRequestsException;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        channels: __DIR__.'/../routes/channels.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // proxys de confiance : config/trustedproxy.php (TRUSTED_PROXIES), lu par le middleware TrustProxies
        $middleware->api(append: [SetLocale::class, SecurityHeaders::class]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $isApi = fn (Request $request) => $request->is('api/*') || $request->expectsJson();
        $exceptions->shouldRenderJsonWhen($isApi);

        // Erreurs de l'API : { message } traduit, jamais de détail technique en production.
        // Les erreurs de validation gardent le format Laravel { message, errors }.
        $exceptions->render(function (Throwable $e, Request $request) use ($isApi) {
            if (! $isApi($request) || $e instanceof ValidationException) {
                return null;
            }
            [$status, $key] = match (true) {
                $e instanceof AuthenticationException => [401, 'non_connecte'],
                $e instanceof AccessDeniedHttpException => [403, 'interdit'],
                $e instanceof NotFoundHttpException => [404, 'introuvable'],
                $e instanceof ThrottleRequestsException => [429, 'trop_de_requetes'],
                $e instanceof HttpExceptionInterface => [$e->getStatusCode(), null],
                default => [500, 'serveur'],
            };
            if ($key === null || ($status === 500 && config('app.debug'))) {
                return null; // rendu Laravel par défaut (et détails en mode debug local)
            }
            $headers = $e instanceof HttpExceptionInterface ? $e->getHeaders() : [];
            $headers['Content-Language'] = SetLocale::apply($request);

            return response()->json(['message' => __("api.erreurs.$key")], $status, $headers);
        });
    })->create();
