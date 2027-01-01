/** Règles de Karot. Ces fonctions modifient les données reçues et lèvent ErreurMetier si l'action est interdite. */
import { randomUUID } from "node:crypto";
import { DOMAINES } from "./catalogue.ts";
import { jourLocal, veille } from "./temps.ts";
import type { Corvee, Donnees, Pointage, Utilisateur } from "./types.ts";

export class ErreurMetier extends Error {}

const MINUTES_MAX = 600;

export const normaliser = (s: string) =>
  s.normalize("NFKC").trim().replace(/\s+/g, " ").replace(/['’]/g, "’").toLocaleLowerCase("fr");

function texte(valeur: string, quoi: string, max: number): string {
  const t = valeur.trim().replace(/\s+/g, " ");
  if (!t) throw new ErreurMetier(`Il manque ${quoi}.`);
  if (t.length > max) throw new ErreurMetier(`${max} caractères au maximum pour ${quoi}.`);
  return t;
}

function minutesValides(n: number): number {
  if (!Number.isInteger(n) || n < 1 || n > MINUTES_MAX) throw new ErreurMetier(`Le temps doit être un nombre entier entre 1 et ${MINUTES_MAX} minutes.`);
  return n;
}

function exiger(u: Utilisateur, role: Utilisateur["role"]) {
  if (u.role !== role || !u.actif) throw new ErreurMetier("Cette action ne t’est pas ouverte.");
}

export function solde(d: Donnees, enfantId: string): number {
  return d.mouvements.reduce((s, m) => (m.enfantId === enfantId ? s + m.minutes : s), 0);
}

function enfant(d: Donnees, id: string): Utilisateur {
  const e = d.utilisateurs.find((u) => u.id === id && u.role === "enfant");
  if (!e) throw new ErreurMetier("Enfant introuvable.");
  return e;
}

export function corveeDe(d: Donnees, p: Pointage): Corvee {
  const c = d.corvees.find((x) => x.id === p.corveeId);
  if (!c) throw new ErreurMetier("Mission introuvable.");
  return c;
}

export const enAttente = (d: Donnees, enfantId?: string) =>
  d.pointages.filter((p) => p.statut === "attente" && (!enfantId || p.enfantId === enfantId));

/* ---------- Enfant ---------- */

function verifierJour(jour: string, maintenant: Date) {
  const aujourdhui = jourLocal(maintenant);
  if (jour !== aujourdhui && jour !== veille(aujourdhui)) throw new ErreurMetier("Tu peux pointer une mission d’aujourd’hui ou d’hier seulement.");
}

function ajouterPointage(d: Donnees, moi: Utilisateur, c: Corvee, jour: string, maintenant: Date): Pointage {
  const p: Pointage = {
    id: randomUUID(), enfantId: moi.id, corveeId: c.id, jour, minutes: c.minutes, statut: "attente",
    creeLe: maintenant.toISOString(), notifieLe: null, reponduPar: null, reponduLe: null, mot: null,
  };
  d.pointages.push(p);
  return p;
}

export function pointer(d: Donnees, moi: Utilisateur, corveeId: string, jour: string, maintenant = new Date()): Pointage {
  exiger(moi, "enfant");
  verifierJour(jour, maintenant);
  const c = d.corvees.find((x) => x.id === corveeId);
  if (!c || !c.active || c.statut !== "acceptee") throw new ErreurMetier("Cette mission n’est plus dans la liste.");
  return ajouterPointage(d, moi, c, jour, maintenant);
}

export function proposer(d: Donnees, moi: Utilisateur, nom: string, jour: string, maintenant = new Date()): Pointage {
  exiger(moi, "enfant");
  verifierJour(jour, maintenant);
  const propre = texte(nom, "le nom de la mission", 80);
  const memeNom = d.corvees.filter((c) => normaliser(c.nom) === normaliser(propre));
  const connue = memeNom.find((c) => c.statut === "acceptee");
  if (connue) {
    if (!connue.active) throw new ErreurMetier("Tes parents ont retiré cette mission de la liste.");
    return ajouterPointage(d, moi, connue, jour, maintenant);
  }
  if (memeNom.some((c) => c.statut === "proposee")) throw new ErreurMetier("Cette mission attend déjà l’avis de tes parents.");
  const c: Corvee = {
    id: randomUUID(), nom: propre, domaine: "Autre", blague: "", minutes: null, active: false, statut: "proposee", auteurId: moi.id,
  };
  d.corvees.push(c);
  return ajouterPointage(d, moi, c, jour, maintenant);
}

export function annuler(d: Donnees, moi: Utilisateur, pointageId: string) {
  exiger(moi, "enfant");
  const p = d.pointages.find((x) => x.id === pointageId && x.enfantId === moi.id);
  if (!p) throw new ErreurMetier("Mission introuvable.");
  if (p.statut !== "attente") throw new ErreurMetier("Trop tard, un parent a déjà répondu.");
  d.pointages = d.pointages.filter((x) => x !== p);
  d.corvees = d.corvees.filter((c) => !(c.id === p.corveeId && c.statut === "proposee"));
}

/** Marque les missions en attente comme signalées. Renvoie toutes celles à annoncer aux parents. */
export function prevenir(d: Donnees, moi: Utilisateur, maintenant = new Date()): Pointage[] {
  exiger(moi, "enfant");
  const attente = enAttente(d, moi.id);
  if (!attente.some((p) => !p.notifieLe)) throw new ErreurMetier("Rien de nouveau à signaler. Pointe d’abord une mission.");
  for (const p of attente) p.notifieLe ??= maintenant.toISOString();
  return attente;
}

/* ---------- Parent ---------- */

function aRepondre(d: Donnees, pointageId: string): Pointage {
  const p = d.pointages.find((x) => x.id === pointageId);
  if (!p) throw new ErreurMetier("Cette mission a été annulée par l’enfant.");
  if (p.statut !== "attente") throw new ErreurMetier("Un parent a déjà répondu pour cette mission.");
  return p;
}

function repondre(p: Pointage, moi: Utilisateur, statut: "validee" | "refusee", mot: string, maintenant: Date) {
  p.statut = statut;
  p.reponduPar = moi.id;
  p.reponduLe = maintenant.toISOString();
  p.mot = mot.trim().slice(0, 300) || null;
}

export function valider(d: Donnees, moi: Utilisateur, pointageId: string, minutesProposee: number | null, maintenant = new Date()) {
  exiger(moi, "parent");
  const p = aRepondre(d, pointageId);
  const c = corveeDe(d, p);
  if (c.statut === "proposee") {
    if (minutesProposee === null) throw new ErreurMetier("Fixez d’abord le temps gagné.");
    c.minutes = minutesValides(minutesProposee);
    c.statut = "acceptee";
    c.active = true;
  }
  p.minutes ??= c.minutes;
  if (p.minutes === null) throw new ErreurMetier("Fixez d’abord le temps gagné.");
  d.mouvements.push({
    id: randomUUID(), enfantId: p.enfantId, minutes: p.minutes, motif: "validation", auteurId: moi.id, pointageId: p.id, date: maintenant.toISOString(),
  });
  repondre(p, moi, "validee", "", maintenant);
}

export function refuser(d: Donnees, moi: Utilisateur, pointageId: string, mot: string, maintenant = new Date()) {
  exiger(moi, "parent");
  const p = aRepondre(d, pointageId);
  const c = corveeDe(d, p);
  if (c.statut === "proposee") c.statut = "refusee";
  repondre(p, moi, "refusee", mot, maintenant);
}

export function deduire(d: Donnees, moi: Utilisateur, enfantId: string, minutes: number, maintenant = new Date()) {
  exiger(moi, "parent");
  enfant(d, enfantId);
  if (!Number.isInteger(minutes) || minutes < 1) throw new ErreurMetier("Indiquez un nombre entier de minutes.");
  if (minutes > solde(d, enfantId)) throw new ErreurMetier("Il n’y a pas assez de temps au compteur.");
  d.mouvements.push({ id: randomUUID(), enfantId, minutes: -minutes, motif: "deduction", auteurId: moi.id, pointageId: null, date: maintenant.toISOString() });
}

export function remettreAZero(d: Donnees, moi: Utilisateur, enfantId: string, maintenant = new Date()) {
  exiger(moi, "parent");
  enfant(d, enfantId);
  const s = solde(d, enfantId);
  if (s === 0) throw new ErreurMetier("Le compteur est déjà à zéro.");
  d.mouvements.push({ id: randomUUID(), enfantId, minutes: -s, motif: "remise_a_zero", auteurId: moi.id, pointageId: null, date: maintenant.toISOString() });
}

export type SaisieCorvee = { nom: string; domaine: string; minutes: number; active: boolean };

/** Ajoute une ligne au tableau des temps (id null) ou la modifie. Les pointages passés gardent leur temps. */
export function enregistrerCorvee(d: Donnees, moi: Utilisateur, id: string | null, s: SaisieCorvee): Corvee {
  exiger(moi, "parent");
  const nom = texte(s.nom, "le nom de la mission", 80);
  const minutes = minutesValides(s.minutes);
  if (!(DOMAINES as readonly string[]).includes(s.domaine)) throw new ErreurMetier("Domaine inconnu.");
  if (d.corvees.some((c) => c.id !== id && c.statut !== "refusee" && normaliser(c.nom) === normaliser(nom)))
    throw new ErreurMetier("Une mission porte déjà ce nom.");
  if (id === null) {
    const c: Corvee = { id: randomUUID(), nom, domaine: s.domaine, blague: "", minutes, active: s.active, statut: "acceptee", auteurId: moi.id };
    d.corvees.push(c);
    return c;
  }
  const c = d.corvees.find((x) => x.id === id && x.statut === "acceptee");
  if (!c) throw new ErreurMetier("Mission introuvable.");
  return Object.assign(c, { nom, minutes, domaine: s.domaine, active: s.active });
}

/* ---------- Comptes ---------- */

export function verifierCode(code: string) {
  if (!/^\d{6}$/.test(code)) throw new ErreurMetier("Le code doit compter exactement 6 chiffres.");
}
export function verifierMotDePasse(mdp: string) {
  if (mdp.length < 10) throw new ErreurMetier("Le mot de passe doit compter au moins 10 caractères.");
  if (mdp.length > 200) throw new ErreurMetier("Ce mot de passe est trop long.");
}

/** `secret` est déjà haché. */
export function ajouterUtilisateur(d: Donnees, u: { role: "parent" | "enfant"; nom: string; email: string | null; secret: string }): Utilisateur {
  const nom = texte(u.nom, "le prénom ou pseudo", 40);
  let email: string | null = null;
  if (u.role === "parent") {
    email = (u.email ?? "").trim().toLowerCase();
    if (!/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/.test(email)) throw new ErreurMetier("Cet e-mail n’est pas valide.");
    if (d.utilisateurs.some((x) => x.email === email)) throw new ErreurMetier("Un compte utilise déjà cet e-mail.");
  } else if (d.utilisateurs.some((x) => x.role === "enfant" && normaliser(x.nom) === normaliser(nom))) {
    throw new ErreurMetier("Un enfant utilise déjà ce pseudo.");
  }
  const nouveau: Utilisateur = { id: randomUUID(), role: u.role, nom, email, secret: u.secret, actif: true };
  d.utilisateurs.push(nouveau);
  return nouveau;
}

export function changerSecret(d: Donnees, utilisateurId: string, secret: string) {
  const u = d.utilisateurs.find((x) => x.id === utilisateurId);
  if (!u) throw new ErreurMetier("Compte introuvable.");
  u.secret = secret;
  d.sessions = d.sessions.filter((s) => s.utilisateurId !== utilisateurId);
}

export function changerActivation(d: Donnees, moi: Utilisateur, utilisateurId: string, actif: boolean) {
  exiger(moi, "parent");
  if (utilisateurId === moi.id) throw new ErreurMetier("Vous ne pouvez pas désactiver votre propre compte.");
  const u = d.utilisateurs.find((x) => x.id === utilisateurId);
  if (!u) throw new ErreurMetier("Compte introuvable.");
  u.actif = actif;
  if (!actif) d.sessions = d.sessions.filter((s) => s.utilisateurId !== utilisateurId);
}
