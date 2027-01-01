"use server";

import { timingSafeEqual } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { codeInstallation, connecte, fermerSession, oublierCodeInstallation, ouvrirSession } from "@/lib/auth";
import { catalogueDeDepart } from "@/lib/catalogue";
import { annoncerAuxParents } from "@/lib/courriel";
import * as k from "@/lib/domaine";
import { Essais } from "@/lib/essais";
import { hacher, verifier } from "@/lib/secrets";
import { stockage } from "@/lib/stockage";
import { duree } from "@/lib/temps";
import type { Donnees, Role, Utilisateur } from "@/lib/types";

export type Etat = { erreur?: string; ok?: string };

const global_ = globalThis as typeof globalThis & { karotEssais?: Essais };
const essais = (global_.karotEssais ??= new Essais());

const lire = (f: FormData, nom: string) => { const v = f.get(nom); return typeof v === "string" ? v : ""; };
const entier = (f: FormData, nom: string) => { const v = lire(f, nom).trim(); return /^\d{1,6}$/.test(v) ? Number(v) : NaN; };

async function tenter(action: () => Promise<Etat>): Promise<Etat> {
  try {
    return await action();
  } catch (e) {
    if (e instanceof k.ErreurMetier) return { erreur: e.message };
    throw e;
  }
}

/** Vérifie la session et le rôle dans la même opération que la modification. */
function agir<T>(role: Role, action: (d: Donnees, moi: Utilisateur) => T): Promise<T> {
  return stockage.modifier(async (d) => {
    const moi = await connecte(d);
    if (!moi || moi.role !== role) throw new k.ErreurMetier("Session expirée. Reconnecte-toi pour continuer.");
    return action(d, moi);
  });
}

const actualiser = () => revalidatePath("/", "layout");

/* ---------- Comptes ---------- */

export async function installer(_: Etat, f: FormData): Promise<Etat> {
  const r = await tenter(async () => {
    if ((await stockage.lire()).utilisateurs.length > 0) throw new k.ErreurMetier("Karot est déjà installé.");
    if (essais.bloque("installation")) throw new k.ErreurMetier("Trop d’essais. Réessayez dans 15 minutes.");
    essais.compter("installation");
    const attendu = Buffer.from(await codeInstallation());
    const recu = Buffer.from(lire(f, "code").trim());
    if (attendu.length !== recu.length || !timingSafeEqual(attendu, recu)) throw new k.ErreurMetier("Ce n’est pas le bon code d’installation.");
    essais.reussite("installation");
    const mdp = lire(f, "motDePasse");
    k.verifierMotDePasse(mdp);
    const secret = await hacher(mdp);
    const u = await stockage.modifier((d) => {
      if (d.utilisateurs.length > 0) throw new k.ErreurMetier("Karot est déjà installé.");
      d.famille.nom = lire(f, "famille").trim().slice(0, 60);
      d.corvees = catalogueDeDepart(() => crypto.randomUUID());
      return k.ajouterUtilisateur(d, { role: "parent", nom: lire(f, "nom"), email: lire(f, "email"), secret });
    });
    await oublierCodeInstallation();
    await ouvrirSession(u.id);
    return {};
  });
  if (r.erreur) return r;
  redirect("/parent/famille");
}

let leurre: Promise<string> | undefined;

export async function seConnecter(_: Etat, f: FormData): Promise<Etat> {
  const role: Role = lire(f, "role") === "parent" ? "parent" : "enfant";
  const identifiant = k.normaliser(lire(f, "identifiant")).slice(0, 200);
  const secret = lire(f, "secret").slice(0, 200);
  const cle = `${role}:${identifiant}`;
  if (essais.bloque(cle)) return { erreur: "Trop d’essais ratés. Pause de 15 minutes." };
  essais.compter(cle);
  const d = await stockage.lire();
  const u = d.utilisateurs.find((x) => x.role === role && x.actif && k.normaliser(role === "parent" ? x.email ?? "" : x.nom) === identifiant);
  // Même durée de réponse que le compte existe ou non.
  const bon = await verifier(secret, u?.secret ?? (await (leurre ??= hacher("leurre"))));
  if (!u || !bon) return { erreur: role === "parent" ? "E-mail ou mot de passe incorrect." : "Pseudo ou code incorrect." };
  essais.reussite(cle);
  await ouvrirSession(u.id);
  redirect("/");
}

export async function seDeconnecter() {
  await fermerSession();
  redirect("/connexion");
}

/* ---------- Enfant ---------- */

export async function pointer(_: Etat, f: FormData): Promise<Etat> {
  const r = await tenter(async () => {
    const id = lire(f, "corveeId");
    if (!id) throw new k.ErreurMetier("Choisis d’abord une mission.");
    await agir("enfant", (d, moi) => k.pointer(d, moi, id, lire(f, "jour")));
    return {};
  });
  if (r.erreur) return r;
  actualiser();
  redirect("/enfant?note=pointee");
}

