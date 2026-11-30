-- Ménagère Pro HQ · schéma de la base (SQLite, node:sqlite).
-- Portable vers PostgreSQL : remplacer INTEGER PRIMARY KEY AUTOINCREMENT par BIGSERIAL, TEXT JSON par JSONB.
-- Horodatages : millisecondes depuis 1970 (INTEGER). Montants : francs CFA entiers.
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

-- Journal d'événements reçus de l'application (source de vérité, rejouable).
-- id = identifiant fourni par l'émetteur → déduplication ; seq = ordre de réception → reprise après coupure.
CREATE TABLE IF NOT EXISTS events (
  seq         INTEGER PRIMARY KEY AUTOINCREMENT,
  id          TEXT    NOT NULL UNIQUE,
  type        TEXT    NOT NULL,
  role        TEXT,
  source      TEXT    NOT NULL CHECK (source IN ('app', 'webhook', 'hq')),
  at          INTEGER NOT NULL,
  received_at INTEGER NOT NULL,
  data        TEXT    NOT NULL DEFAULT '{}'
);
CREATE INDEX IF NOT EXISTS events_type_at ON events (type, at);

-- Dossiers des 5 profils (partie commune) ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS dossiers (
  id          TEXT PRIMARY KEY,
  profil      TEXT NOT NULL CHECK (profil IN ('menage', 'boutiquier', 'grossiste', 'preparateur', 'livreur')),
  statut      TEXT NOT NULL DEFAULT 'en_attente' CHECK (statut IN ('en_attente', 'pieces', 'valide', 'refuse')),
  nom         TEXT NOT NULL,
  tel         TEXT,
  commune     TEXT,
  checks      TEXT NOT NULL DEFAULT '{}',      -- contrôles cochés par les opérateurs
  created_at  INTEGER NOT NULL,
  updated_at  INTEGER NOT NULL,
  decided_by  TEXT REFERENCES operateurs (id),
  decided_at  INTEGER,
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
  geo_lat          REAL,
  geo_lng          REAL,
  geo_precision_m  INTEGER,
  rccm             TEXT,                    -- NULL = non renseigné (facultatif)
  rccm_verifie     INTEGER NOT NULL DEFAULT 0,
  rccm_verifie_par TEXT REFERENCES operateurs (id),
  rccm_verifie_le  INTEGER
);
CREATE TABLE IF NOT EXISTS lots (
  id         TEXT PRIMARY KEY,
  grossiste  TEXT NOT NULL,
  nom        TEXT NOT NULL,
  prix       INTEGER NOT NULL CHECK (prix >= 0),
  stock      INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL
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
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  dossier_id      TEXT NOT NULL REFERENCES dossiers (id) ON DELETE CASCADE,
  nom             TEXT NOT NULL,
  prix            INTEGER NOT NULL CHECK (prix >= 0),
  prix_reference  INTEGER,
  photo_file_id   TEXT REFERENCES fichiers (id),
  controle        TEXT NOT NULL DEFAULT 'a_controler' CHECK (controle IN ('a_controler', 'accepte', 'refuse'))
);
CREATE TABLE IF NOT EXISTS disponibilites (
  boutique   TEXT NOT NULL,
  article    TEXT NOT NULL,
  statut     TEXT NOT NULL CHECK (statut IN ('rayon', 'faible', 'epuise')),
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (boutique, article)
);
CREATE TABLE IF NOT EXISTS prix_modifies (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  at       INTEGER NOT NULL,
  boutique TEXT NOT NULL,
  article  TEXT NOT NULL,
  avant    INTEGER,
  apres    INTEGER NOT NULL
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
  otp_valide_le INTEGER,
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
  budget     INTEGER,
  at         INTEGER NOT NULL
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
  video_duree_s   REAL
);

