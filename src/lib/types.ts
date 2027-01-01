export type Role = "parent" | "enfant";

export type Utilisateur = {
  id: string;
  role: Role;
  /** Prénom ou pseudo affiché. Sert d'identifiant de connexion pour un enfant. */
  nom: string;
  /** Uniquement pour un parent. */
  email: string | null;
  /** Mot de passe (parent) ou code à 6 chiffres (enfant), haché. */
  secret: string;
  actif: boolean;
};

export type StatutCorvee = "proposee" | "acceptee" | "refusee";

export type Corvee = {
  id: string;
  nom: string;
  domaine: string;
  blague: string;
  /** Null tant qu'un parent n'a pas fixé le temps d'une mission proposée. */
  minutes: number | null;
  active: boolean;
  statut: StatutCorvee;
  auteurId: string | null;
};

export type StatutPointage = "attente" | "validee" | "refusee";

export type Pointage = {
  id: string;
  enfantId: string;
  corveeId: string;
  /** Jour de la mission, AAAA-MM-JJ. */
  jour: string;
  /** Temps figé au pointage. Null pour une mission proposée, jusqu'à la validation. */
  minutes: number | null;
  statut: StatutPointage;
  creeLe: string;
  notifieLe: string | null;
  reponduPar: string | null;
  reponduLe: string | null;
  mot: string | null;
};

export type Motif = "validation" | "deduction" | "remise_a_zero";

export type Mouvement = {
  id: string;
  enfantId: string;
  minutes: number;
  motif: Motif;
  auteurId: string;
  pointageId: string | null;
  date: string;
};

export type Session = { empreinte: string; utilisateurId: string; expireLe: string };

export type Donnees = {
  famille: { nom: string };
  utilisateurs: Utilisateur[];
  corvees: Corvee[];
  pointages: Pointage[];
  mouvements: Mouvement[];
  sessions: Session[];
};