export async function proposer(_: Etat, f: FormData): Promise<Etat> {
  const r = await tenter(async () => {
    await agir("enfant", (d, moi) => k.proposer(d, moi, lire(f, "nom"), lire(f, "jour")));
    return {};
  });
  if (r.erreur) return r;
  actualiser();
  redirect("/enfant?note=proposee");
}

export async function annuler(_: Etat, f: FormData): Promise<Etat> {
  const r = await tenter(async () => {
    await agir("enfant", (d, moi) => k.annuler(d, moi, lire(f, "pointageId")));
    return {};
  });
  actualiser();
  return r;
}

export async function prevenir(_: Etat): Promise<Etat> {
  let parti = false;
  const r = await tenter(async () => {
    const a = await agir("enfant", (d, moi) => ({
      enfant: moi.nom,
      parents: d.utilisateurs.filter((u) => u.role === "parent" && u.actif && u.email).map((u) => u.email!),
      corvees: k.prevenir(d, moi).map((p) => ({ nom: k.corveeDe(d, p).nom, jour: p.jour, minutes: p.minutes })),
    }));
    parti = await annoncerAuxParents(a.parents, a.enfant, a.corvees);
    return {};
  });
  if (r.erreur) return r;
  actualiser();
  redirect(parti ? "/enfant/envoye?mail=1" : "/enfant/envoye");
}

/* ---------- Parent ---------- */

async function enParent(action: (d: Donnees, moi: Utilisateur) => string): Promise<Etat> {
  const r = await tenter(async () => ({ ok: await agir("parent", action) }));
  actualiser();
  return r;
}

export async function repondre(_: Etat, f: FormData): Promise<Etat> {
  const id = lire(f, "pointageId");
  return enParent((d, moi) => {
    if (lire(f, "reponse") === "refuser") {
      k.refuser(d, moi, id, lire(f, "mot"));
      return "Mission refusée.";
    }
    k.valider(d, moi, id, f.has("minutes") ? entier(f, "minutes") : null);
    return "Mission validée.";
  });
}

export async function deduire(_: Etat, f: FormData): Promise<Etat> {
  return enParent((d, moi) => {
    const n = entier(f, "minutes");
    k.deduire(d, moi, lire(f, "enfantId"), n);
    return `${duree(n)} en moins au compteur.`;
  });
}

export async function remettreAZero(_: Etat, f: FormData): Promise<Etat> {
  return enParent((d, moi) => { k.remettreAZero(d, moi, lire(f, "enfantId")); return "Compteur remis à zéro."; });
}

export async function enregistrerCorvee(_: Etat, f: FormData): Promise<Etat> {
  return enParent((d, moi) => {
    const id = lire(f, "corveeId") || null;
    k.enregistrerCorvee(d, moi, id, { nom: lire(f, "nom"), domaine: lire(f, "domaine"), minutes: entier(f, "minutes"), active: id === null || f.has("active") });
    return id ? "Enregistré." : "Mission ajoutée.";
  });
}

export async function creerCompte(_: Etat, f: FormData): Promise<Etat> {
  const role: Role = lire(f, "role") === "parent" ? "parent" : "enfant";
  return tenter(async () => {
    await agir("parent", () => null);
    const brut = lire(f, "secret");
    (role === "parent" ? k.verifierMotDePasse : k.verifierCode)(brut);
    const secret = await hacher(brut);
    const u = await agir("parent", (d) => k.ajouterUtilisateur(d, { role, nom: lire(f, "nom"), email: role === "parent" ? lire(f, "email") : null, secret }));
    actualiser();
    return { ok: `Compte de ${u.nom} créé.` };
  });
}

export async function changerSecret(_: Etat, f: FormData): Promise<Etat> {
  const cible = lire(f, "utilisateurId");
  return tenter(async () => {
    const { moi, u } = await agir("parent", (d, moi) => ({ moi, u: d.utilisateurs.find((x) => x.id === cible) }));
    if (!u || (u.role === "parent" && u.id !== moi.id)) throw new k.ErreurMetier("Chaque parent change son propre mot de passe.");
    const brut = lire(f, "secret");
    (u.role === "parent" ? k.verifierMotDePasse : k.verifierCode)(brut);
    const secret = await hacher(brut);
    await agir("parent", (d) => k.changerSecret(d, u.id, secret));
    if (u.id === moi.id) await ouvrirSession(moi.id);
    actualiser();
    return { ok: u.role === "parent" ? "Mot de passe changé." : `Nouveau code enregistré pour ${u.nom}.` };
  });
}

export async function changerActivation(_: Etat, f: FormData): Promise<Etat> {
  return enParent((d, moi) => {
    const actif = lire(f, "actif") === "oui";
    k.changerActivation(d, moi, lire(f, "utilisateurId"), actif);
    return actif ? "Compte réactivé." : "Compte désactivé.";
  });
}
