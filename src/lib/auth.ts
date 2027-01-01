import "server-only";
import { randomInt } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { empreinte, nouveauJeton } from "./secrets.ts";
import { DOSSIER_DONNEES, stockage } from "./stockage.ts";
import type { Donnees, Role, Utilisateur } from "./types.ts";

const COOKIE = "karot_session";
const JOURS = 60;

export async function ouvrirSession(utilisateurId: string) {
  const jeton = nouveauJeton();
  const expire = new Date(Date.now() + JOURS * 86_400_000);
  await stockage.modifier((d) => {
    const maintenant = new Date().toISOString();
    d.sessions = d.sessions.filter((s) => s.expireLe > maintenant);
    d.sessions.push({ empreinte: empreinte(jeton), utilisateurId, expireLe: expire.toISOString() });
  });
  (await cookies()).set(COOKIE, jeton, {
    httpOnly: true, sameSite: "lax", path: "/", expires: expire, secure: (process.env.KAROT_URL ?? "").startsWith("https:"),
  });
}

export async function fermerSession() {
  const jar = await cookies();
  const jeton = jar.get(COOKIE)?.value;
  if (jeton) await stockage.modifier((d) => { d.sessions = d.sessions.filter((s) => s.empreinte !== empreinte(jeton)); });
  jar.delete(COOKIE);
}

/** Retrouve la personne connectée dans ces données, ou null. */
export async function connecte(d: Donnees): Promise<Utilisateur | null> {
  const jeton = (await cookies()).get(COOKIE)?.value;
  if (!jeton) return null;
  const e = empreinte(jeton);
  const s = d.sessions.find((x) => x.empreinte === e && x.expireLe > new Date().toISOString());
  return d.utilisateurs.find((u) => u.id === s?.utilisateurId && u.actif) ?? null;
}

/** Pour les pages : données et personne connectée, ou redirection. */
export async function acces(role: Role): Promise<{ d: Donnees; moi: Utilisateur }> {
  const d = await stockage.lire();
  const moi = await connecte(d);
  if (!moi) redirect("/connexion");
  if (moi.role !== role) redirect("/");
  return { d, moi };
}

/* Le code d'installation prouve que la personne qui crée le premier compte a accès au serveur. */
const FICHIER_CODE = path.join(DOSSIER_DONNEES, "code-installation.txt");

export async function codeInstallation(): Promise<string> {
  await mkdir(DOSSIER_DONNEES, { recursive: true, mode: 0o700 });
  const code = String(randomInt(1e9, 1e10));
  await writeFile(FICHIER_CODE, code + "\n", { flag: "wx", mode: 0o600 }).catch((e: NodeJS.ErrnoException) => { if (e.code !== "EEXIST") throw e; });
  return (await readFile(FICHIER_CODE, "utf8")).trim();
}
export const oublierCodeInstallation = () => rm(FICHIER_CODE, { force: true });
