<?php

use Illuminate\Support\Facades\DB;

it('répond 200 quand la base et le cache répondent', function () {
    $this->getJson('/api/v1/sante')
        ->assertOk()
        ->assertJson(['ok' => true, 'checks' => ['base' => true, 'cache' => true]])
        ->assertJsonStructure(['ok', 'message', 'version', 'checks', 'at']);
});

it('répond 503 sans détail technique quand la base est indisponible', function () {
    DB::shouldReceive('select')->andThrow(new RuntimeException('connexion refusée : mot de passe xyz'));

    $res = $this->getJson('/api/v1/sante')
        ->assertStatus(503)
        ->assertJson(['ok' => false, 'checks' => ['base' => false]]);

    expect($res->getContent())->not->toContain('mot de passe');
});

it('garde la sonde de Laravel sur /up pour le déploiement', function () {
    $this->get('/up')->assertOk();
});
