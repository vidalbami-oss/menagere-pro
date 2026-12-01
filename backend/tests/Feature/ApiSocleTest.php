<?php

it('répond en français à un téléphone réglé en français', function () {
    $this->getJson('/api/v1/sante', ['Accept-Language' => 'fr-CI,fr;q=0.9'])
        ->assertHeader('Content-Language', 'fr')
        ->assertJson(['message' => 'Ménagère Pro répond.']);
});

it('répond en français quand aucune langue n’est demandée', function () {
    $this->getJson('/api/v1/sante', ['Accept-Language' => ''])
        ->assertHeader('Content-Language', 'fr');
});

it('répond en anglais avec Accept-Language ou ?lang=en', function () {
    $this->getJson('/api/v1/sante', ['Accept-Language' => 'en-GB,en;q=0.9'])
        ->assertHeader('Content-Language', 'en')
        ->assertJson(['message' => 'Ménagère Pro is up.']);

    $this->getJson('/api/v1/sante?lang=en')->assertHeader('Content-Language', 'en');
});

it('ignore une langue non prise en charge', function () {
    $this->getJson('/api/v1/sante?lang=de', ['Accept-Language' => 'de'])
        ->assertHeader('Content-Language', 'fr');
});

it('renvoie une erreur 404 en JSON traduite pour une route inconnue', function () {
    $this->getJson('/api/v1/nexiste-pas', ['Accept-Language' => 'fr-CI,fr;q=0.9'])
        ->assertNotFound()
        ->assertExactJson(['message' => 'Cette adresse n’existe pas.']);
});

it('traduit aussi l’erreur d’une route inconnue', function () {
    $this->getJson('/api/v1/nexiste-pas?lang=en')
        ->assertNotFound()
        ->assertHeader('Content-Language', 'en')
        ->assertExactJson(['message' => 'This address does not exist.']);
});

it('ajoute les en-têtes de sécurité aux réponses de l’API', function () {
    $this->getJson('/api/v1/sante')
        ->assertHeader('X-Content-Type-Options', 'nosniff')
        ->assertHeader('X-Frame-Options', 'DENY')
        ->assertHeader('Cache-Control', 'no-store, private');
});

it('refuse l’ancienne route /api/user sans jeton', function () {
    $this->getJson('/api/user')->assertNotFound();
});
