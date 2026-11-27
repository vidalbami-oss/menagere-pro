/* Ménagère Pro HQ · types des entités et des événements (référence pour le back-end de l'application,
   les webhooks et une éventuelle migration TypeScript). Horodatages en millisecondes, montants en F CFA entiers. */

/* ===================== Événements reçus de l'application ===================== */
export type Role = 'menagere' | 'boutique' | 'grossiste' | 'preparateur' | 'livreur';
export type Profil = 'menage' | 'boutiquier' | 'grossiste' | 'preparateur' | 'livreur';
export type ModeListe = 'write' | 'photo' | 'scan' | 'voice';

/** Enveloppe commune. `id` unique côté émetteur : un doublon est ignoré (déduplication). */
export interface AppEvent<T extends EventType = EventType> {
  id: string;            // ≤ 80 caractères, ex. « k3x9a2f1 » ou UUID
  type: T;
  role?: Role | null;    // profil actif dans l'application au moment de l'événement
  at?: number;           // horodatage de l'appareil
  data: EventData[T];
}
/** Tel que rediffusé aux opérateurs (SSE « app-event », WebSocket, GET /api/events). */
export interface StoredEvent extends AppEvent {
  seq: number;           // ordre de réception, sert à la reprise (?after=seq, Last-Event-ID)
  source: 'app' | 'webhook';
  dossier?: string;      // dossier créé ou mis à jour
  feed?: { title: string; text: string; role: Role | Profil };
}

export type EventType = keyof EventData;
export interface EventData {
  inscription: { profil: Profil; data: InscriptionData; fichiers?: Record<string, string>; fichiersIds?: Record<string, string>; videoDuree?: number; statut?: string; envoyeLe?: string };
  profil_menage: { nom?: string; prenom?: string; email?: string; ville?: string; tel: string; otp: boolean; photo?: string | null; zone?: ZoneMenage | null; moment?: string; consigne?: string };
  commande: { id: string; client?: string; quartier?: string; total?: number; items?: unknown[] };
  commande_statut: { id: string; status: string };
  rupture: { to?: Role; kind?: string; title?: string; text?: string; item?: string; repl?: string; boutique?: string; auteur?: string };
  notification: { to: Role; kind?: string; title: string; text?: string; order?: string };
  chat: { thread: string; from: Role | 'operateur'; text: string; demo?: boolean };      // thread « 042.menagere-preparateur »
  liste_magique: { mode: ModeListe; text?: string; budget?: number; client?: string; tel?: string };
  liste_photo: { image: string | null };                                                  // data URL JPEG ≤ 600 Ko
  prix: { boutique: string; article: string; avant?: number; apres: number };
  dispo: { boutique: string; article: string; statut: 'rayon' | 'faible' | 'epuise' };
  lot: { id?: string; grossiste: string; nom: string; prix: number; stock: number };
  session: { role?: Role | null; ua?: string };
  /** Sonnerie des commandes : accusé de réception par l'acteur qui reçoit la commande. */
  sonnerie: { role: 'grossiste' | 'boutique' | 'preparateur' | 'livreur'; commande: string; statut: 'sonne' | 'acceptee' | 'coupee' | 'sans_reponse'; delaiS?: number };
}
export interface InscriptionData {
  // communs
  nom?: string; prenom?: string; tel?: string; commune?: string; adresse?: string; email?: string; ville?: string; otpOk?: boolean;
  // grossiste
  raison?: string; responsable?: string; geo?: string /* « GPS lat, lng (± m) » */; rccm?: string /* facultatif */;
  // boutique
  boutique?: string; gerant?: string; articles?: { nom: string; prix: string | number }[];
  // préparateur
  marche?: string; experience?: string;
  // livreur
  vehicule?: 'Moto' | 'Scooter' | 'Vélo'; immat?: string; permis?: string;
}
export interface ZoneMenage { commune: string; quartier?: string; repere?: string; geo?: string }

