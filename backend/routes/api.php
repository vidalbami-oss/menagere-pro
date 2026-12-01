<?php

use App\Http\Controllers\Api\V1\SanteController;
use Illuminate\Support\Facades\Route;

/*
| API de Ménagère Pro, versionnée : /api/v1/…
| Lot 1 (socle) : santé seulement. Comptes, profils et pièces arrivent aux lots 3 et 4
| (voir docs/PLAN-SOCLE-LARAVEL.md).
*/
Route::prefix('v1')->name('v1.')->group(function () {
    Route::get('sante', SanteController::class)->name('sante');
});
