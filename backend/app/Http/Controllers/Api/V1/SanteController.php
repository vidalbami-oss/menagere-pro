<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Throwable;

/**
 * GET /api/v1/sante : état de l'API pour la surveillance (Uptime Kuma, cahier N-06) et le déploiement (N-13).
 * 200 si la base et le cache répondent, 503 sinon. Ne révèle aucun détail technique (pas de message d'erreur).
 */
class SanteController extends Controller
{
    public function __invoke(): JsonResponse
    {
        $checks = [
            'base' => $this->check(fn () => DB::select('select 1')),
            'cache' => $this->check(function (): void {
                // une chaîne non numérique : Redis renvoie les nombres sous forme de texte
                $key = 'sante:'.Str::random(8);
                $value = 'ok-'.Str::random(8);
                Cache::put($key, $value, 10);
                if (Cache::pull($key) !== $value) {
                    throw new \RuntimeException('cache');
                }
            }),
        ];
        $ok = ! in_array(false, $checks, true);

        return response()->json([
            'ok' => $ok,
            'message' => __($ok ? 'api.sante.ok' : 'api.sante.degrade'),
            'version' => config('app.version'),
            'checks' => $checks,
            'at' => now()->toIso8601String(),
        ], $ok ? 200 : 503);
    }

    private function check(callable $probe): bool
    {
        try {
            $probe();

            return true;
        } catch (Throwable) {
            return false;
        }
    }
}