/* ===================== Entités (tables, voir schema.sql) ===================== */
export type StatutDossier = 'en_attente' | 'pieces' | 'valide' | 'refuse';
export interface Dossier { id: string; profil: Profil; statut: StatutDossier; nom: string; tel?: string; commune?: string; checks: Record<string, boolean>; created_at: number; updated_at: number; decided_by?: string; decided_at?: number; decision_motif?: string }
export interface Grossiste { dossier_id: string; raison_sociale: string; responsable?: string; adresse?: string; geo_lat?: number; geo_lng?: number; geo_precision_m?: number; rccm?: string | null; rccm_verifie: 0 | 1; rccm_verifie_par?: string; rccm_verifie_le?: number }
export interface Lot { id: string; grossiste: string; nom: string; prix: number; stock: number; updated_at: number }
export interface Boutique { dossier_id: string; nom: string; gerant?: string; adresse?: string; photo_file_id?: string }
export interface Article { id: number; dossier_id: string; nom: string; prix: number; prix_reference?: number; photo_file_id?: string; controle: 'a_controler' | 'accepte' | 'refuse' }
export interface Disponibilite { boutique: string; article: string; statut: 'rayon' | 'faible' | 'epuise'; updated_at: number }
export interface Menage { dossier_id: string; nom?: string; prenom?: string; email?: string; ville?: string; tel: string; otp_valide: 0 | 1; otp_valide_le?: number; photo?: string; zone_commune?: string; zone_quartier?: string; zone_repere?: string; zone_geo?: string; moment?: string; consigne?: string; dernier_mode?: ModeListe }
export interface ListeMagique { id: string; menage_tel?: string; client?: string; mode: ModeListe; texte?: string; photo?: string; budget?: number; at: number }
export interface Preparateur { dossier_id: string; marche?: string; experience?: string }
export interface Livreur { dossier_id: string; vehicule?: 'Moto' | 'Scooter' | 'Vélo'; immatriculation?: string; permis?: string; video_file_id?: string; video_duree_s?: number }
export interface Fichier { id: string; dossier_ref?: string; label: string; mime: string; taille: number; sha256: string; chemin: string; created_at: number }
export interface Rupture { id: string; at: number; from_role?: Role; auteur?: string; item: string; remplacement?: string; prevenus: number; acceptes: number; retires: number }
export interface AccuseReception { id: string; role: 'grossiste' | 'boutique' | 'preparateur' | 'livreur'; commande: string; statut: 'sonne' | 'acceptee' | 'coupee' | 'sans_reponse'; delai_s?: number; sonne_at: number; updated_at: number }
export interface ChatMessage { id: number; thread: string; from_role: Role | 'operateur'; text: string; masque: 0 | 1; at: number }

/* ===================== Opérateurs, RBAC, audit ===================== */
export type RoleOperateur = 'superviseur' | 'validation' | 'support' | 'logistique' | 'lecture';
export type Permission = '*' | 'etat.lire' | 'dossier.decider' | `dossier.decider:${Profil}` | 'rccm.verifier' | 'article.controler' | 'audit.lire' | 'chat.lire' | 'chat.intervenir' | 'rupture.relancer' | 'operateurs.gerer';
export interface Operateur { id: string; nom: string; email: string; role: RoleOperateur; espaces: ('*' | Profil)[]; zones: string[] /* ['*'] ou communes */; actif: boolean }
export interface AuditEntry { seq: number; at: number; operateur_id?: string; operateur: string; action: string; cible_type?: string; cible_id?: string; cible?: string; detail?: string; ip?: string; prev_hash: string; hash: string }

/* ===================== Décisions (POST /api/decisions) ===================== */
export type Decision =
  | { action: 'valider'; target: string; checks: Record<string, boolean>; reason?: string }
  | { action: 'demander' | 'refuser'; target: string; reason: string; checks?: Record<string, boolean> }
  | { action: 'rccm'; target: string }
  | { action: 'article'; target: string; articleId: number; ok: boolean; reason?: string }
  | { action: 'alerte'; target: string /* fil de chat ou id de rupture */; role?: string; reason: string };
/** Décision diffusée à l'application (SSE client=app) et au webhook sortant. */
export interface DecisionApp { target: string; role: Profil | Role | string; action: Decision['action']; reason?: string; operator: string; at: number; type?: 'decision'; profil?: Profil }
