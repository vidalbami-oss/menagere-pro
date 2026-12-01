/* Ménagère Pro · types de l'API (canal application et opérateurs), tirés de pilotage/backend (events.js, otp.js,
   files.js, decisions.js, aml.js, security.js, types.d.ts). Horodatages en ms, montants en F CFA entiers. */

/* ===================== Communs ===================== */
export interface ApiError { ok: false; error: string; [k: string]: unknown }
export type Role = 'menagere' | 'boutique' | 'grossiste' | 'preparateur' | 'livreur';
export type Profil = 'menage' | 'boutiquier' | 'grossiste' | 'preparateur' | 'livreur';
export const ROLE_PROFIL: Record<Role, Profil> = { menagere: 'menage', boutique: 'boutiquier', grossiste: 'grossiste', preparateur: 'preparateur', livreur: 'livreur' };
export type ModeListe = 'write' | 'photo' | 'scan' | 'voice';

/* ===================== OTP ===================== */
/** Numéro ivoirien : 10 chiffres commençant par 01, 05, 07, 21, 25 ou 27, préfixe +225 / 00225 / 225 facultatif. */
export const TELEPHONE_CI = /^(?:(?:\+|00)?225)?(01|05|07|21|25|27)\d{8}$/; // après suppression des espaces, points, tirets, parenthèses
export interface OtpSendRequest { phone: string; lang?: 'fr' | 'en' }
export interface OtpSendResponse { ok: true; canal: 'sms' | 'whatsapp'; expiresIn: number /* secondes */ }
export interface OtpVerifyRequest { phone: string; code: string /* /^\d{6}$/ */ }
export interface OtpVerifyResponse { ok: true }
export interface OtpVerifyError extends ApiError { restants?: number }

/* ===================== Événements (POST /api/events) ===================== */
export interface AppEvent<T extends EventType = EventType> {
  id?: string;            // ≤ 80 caractères, unique : sert à la déduplication (UUID conseillé)
  type: T;
  role?: Role | null;
  at?: number;
  data: EventData[T];     // 600 000 caractères JSON au plus
}
export type EventType = keyof EventData;
export interface InscriptionData {
  nom?: string; prenom?: string; tel?: string; commune?: string; adresse?: string; email?: string; ville?: string; otpOk?: boolean;
  raison?: string; responsable?: string; geo?: string /* « lat, lng (± m) » */; rccm?: string;           // grossiste
  boutique?: string; gerant?: string; articles?: { nom: string; prix: string | number }[];             // boutique
  marche?: string; experience?: string;                                                                // préparateur
  vehicule?: 'Moto' | 'Scooter' | 'Vélo'; immat?: string; permis?: string;                             // livreur
  // identité (KYC) des professionnels, facultatif
  naissance?: string; nationalite?: string; pieceType?: string; pieceNum?: string; expiration?: string;
  ppe?: string; ppeFonction?: string; fonds?: string; geste?: string; consentKyc?: boolean;
}
export interface ZoneMenage { commune: string; quartier?: string; repere?: string; geo?: string }
export interface KycData {
  profil: Profil; tel: string /* ≥ 8 chiffres */; nom?: string; naissance?: string /* AAAA-MM-JJ */; nationalite?: string;
  pieceType?: string; pieceNum?: string; expiration?: string; ppe?: string; ppeFonction?: string; fonds?: string; geste?: string;
  consentement?: boolean; fichiersIds?: { piece?: string; selfie?: string } /* ids F-… de POST /api/uploads */;
}
export interface EventData {
  inscription: { profil: Profil; data: InscriptionData; fichiersIds?: Record<string, string> /* id_doc, selfie, photo_boutique, art_<i>, video_moto */; videoDuree?: number; statut?: string; envoyeLe?: string };
  kyc: KycData;
  profil_menage: { tel: string; nom?: string; prenom?: string; email?: string; ville?: string; otp?: boolean; photo?: string | null; zone?: ZoneMenage | null; moment?: string; consigne?: string };
  commande: { id: string; client?: string; quartier?: string; total?: number; items?: unknown[] };
  commande_statut: { id: string; status: string };
  rupture: { item?: string; title?: string; to?: Role; kind?: string; text?: string; repl?: string; boutique?: string; auteur?: string }; // item ou title obligatoire
  notification: { title: string; to?: Role; kind?: string; text?: string; order?: string };
  chat: { thread: string; from: Role | 'operateur'; text: string; demo?: boolean };
  liste_magique: { mode: ModeListe; text?: string; budget?: number; client?: string; tel?: string };
  liste_photo: { image: string | null /* data URL JPEG ≤ 600 Ko */ };
  prix: { boutique: string; article: string; apres: number; avant?: number };
  dispo: { boutique: string; article: string; statut: 'rayon' | 'faible' | 'epuise' };
  lot: { grossiste: string; nom: string; id?: string; prix?: number; stock?: number };
  session: { role?: Role | null; ua?: string };
  sonnerie: { role: 'grossiste' | 'boutique' | 'preparateur' | 'livreur'; commande: string; statut: 'sonne' | 'acceptee' | 'coupee' | 'sans_reponse'; delaiS?: number };
}
export interface EventsResponse { ok: true; received: number; duplicates: number; rejected: { id?: string; error: string }[] }

