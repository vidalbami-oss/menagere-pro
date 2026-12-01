-- Ménagère Pro HQ · schéma de la base (PostgreSQL : Neon en production, PGlite en local).
-- Appliqué par backend/db.js à chaque changement de SCHEMA_VERSION : toutes les instructions sont rejouables.
-- Horodatages : millisecondes depuis 1970 (BIGINT). Montants : francs CFA entiers. JSON : TEXT (JSON.stringify).

-- Journal d'événements reçus de l'application (source de vérité, rejouable).
-- id = identifiant fourni par l'émetteur → déduplication ; seq = ordre de réception → reprise après coupure.
-- Les insertions passent sous un verrou (db.lock) : seq est attribué dans l'ordre de validation, aucun « trou » rattrapé plus tard.
CREATE TABLE IF NOT EXISTS events (
  seq         BIGSERIAL PRIMARY KEY,
  id          TEXT    NOT NULL UNIQUE,
  type        TEXT    NOT NULL,
  role        TEXT,
  source      TEXT    NOT NULL CHECK (source IN ('app', 'webhook', 'hq')),
  at          BIGINT  NOT NULL,
  received_at BIGINT  NOT NULL,
  data        TEXT    NOT NULL DEFAULT '{}'
);
CREATE INDEX IF NOT EXISTS events_type_at ON events (type, at);

