# Procédure en cas d'incident de sécurité ou de violation de données

Document interne · Ménagère Pro · version 1.0

Base légale : loi n° 2013-450 du 19 juin 2013 relative à la protection des données à caractère personnel, contrôle de l'ARTCI. **Délais et modalités de notification : à faire valider par le conseil juridique de l'entreprise.**

## 1. Rôles
- **Responsable de l'incident** : <!-- à compléter : nom, téléphone, suppléant --> décide, coordonne, notifie.
- **Référent technique** : <!-- à compléter --> contient l'incident, préserve les traces.
- **Référent données personnelles** : <!-- à compléter --> évalue le risque pour les personnes, prépare les notifications.

## 2. Dans la première heure : contenir
1. Couper l'accès compromis : révoquer les sessions HQ (désactiver le compte opérateur concerné), changer `APP_KEY`, `SERVER_SECRET`, `WEBHOOK_SECRET`, `APP_WEBHOOK_SECRET` et les clés du prestataire de paiement.
2. Vérifier l'intégrité du journal d'audit HQ (`/api/audit/verify`) et en exporter une copie.
3. Préserver les traces : journaux serveur, journaux Vercel (`vercel logs`), base Neon (branche de sauvegarde horodatée ou restauration à un instant donné), tables `audit` et `security_logs`.
4. Si le site public est en cause : republier une version saine (`git revert` du commit fautif, puis push sur `main`).

## 3. Dans les 24 heures : évaluer
- Quelles données (identité, pièces KYC, téléphones, adresses, transactions) ? Combien de personnes ? Données chiffrées ou non ?
- Risque pour les personnes : usurpation d'identité, fraude Mobile Money, atteinte à la sécurité physique (adresses).
- Inscrire l'incident au registre ci-dessous, même s'il n'est pas notifié.

## 4. Notifier
- **ARTCI** : sans délai indu, dans le délai fixé par la réglementation en vigueur. <!-- à confirmer par le juriste --> Contenu : nature de la violation, catégories et nombre de personnes, conséquences probables, mesures prises, contact.
- **Personnes concernées** : lorsque le risque est élevé, par SMS et dans l'application, en langage clair, avec les mesures à prendre (vigilance sur les appels se présentant comme Ménagère Pro, ne jamais donner son code Mobile Money).
- **Prestataire de paiement et opérateurs** : en cas de fraude transactionnelle.
- **Partenaires** (boutiques, grossistes) si leurs données sont touchées.

## 5. Après l'incident
- Analyse de cause, correctif, test, mise à jour de `AUDIT-SECURITE.md`.
- Retour d'expérience sous 15 jours.

## Registre des incidents

| Date | Nature | Données / personnes | Notifié ARTCI | Notifié personnes | Mesures |
|---|---|---|---|---|---|
| | | | | | |