/* ===================== Pièces (POST /api/uploads) ===================== */
export const UPLOAD_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'application/pdf', 'video/mp4', 'video/quicktime', 'video/webm'] as const;
export type UploadMime = typeof UPLOAD_TYPES[number];
export const UPLOAD_LIMITS_MB = { image: 15, pdf: 15, video: 60, morceauVercel: 4.4, morceauConseille: 3.5 };
export interface UploadResponse { ok: true; id: string /* F-[a-f0-9]{20} */; size: number; mime: UploadMime; received: number; complete: boolean; next: number | null }

/* ===================== Décisions reçues (SSE event « decision ») ===================== */
export type DecisionAction = 'valider' | 'refuser' | 'demander' | 'alerte' | 'rccm' | 'article' | 'kyc' | 'kyc_refus' | 'suspendre' | 'reactiver';
export interface DecisionApp {
  target: string;          // DOS-… (dossier), « <profil>|<tel> » (KYC), fil de chat ou id de rupture
  role: Profil | Role | string;
  action: DecisionAction;
  reason?: string;
  operator: string;
  at: number;
  niveau?: number; statut?: string; // KYC
}
export type WebhookDecision = DecisionApp & { type: 'decision'; profil: Profil | string };

/* ===================== Opérateurs (HQ interne) ===================== */
export type RoleOperateur = 'superviseur' | 'validation' | 'conformite' | 'support' | 'logistique' | 'lecture';
export const PERMISSIONS_PAR_ROLE: Record<RoleOperateur, string[]> = {
  superviseur: ['*'],
  validation: ['etat.lire', 'dossier.decider', 'rccm.verifier', 'article.controler', 'audit.lire', 'chat.lire', 'kyc.lire', 'kyc.verifier'],
  conformite: ['etat.lire', 'kyc.lire', 'kyc.verifier', 'aml.lire', 'aml.traiter', 'aml.declarer', 'audit.lire'],
  support: ['etat.lire', 'chat.lire', 'chat.intervenir', 'rupture.relancer', 'audit.lire'],
  logistique: ['etat.lire', 'dossier.decider:livreur', 'dossier.decider:preparateur', 'rupture.relancer', 'chat.lire'],
  lecture: ['etat.lire'],
};
export interface Operateur { id: string; nom: string; email: string; role: RoleOperateur; roleLabel: string; espaces: ('*' | Profil)[]; zones: string[]; actif: boolean; permissions: string[] }
export interface LoginRequest { email: string; password: string }
export interface LoginResponse { ok: true; token: string /* opaque, 12 h, sans refresh */; expiresAt: number; me: Operateur }
/** Contrôles requis pour « valider », par profil (grossiste : rccm ou loc, puis id). */
export const CHECKS_REQUIS: Record<Profil, string[]> = { boutiquier: ['photo', 'prix'], preparateur: ['id', 'photo', 'entretien'], livreur: ['plaque', 'etat', 'papiers'], grossiste: ['rccm|loc', 'id'], menage: [] };
export type Decision =
  | { action: 'valider'; target: string; checks: Record<string, boolean>; reason?: string }
  | { action: 'demander' | 'refuser'; target: string; reason: string; checks?: Record<string, boolean> }
  | { action: 'rccm'; target: string }
  | { action: 'article'; target: string; articleId: number; ok: boolean; reason?: string }
  | { action: 'alerte'; target: string; role?: string; reason: string };
export type DecisionConformite = { action: 'aml_examiner' | 'aml_classer' | 'aml_declarer' | 'kyc_valider' | 'kyc_refuser' | 'suspendre' | 'reactiver' | 'kyc_faux_positif'; target: string; reason?: string };
export interface CreerOperateur { nom: string; email: string; role: RoleOperateur; password: string /* ≥ 10 */; espaces?: string[]; zones?: string[] }
export interface ModifierOperateur { role?: RoleOperateur; espaces?: string[]; zones?: string[]; actif?: boolean; password?: string }
export interface AuditEntry { seq: number; at: number; operateur: string; action: string; cible: string; detail: string; hash: string }
