import assert from "node:assert/strict";
import { mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { Stockage } from "../src/lib/stockage.ts";

let dossier: string;
before(async () => { dossier = await mkdtemp(path.join(tmpdir(), "karot-")); });
after(() => rm(dossier, { recursive: true, force: true }));

const mouvement = (i: number, pointageId: string | null = null) =>
  ({ id: `m${i}`, enfantId: "e", minutes: 1, motif: "validation" as const, auteurId: "p", pointageId, date: "2027-01-01T00:00:00Z" });

test("cent écritures simultanées ne se perdent pas", async () => {
  const s = new Stockage(dossier);
  await Promise.all(Array.from({ length: 100 }, (_, i) => s.modifier((d) => { d.mouvements.push(mouvement(i)); })));
  assert.equal((await new Stockage(dossier).lire()).mouvements.length, 100);
  assert.deepEqual((await readdir(dossier)).filter((n) => n.startsWith(".")), []);
});

test("une action refusée n'écrit rien et ne bloque pas la suite", async () => {
  const s = new Stockage(dossier);
  await assert.rejects(s.modifier((d) => { d.mouvements = []; throw new Error("non"); }), /non/);
  assert.equal((await s.lire()).mouvements.length, 100);
});

test("une sauvegarde du jour est faite avant modification", async () => {
  const s = new Stockage(dossier);
  await s.modifier((d) => { d.famille.nom = "A"; });
  const [jour] = await readdir(path.join(dossier, "sauvegardes"));
  const copie = JSON.parse(await readFile(path.join(dossier, "sauvegardes", jour!, "famille.json"), "utf8"));
  assert.equal(copie.nom, "");
});

test("une validation interrompue est terminée à la lecture", async () => {
  const s = new Stockage(dossier);
  await s.modifier((d) => {
    d.pointages = [{ id: "x", enfantId: "e", corveeId: "c", jour: "2027-01-01", minutes: null, statut: "attente", creeLe: "", notifieLe: null, reponduPar: null, reponduLe: null, mot: null }];
    d.mouvements = [mouvement(1, "x")];
  });
  assert.equal((await s.lire()).pointages[0]!.statut, "validee");
});

test("un fichier abîmé provoque une erreur au lieu d'être écrasé", async () => {
  await writeFile(path.join(dossier, "corvees.json"), "[{");
  await assert.rejects(new Stockage(dossier).modifier((d) => { d.corvees = []; }));
  assert.equal(await readFile(path.join(dossier, "corvees.json"), "utf8"), "[{");
});