-- Pièces téléversées (photos, PDF, vidéo de la moto)
CREATE TABLE IF NOT EXISTS fichiers (
  id         TEXT PRIMARY KEY,
  dossier_ref TEXT,                          -- référence fournie par l'app avant la création du dossier
  label      TEXT NOT NULL,
  mime       TEXT NOT NULL,
  taille     INTEGER NOT NULL,
  sha256     TEXT NOT NULL,
  chemin     TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

-- Activité
CREATE TABLE IF NOT EXISTS commandes (
  id          TEXT PRIMARY KEY,
  client      TEXT,
  quartier    TEXT,
  montant     INTEGER NOT NULL DEFAULT 0,
  statut      TEXT NOT NULL DEFAULT 'verification',
  preparateur TEXT,
  livreur     TEXT,
  boutique    TEXT,
  articles    INTEGER NOT NULL DEFAULT 0,
  created_at  INTEGER NOT NULL,
  updated_at  INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS ruptures (
  id           TEXT PRIMARY KEY,
  at           INTEGER NOT NULL,
  from_role    TEXT,
  auteur       TEXT,
  item         TEXT NOT NULL,
  remplacement TEXT,
  prevenus     INTEGER NOT NULL DEFAULT 1,
  acceptes     INTEGER NOT NULL DEFAULT 0,
  retires      INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS notifications (
  id     INTEGER PRIMARY KEY AUTOINCREMENT,
  at     INTEGER NOT NULL,
  to_role TEXT NOT NULL,
  kind   TEXT,
  title  TEXT,
  text   TEXT
);
CREATE TABLE IF NOT EXISTS chat_messages (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  thread    TEXT NOT NULL,                   -- « 042.menagere-preparateur »
  from_role TEXT NOT NULL,                   -- rôle seulement : jamais de nom ni de numéro
  text      TEXT NOT NULL,
  masque    INTEGER NOT NULL DEFAULT 0,      -- un numéro ou un e-mail a été masqué
  at        INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS chat_thread ON chat_messages (thread, at);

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
  created_at    INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash   TEXT PRIMARY KEY,                 -- SHA-256 du jeton (le jeton lui-même n'est jamais stocké)
  operateur_id TEXT NOT NULL REFERENCES operateurs (id) ON DELETE CASCADE,
  created_at   INTEGER NOT NULL,
  expires_at   INTEGER NOT NULL,
  ip           TEXT,
  ua           TEXT
);
-- Journal d'audit : ajout seul, chaque ligne scelle la précédente (hash = SHA-256(prev_hash + contenu)).
CREATE TABLE IF NOT EXISTS audit (
  seq          INTEGER PRIMARY KEY AUTOINCREMENT,
  at           INTEGER NOT NULL,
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
CREATE TRIGGER IF NOT EXISTS audit_no_update BEFORE UPDATE ON audit BEGIN SELECT RAISE(ABORT, 'audit en ajout seul'); END;
CREATE TRIGGER IF NOT EXISTS audit_no_delete BEFORE DELETE ON audit BEGIN SELECT RAISE(ABORT, 'audit en ajout seul'); END;

-- Accusés de réception des commandes (sonnerie chez grossiste, boutique, préparateur, livreur)
CREATE TABLE IF NOT EXISTS accuses_reception (
  id        TEXT PRIMARY KEY,                -- rôle + commande
  role      TEXT NOT NULL CHECK (role IN ('grossiste', 'boutique', 'preparateur', 'livreur')),
  commande  TEXT NOT NULL,
  statut    TEXT NOT NULL CHECK (statut IN ('sonne', 'acceptee', 'coupee', 'sans_reponse')),
  delai_s   REAL,                            -- secondes entre la sonnerie et la réponse
  sonne_at  INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS accuses_statut ON accuses_reception (statut, updated_at);

-- Décisions à livrer à l'application (webhook sortant, avec nouvelles tentatives)
CREATE TABLE IF NOT EXISTS sortie_webhooks (
  id           TEXT PRIMARY KEY,
  payload      TEXT NOT NULL,
  tentatives   INTEGER NOT NULL DEFAULT 0,
  prochain_at  INTEGER NOT NULL,
  livre_at     INTEGER,
  derniere_erreur TEXT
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
  consentement_at  INTEGER,
  criblage         TEXT NOT NULL DEFAULT '[]', -- correspondances sur les listes de sanctions
  faux_positif     INTEGER NOT NULL DEFAULT 0, -- correspondance levée par la conformité
  risque           INTEGER NOT NULL DEFAULT 0,
  risque_niveau    TEXT NOT NULL DEFAULT 'faible' CHECK (risque_niveau IN ('faible', 'moyen', 'eleve')),
  statut_avant     TEXT,                       -- statut avant une suspension
  soumis_at        INTEGER,
  verifie_par      TEXT,
  verifie_at       INTEGER,
  motif            TEXT,
  updated_at       INTEGER NOT NULL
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
  montant    INTEGER,
  detail     TEXT,
  refs       TEXT NOT NULL DEFAULT '[]',        -- commandes ou sujets liés
  statut     TEXT NOT NULL DEFAULT 'ouverte' CHECK (statut IN ('ouverte', 'en_examen', 'classee', 'declaree')),
  traite_par TEXT,
  motif      TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS aml_statut ON aml_alertes (statut, created_at);
-- Déclarations de soupçon préparées pour la cellule de renseignement financier (CENTIF) : jamais modifiées
CREATE TABLE IF NOT EXISTS aml_declarations (
  id        TEXT PRIMARY KEY,
  alerte_id TEXT,
  sujet     TEXT,
  nom       TEXT,
  montant   INTEGER,
  contenu   TEXT NOT NULL,
  par       TEXT NOT NULL,
  at        INTEGER NOT NULL
);
CREATE TRIGGER IF NOT EXISTS decl_no_update BEFORE UPDATE ON aml_declarations BEGIN SELECT RAISE(ABORT, 'déclaration non modifiable'); END;
CREATE TRIGGER IF NOT EXISTS decl_no_delete BEFORE DELETE ON aml_declarations BEGIN SELECT RAISE(ABORT, 'déclaration non supprimable'); END;

-- Sécurité active (bouclier) : journal immuable des incidents et liste noire dynamique
CREATE TABLE IF NOT EXISTS security_logs (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  at       INTEGER NOT NULL,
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
CREATE TRIGGER IF NOT EXISTS security_logs_no_update BEFORE UPDATE ON security_logs BEGIN SELECT RAISE(ABORT, 'journal de sécurité non modifiable'); END;
CREATE TRIGGER IF NOT EXISTS security_logs_no_delete BEFORE DELETE ON security_logs WHEN old.at > (unixepoch() - 180 * 86400) * 1000 BEGIN SELECT RAISE(ABORT, 'journal de sécurité non supprimable avant 180 jours'); END;
CREATE TABLE IF NOT EXISTS security_bans (
  cle        TEXT PRIMARY KEY,                -- « ip:<adresse> » ou « op:<identifiant> »
  raison     TEXT NOT NULL,
  jusqua     INTEGER NOT NULL,                -- horodatage de fin (ms)
  created_at INTEGER NOT NULL,
  par        TEXT NOT NULL DEFAULT 'automatique'
);