-- Opérateurs, sessions, audit ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS operateurs (
  id            TEXT PRIMARY KEY,
  nom           TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  role          TEXT NOT NULL CHECK (role IN ('superviseur', 'validation', 'support', 'logistique', 'conformite', 'lecture')),
  espaces       TEXT NOT NULL DEFAULT '["*"]',   -- ["*"] ou ["grossiste","boutiquier",…]
  zones         TEXT NOT NULL DEFAULT '["*"]',   -- ["*"] ou ["Cocody","Plateau",…]
  actif         INTEGER NOT NULL DEFAULT 1,
  password_hash TEXT NOT NULL,                   -- scrypt
  created_at    BIGINT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS operateurs_email_ci ON operateurs (lower(email));

-- Pièces téléversées (photos, PDF, vidéo de la moto). Contenu : Vercel Blob privé (production) ou disque local,
-- découpé en morceaux (fichier_parts) : une requête vers une fonction Vercel est limitée à 4,5 Mo.
CREATE TABLE IF NOT EXISTS fichiers (
  id          TEXT PRIMARY KEY,
  dossier_ref TEXT,                          -- référence fournie par l'app avant la création du dossier
  label       TEXT NOT NULL,
  mime        TEXT NOT NULL,
  taille      BIGINT NOT NULL,               -- taille annoncée (morceaux en cours) puis taille reçue
  sha256      TEXT NOT NULL,                 -- fichier en un morceau : SHA-256 du contenu ; sinon SHA-256 des empreintes des morceaux
  chemin      TEXT NOT NULL,                 -- stockage : « blob » ou « disque »
  complet     INTEGER NOT NULL DEFAULT 1,
  ip          TEXT,
  created_at  BIGINT NOT NULL
);
CREATE TABLE IF NOT EXISTS fichier_parts (
  fichier_id TEXT NOT NULL REFERENCES fichiers (id) ON DELETE CASCADE,
  n          INTEGER NOT NULL,
  taille     BIGINT NOT NULL,
  sha256     TEXT NOT NULL,
  cle        TEXT NOT NULL,                  -- chemin privé dans le stockage (jamais exposé)
  PRIMARY KEY (fichier_id, n)
);

-- Dossiers des 5 profils (partie commune) ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS dossiers (
  id          TEXT PRIMARY KEY,
  profil      TEXT NOT NULL CHECK (profil IN ('menage', 'boutiquier', 'grossiste', 'preparateur', 'livreur')),
  statut      TEXT NOT NULL DEFAULT 'en_attente' CHECK (statut IN ('en_attente', 'pieces', 'valide', 'refuse')),
  nom         TEXT NOT NULL,
  tel         TEXT,
  commune     TEXT,
  checks      TEXT NOT NULL DEFAULT '{}',      -- contrôles cochés par les opérateurs
  created_at  BIGINT NOT NULL,
  updated_at  BIGINT NOT NULL,
  decided_by  TEXT REFERENCES operateurs (id),
  decided_at  BIGINT,
  decision_motif TEXT
);
CREATE INDEX IF NOT EXISTS dossiers_profil_statut ON dossiers (profil, statut);
CREATE INDEX IF NOT EXISTS dossiers_tel ON dossiers (tel);

-- Grossistes : localisation, registre du commerce facultatif + statut vérifié
CREATE TABLE IF NOT EXISTS grossistes (
  dossier_id       TEXT PRIMARY KEY REFERENCES dossiers (id) ON DELETE CASCADE,
  raison_sociale   TEXT NOT NULL,
  responsable      TEXT,
  adresse          TEXT,
  geo_lat          DOUBLE PRECISION,
  geo_lng          DOUBLE PRECISION,
  geo_precision_m  INTEGER,
  rccm             TEXT,                    -- NULL = non renseigné (facultatif)
  rccm_verifie     INTEGER NOT NULL DEFAULT 0,
  rccm_verifie_par TEXT REFERENCES operateurs (id),
  rccm_verifie_le  BIGINT
);
CREATE TABLE IF NOT EXISTS lots (
  id         TEXT PRIMARY KEY,
  grossiste  TEXT NOT NULL,
  nom        TEXT NOT NULL,
  prix       BIGINT NOT NULL CHECK (prix >= 0),
  stock      BIGINT NOT NULL DEFAULT 0,
  updated_at BIGINT NOT NULL
);

-- Boutiques : photo de la boutique, articles (photo + prix), disponibilités en temps réel
CREATE TABLE IF NOT EXISTS boutiques (
  dossier_id    TEXT PRIMARY KEY REFERENCES dossiers (id) ON DELETE CASCADE,
  nom           TEXT NOT NULL,
  gerant        TEXT,
  adresse       TEXT,
  photo_file_id TEXT REFERENCES fichiers (id)
);
CREATE TABLE IF NOT EXISTS articles (
  id              BIGSERIAL PRIMARY KEY,
  dossier_id      TEXT NOT NULL REFERENCES dossiers (id) ON DELETE CASCADE,
  nom             TEXT NOT NULL,
  prix            BIGINT NOT NULL CHECK (prix >= 0),
  prix_reference  BIGINT,
  photo_file_id   TEXT REFERENCES fichiers (id),
  controle        TEXT NOT NULL DEFAULT 'a_controler' CHECK (controle IN ('a_controler', 'accepte', 'refuse'))
);
CREATE TABLE IF NOT EXISTS disponibilites (
  boutique   TEXT NOT NULL,
  article    TEXT NOT NULL,
  statut     TEXT NOT NULL CHECK (statut IN ('rayon', 'faible', 'epuise')),
  updated_at BIGINT NOT NULL,
  PRIMARY KEY (boutique, article)
);
CREATE TABLE IF NOT EXISTS prix_modifies (
  id       BIGSERIAL PRIMARY KEY,
  at       BIGINT NOT NULL,
  boutique TEXT NOT NULL,
  article  TEXT NOT NULL,
  avant    BIGINT,
  apres    BIGINT NOT NULL
);

-- Ménages : OTP téléphone (sans mot de passe), vérification facultative photo / zone
CREATE TABLE IF NOT EXISTS menages (
  dossier_id    TEXT PRIMARY KEY REFERENCES dossiers (id) ON DELETE CASCADE,
  nom           TEXT,
  prenom        TEXT,
  email         TEXT,
  ville         TEXT,
  tel           TEXT NOT NULL UNIQUE,
  otp_valide    INTEGER NOT NULL DEFAULT 0,
  otp_valide_le BIGINT,
  photo         TEXT,                        -- image réduite (data URL ≤ 300 Ko) ou identifiant de fichier
  zone_commune  TEXT,
  zone_quartier TEXT,
  zone_repere   TEXT,
  zone_geo      TEXT,
  moment        TEXT,
  consigne      TEXT,
  dernier_mode  TEXT CHECK (dernier_mode IN ('write', 'photo', 'scan', 'voice'))
);
CREATE TABLE IF NOT EXISTS listes_magiques (
  id         TEXT PRIMARY KEY,
  menage_tel TEXT,
  client     TEXT,
  mode       TEXT NOT NULL CHECK (mode IN ('write', 'photo', 'scan', 'voice')),
  texte      TEXT,
  photo      TEXT,                           -- JPEG jointe (mode photo)
  budget     BIGINT,
  at         BIGINT NOT NULL
);

-- Préparateurs et livreurs
CREATE TABLE IF NOT EXISTS preparateurs (
  dossier_id TEXT PRIMARY KEY REFERENCES dossiers (id) ON DELETE CASCADE,
  marche     TEXT,
  experience TEXT
);
CREATE TABLE IF NOT EXISTS livreurs (
  dossier_id      TEXT PRIMARY KEY REFERENCES dossiers (id) ON DELETE CASCADE,
  vehicule        TEXT CHECK (vehicule IN ('Moto', 'Scooter', 'Vélo')),
  immatriculation TEXT,
  permis          TEXT,
  video_file_id   TEXT REFERENCES fichiers (id),
  video_duree_s   DOUBLE PRECISION
);

-- Activité
CREATE TABLE IF NOT EXISTS commandes (
  id          TEXT PRIMARY KEY,
  client      TEXT,
  quartier    TEXT,
  montant     BIGINT NOT NULL DEFAULT 0,
  statut      TEXT NOT NULL DEFAULT 'verification',
  preparateur TEXT,
  livreur     TEXT,
  boutique    TEXT,
  articles    INTEGER NOT NULL DEFAULT 0,
  created_at  BIGINT NOT NULL,
  updated_at  BIGINT NOT NULL
);
CREATE TABLE IF NOT EXISTS ruptures (
  id           TEXT PRIMARY KEY,
  at           BIGINT NOT NULL,
  from_role    TEXT,
  auteur       TEXT,
  item         TEXT NOT NULL,
  remplacement TEXT,
  prevenus     INTEGER NOT NULL DEFAULT 1,
  acceptes     INTEGER NOT NULL DEFAULT 0,
  retires      INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS notifications (
  id      BIGSERIAL PRIMARY KEY,
  at      BIGINT NOT NULL,
  to_role TEXT NOT NULL,
  kind    TEXT,
  title   TEXT,
  text    TEXT
);
CREATE TABLE IF NOT EXISTS chat_messages (
  id        BIGSERIAL PRIMARY KEY,
  thread    TEXT NOT NULL,                   -- « 042.menagere-preparateur »
  from_role TEXT NOT NULL,                   -- rôle seulement : jamais de nom ni de numéro
  text      TEXT NOT NULL,
  masque    INTEGER NOT NULL DEFAULT 0,      -- un numéro ou un e-mail a été masqué
  at        BIGINT NOT NULL
);
CREATE INDEX IF NOT EXISTS chat_thread ON chat_messages (thread, at);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash   TEXT PRIMARY KEY,                 -- SHA-256 du jeton (le jeton lui-même n'est jamais stocké)
  operateur_id TEXT NOT NULL REFERENCES operateurs (id) ON DELETE CASCADE,
  created_at   BIGINT NOT NULL,
  expires_at   BIGINT NOT NULL,
  ip           TEXT,
  ua           TEXT
);
-- Journal d'audit : ajout seul, chaque ligne scelle la précédente (hash = SHA-256(prev_hash + contenu)).
-- L'écriture se fait sous verrou (db.lock('audit')) : deux instances ne peuvent pas chaîner sur la même ligne.
CREATE TABLE IF NOT EXISTS audit (
  seq          BIGSERIAL PRIMARY KEY,
  at           BIGINT NOT NULL,
  operateur_id TEXT,
  operateur    TEXT NOT NULL,
  action       TEXT NOT NULL,
  cible_type   TEXT,
  cible_id     TEXT,
  cible        TEXT,
  detail       TEXT,
  ip           TEXT,
  prev_hash    TEXT NOT NULL,
  hash         TEXT NOT NULL UNIQUE
);
CREATE OR REPLACE FUNCTION hq_refus() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION '%', TG_ARGV[0]; END $$;
CREATE OR REPLACE TRIGGER audit_no_update BEFORE UPDATE ON audit FOR EACH ROW EXECUTE FUNCTION hq_refus('audit en ajout seul');
CREATE OR REPLACE TRIGGER audit_no_delete BEFORE DELETE ON audit FOR EACH ROW EXECUTE FUNCTION hq_refus('audit en ajout seul');
CREATE OR REPLACE TRIGGER audit_no_truncate BEFORE TRUNCATE ON audit FOR EACH STATEMENT EXECUTE FUNCTION hq_refus('audit en ajout seul');

-- Accusés de réception des commandes (sonnerie chez grossiste, boutique, préparateur, livreur)
CREATE TABLE IF NOT EXISTS accuses_reception (
  id         TEXT PRIMARY KEY,                -- rôle + commande
  role       TEXT NOT NULL CHECK (role IN ('grossiste', 'boutique', 'preparateur', 'livreur')),
  commande   TEXT NOT NULL,
  statut     TEXT NOT NULL CHECK (statut IN ('sonne', 'acceptee', 'coupee', 'sans_reponse')),
  delai_s    DOUBLE PRECISION,                -- secondes entre la sonnerie et la réponse
  sonne_at   BIGINT NOT NULL,
  updated_at BIGINT NOT NULL
);
CREATE INDEX IF NOT EXISTS accuses_statut ON accuses_reception (statut, updated_at);

-- Décisions à livrer à l'application (webhook sortant, avec nouvelles tentatives)
CREATE TABLE IF NOT EXISTS sortie_webhooks (
  id              TEXT PRIMARY KEY,
  payload         TEXT NOT NULL,
  tentatives      INTEGER NOT NULL DEFAULT 0,
  prochain_at     BIGINT NOT NULL,
  livre_at        BIGINT,
  derniere_erreur TEXT
);
-- Décisions diffusées aux appareils de l'application (flux /api/stream?client=app, lu en base par chaque instance)
CREATE TABLE IF NOT EXISTS app_decisions (
  seq     BIGSERIAL PRIMARY KEY,
  at      BIGINT NOT NULL,
  payload TEXT NOT NULL
);
-- Présence (qui est connecté) : chaque sondage d'un opérateur ou flux d'un appareil met à jour vu_at
CREATE TABLE IF NOT EXISTS presence (
  cle    TEXT PRIMARY KEY,                    -- « hq:<opérateur> » ou « app:<empreinte de l'appareil> »
  groupe TEXT NOT NULL CHECK (groupe IN ('hq', 'app')),
  vu_at  BIGINT NOT NULL
);

-- Conformité · KYC (connaissance du client) -------------------------------------------------------
-- Un sujet = un profil + un numéro de téléphone (« menage|0712345678 »).
-- Niveaux : 1 téléphone vérifié (OTP) · 2 identité vérifiée · 3 entreprise vérifiée (grossiste, boutique).
-- Conservation : 10 ans après la fin de la relation (réglementation anti-blanchiment) ; aucune suppression ici.
CREATE TABLE IF NOT EXISTS kyc (
  sujet            TEXT PRIMARY KEY,
  profil           TEXT NOT NULL CHECK (profil IN ('menage', 'boutiquier', 'grossiste', 'preparateur', 'livreur')),
  tel              TEXT NOT NULL,
  nom              TEXT,
  dossier_id       TEXT,
  niveau           INTEGER NOT NULL DEFAULT 1 CHECK (niveau BETWEEN 1 AND 3),
  statut           TEXT NOT NULL DEFAULT 'non_commence' CHECK (statut IN ('non_commence', 'en_verification', 'verifie', 'refuse', 'suspendu')),
  naissance        TEXT,                       -- AAAA-MM-JJ
  nationalite      TEXT,
  piece_type       TEXT,
  piece_num        TEXT,
  piece_expiration TEXT,                       -- AAAA-MM-JJ
  ppe              TEXT,                       -- Non · Oui, moi · Oui, un proche
  ppe_fonction     TEXT,
  fonds            TEXT,                       -- origine principale des fonds (professionnels)
  geste            TEXT,                       -- consigne de vivacité donnée pour le selfie
  fichiers         TEXT NOT NULL DEFAULT '{}', -- { piece, selfie } → identifiants de fichiers
  consentement_at  BIGINT,
  criblage         TEXT NOT NULL DEFAULT '[]', -- correspondances sur les listes de sanctions
  faux_positif     INTEGER NOT NULL DEFAULT 0, -- correspondance levée par la conformité
  risque           INTEGER NOT NULL DEFAULT 0,
  risque_niveau    TEXT NOT NULL DEFAULT 'faible' CHECK (risque_niveau IN ('faible', 'moyen', 'eleve')),
  statut_avant     TEXT,                       -- statut avant une suspension
  soumis_at        BIGINT,
  verifie_par      TEXT,
  verifie_at       BIGINT,
  motif            TEXT,
  updated_at       BIGINT NOT NULL
);
CREATE INDEX IF NOT EXISTS kyc_piece ON kyc (piece_num);
CREATE INDEX IF NOT EXISTS kyc_statut ON kyc (statut, risque);

-- Conformité · AML (lutte contre le blanchiment) : alertes produites par les règles de surveillance
CREATE TABLE IF NOT EXISTS aml_alertes (
  id         TEXT PRIMARY KEY,
  cle        TEXT NOT NULL UNIQUE,              -- évite la même alerte deux fois (règle + sujet + période)
  regle      TEXT NOT NULL,
  gravite    TEXT NOT NULL CHECK (gravite IN ('faible', 'moyenne', 'elevee')),
  sujet      TEXT,
  nom        TEXT,
  profil     TEXT,
  montant    BIGINT,
  detail     TEXT,
  refs       TEXT NOT NULL DEFAULT '[]',        -- commandes ou sujets liés
  statut     TEXT NOT NULL DEFAULT 'ouverte' CHECK (statut IN ('ouverte', 'en_examen', 'classee', 'declaree')),
  traite_par TEXT,
  motif      TEXT,
  created_at BIGINT NOT NULL,
  updated_at BIGINT NOT NULL
);
CREATE INDEX IF NOT EXISTS aml_statut ON aml_alertes (statut, created_at);
-- Déclarations de soupçon préparées pour la cellule de renseignement financier (CENTIF) : jamais modifiées
CREATE TABLE IF NOT EXISTS aml_declarations (
  id        TEXT PRIMARY KEY,
  alerte_id TEXT,
  sujet     TEXT,
  nom       TEXT,
  montant   BIGINT,
  contenu   TEXT NOT NULL,
  par       TEXT NOT NULL,
  at        BIGINT NOT NULL
);
CREATE OR REPLACE TRIGGER decl_no_update BEFORE UPDATE ON aml_declarations FOR EACH ROW EXECUTE FUNCTION hq_refus('déclaration non modifiable');
CREATE OR REPLACE TRIGGER decl_no_delete BEFORE DELETE ON aml_declarations FOR EACH ROW EXECUTE FUNCTION hq_refus('déclaration non supprimable');

-- Sécurité active (bouclier) : journal immuable des incidents, liste noire dynamique et compteurs partagés
CREATE TABLE IF NOT EXISTS security_logs (
  id       BIGSERIAL PRIMARY KEY,
  at       BIGINT NOT NULL,
  severite TEXT NOT NULL CHECK (severite IN ('info', 'avertissement', 'critique')),
  type     TEXT NOT NULL,                     -- brute_force, injection, scan, ban, signature_webhook…
  ip       TEXT,
  user_id  TEXT,                              -- opérateur ou compte visé (e-mail haché pour les échecs de connexion)
  route    TEXT,
  payload  TEXT,                              -- extrait bloqué, tronqué, mots de passe masqués
  action   TEXT NOT NULL                      -- bloqué, compte verrouillé, IP bannie, session révoquée…
);
CREATE INDEX IF NOT EXISTS security_logs_at ON security_logs (at);
CREATE INDEX IF NOT EXISTS security_logs_ip ON security_logs (ip, at);
CREATE OR REPLACE FUNCTION hq_security_logs_garde() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN RAISE EXCEPTION 'journal de sécurité non modifiable'; END IF;
  IF OLD.at > (extract(epoch FROM now()) - 180 * 86400) * 1000 THEN RAISE EXCEPTION 'journal de sécurité non supprimable avant 180 jours'; END IF;
  RETURN OLD;
END $$;
CREATE OR REPLACE TRIGGER security_logs_no_update BEFORE UPDATE ON security_logs FOR EACH ROW EXECUTE FUNCTION hq_security_logs_garde();
CREATE OR REPLACE TRIGGER security_logs_no_delete BEFORE DELETE ON security_logs FOR EACH ROW EXECUTE FUNCTION hq_security_logs_garde();
CREATE TABLE IF NOT EXISTS security_bans (
  cle        TEXT PRIMARY KEY,                -- « ip:<adresse> » ou « op:<identifiant> »
  raison     TEXT NOT NULL,
  jusqua     BIGINT NOT NULL,                 -- horodatage de fin (ms)
  created_at BIGINT NOT NULL,
  par        TEXT NOT NULL DEFAULT 'automatique'
);
-- Compteurs à fenêtre glissante du bouclier (débit, échecs, alertes, volume téléversé), partagés entre instances.
-- n = 1 par requête, ou un nombre d'octets. Lignes de plus de 25 h supprimées par la maintenance.
CREATE TABLE IF NOT EXISTS security_hits (
  id  BIGSERIAL PRIMARY KEY,
  cle TEXT   NOT NULL,
  at  BIGINT NOT NULL,
  n   BIGINT NOT NULL DEFAULT 1
);
CREATE INDEX IF NOT EXISTS security_hits_cle_at ON security_hits (cle, at);
CREATE INDEX IF NOT EXISTS security_hits_at ON security_hits (at);

-- Codes de vérification (OTP) envoyés par WhatsApp (backend/otp.js) : un code actif par numéro.
-- cle = HMAC du numéro, code_hash = HMAC du code : ni numéro ni code en clair. Lignes expirées purgées par la maintenance.
CREATE TABLE IF NOT EXISTS otp_codes (
  cle        TEXT    PRIMARY KEY,
  code_hash  TEXT    NOT NULL,
  expire_at  BIGINT  NOT NULL,
  essais     INTEGER NOT NULL DEFAULT 0,
  envoye_at  BIGINT  NOT NULL
);
CREATE INDEX IF NOT EXISTS otp_codes_expire ON otp_codes (expire_at);

-- Sessions de l'application (audit C1, C3, H7) : délivrées par le HQ après un code vérifié (téléphone ou e-mail)
-- ou une connexion Google. token_hash = SHA-256 du jeton (jamais stocké en clair).
-- tel : 10 chiffres ; tel_verifie = 1 seulement si le code a été reçu sur ce numéro.
CREATE TABLE IF NOT EXISTS app_sessions (
  token_hash  TEXT    PRIMARY KEY,
  tel         TEXT,
  tel_verifie INTEGER NOT NULL DEFAULT 0,
  email       TEXT,
  created_at  BIGINT  NOT NULL,
  expires_at  BIGINT  NOT NULL,
  vu_at       BIGINT
);
CREATE INDEX IF NOT EXISTS app_sessions_tel ON app_sessions (tel);
CREATE INDEX IF NOT EXISTS app_sessions_expire ON app_sessions (expires_at);
-- destinataire d'une décision envoyée à l'application : numéro (10 chiffres) de la personne concernée ;
-- NULL = message sans donnée personnelle (intervention de l'équipe dans un fil de discussion)
ALTER TABLE app_decisions ADD COLUMN IF NOT EXISTS dest TEXT;
CREATE INDEX IF NOT EXISTS app_decisions_dest ON app_decisions (dest, seq);
