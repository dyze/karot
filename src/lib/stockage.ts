/** Seul module qui touche aux fichiers JSON. Une seule instance du site doit tourner. */
import { randomUUID } from "node:crypto";
import { cp, mkdir, open, readdir, readFile, rename, rm, stat } from "node:fs/promises";
import path from "node:path";
import { jourLocal } from "./temps.ts";
import type { Donnees } from "./types.ts";

const FICHIERS = ["famille", "utilisateurs", "corvees", "mouvements", "pointages", "sessions"] as const;
// L'ordre compte : un mouvement est écrit avant son pointage, et `reparer` termine une validation interrompue.
type Cle = (typeof FICHIERS)[number];
const SAUVEGARDES_GARDEES = 14;

const vides = (): Donnees => ({ famille: { nom: "" }, utilisateurs: [], corvees: [], pointages: [], mouvements: [], sessions: [] });

export class Stockage {
  private file: Promise<unknown> = Promise.resolve();
  private readonly dossier: string;
  constructor(dossier: string) { this.dossier = dossier; }

  private chemin(cle: string) { return path.join(this.dossier, `${cle}.json`); }

  /** Met les opérations à la queue : jamais deux en même temps. */
  private enFile<T>(action: () => Promise<T>): Promise<T> {
    const suite = this.file.then(action, action);
    this.file = suite.catch(() => {});
    return suite;
  }

  private async charger(): Promise<{ donnees: Donnees; brut: Record<Cle, string | null> }> {
    const donnees = vides();
    const brut = {} as Record<Cle, string | null>;
    for (const cle of FICHIERS) {
      try {
        brut[cle] = await readFile(this.chemin(cle), "utf8");
      } catch (e) {
        if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
        brut[cle] = null;
        continue;
      }
      // Un fichier illisible arrête tout : mieux vaut une erreur que des données écrasées.
      Object.assign(donnees, { [cle]: JSON.parse(brut[cle]) });
    }
    reparer(donnees);
    return { donnees, brut };
  }

  private async ecrire(cle: string, contenu: string) {
    const temporaire = this.chemin(`.${cle}-${randomUUID()}`);
    const f = await open(temporaire, "w", 0o600);
    try {
      await f.writeFile(contenu, "utf8");
      await f.sync();
    } finally {
      await f.close();
    }
    await rename(temporaire, this.chemin(cle));
  }

  /** Copie les fichiers avant la première modification de chaque jour. */
  private async sauvegarder(maintenant: Date) {
    const racine = path.join(this.dossier, "sauvegardes");
    const cible = path.join(racine, jourLocal(maintenant));
    if (await stat(cible).then(() => true, () => false)) return;
    const enCours = `${cible}.partiel`;
    await rm(enCours, { recursive: true, force: true });
    await mkdir(enCours, { recursive: true, mode: 0o700 });
    for (const cle of FICHIERS) {
      if (cle === "sessions") continue;
      await cp(this.chemin(cle), path.join(enCours, `${cle}.json`)).catch((e: NodeJS.ErrnoException) => { if (e.code !== "ENOENT") throw e; });
    }
    await rename(enCours, cible);
    const anciennes = (await readdir(racine)).filter((n) => /^\d{4}-\d\d-\d\d$/.test(n)).sort().slice(0, -SAUVEGARDES_GARDEES);
    for (const n of anciennes) await rm(path.join(racine, n), { recursive: true, force: true });
  }

  lire(): Promise<Donnees> {
    return this.enFile(async () => (await this.charger()).donnees);
  }

  /** Applique `action` puis écrit les fichiers changés. Si `action` lève une erreur, rien n'est écrit. */
  modifier<T>(action: (d: Donnees) => T | Promise<T>): Promise<T> {
    return this.enFile(async () => {
      const { donnees, brut } = await this.charger();
      const resultat = await action(donnees);
      await mkdir(this.dossier, { recursive: true, mode: 0o700 });
      const changes = FICHIERS.map((cle) => [cle, JSON.stringify(donnees[cle], null, 2) + "\n"] as const).filter(([cle, c]) => c !== brut[cle]);
      if (brut.utilisateurs !== null && changes.some(([cle]) => cle !== "sessions")) await this.sauvegarder(new Date());
      for (const [cle, contenu] of changes) await this.ecrire(cle, contenu);
      return resultat;
    });
  }
}

/** Une coupure entre deux fichiers peut laisser un gain compté avec un pointage encore en attente. */
function reparer(d: Donnees) {
  for (const m of d.mouvements) {
    const p = m.pointageId && d.pointages.find((x) => x.id === m.pointageId);
    if (p && p.statut === "attente") Object.assign(p, { statut: "validee", minutes: m.minutes, reponduPar: m.auteurId, reponduLe: m.date });
  }
}

const global_ = globalThis as typeof globalThis & { karotStockage?: Stockage };
export const DOSSIER_DONNEES = path.resolve(/* turbopackIgnore: true */ process.env.KAROT_DONNEES || "donnees");
export const stockage = (global_.karotStockage ??= new Stockage(DOSSIER_DONNEES));
