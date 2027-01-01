import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { catalogueDeDepart } from "../src/lib/catalogue.ts";
import * as k from "../src/lib/domaine.ts";
import { Essais } from "../src/lib/essais.ts";
import { hacher, verifier } from "../src/lib/secrets.ts";
import { duree, jourLisible, jourLocal } from "../src/lib/temps.ts";
import type { Donnees, Utilisateur } from "../src/lib/types.ts";

const T = new Date("2027-01-10T12:00:00Z");
const J = "2027-01-10";
let d: Donnees, parent: Utilisateur, sam: Utilisateur, lea: Utilisateur;
const corvee = (nom: string) => d.corvees.find((c) => c.nom === nom)!;

beforeEach(() => {
  let n = 0;
  d = { famille: { nom: "Test" }, utilisateurs: [], corvees: catalogueDeDepart(() => `c${n++}`), pointages: [], mouvements: [], sessions: [] };
  parent = k.ajouterUtilisateur(d, { role: "parent", nom: "Papa", email: "Papa@famille.example", secret: "x" });
  sam = k.ajouterUtilisateur(d, { role: "enfant", nom: "Sam", email: null, secret: "x" });
  lea = k.ajouterUtilisateur(d, { role: "enfant", nom: "Léa", email: null, secret: "x" });
});

test("seule la validation fait monter le compteur, et une seule fois", () => {
  const p = k.pointer(d, sam, corvee("Passer l’aspirateur").id, J, T);
  assert.equal(k.solde(d, sam.id), 0);
  k.valider(d, parent, p.id, null, T);
  assert.equal(k.solde(d, sam.id), 15);
  assert.equal(k.solde(d, lea.id), 0);
  assert.throws(() => k.valider(d, parent, p.id, null, T), /déjà répondu/);
  assert.equal(k.solde(d, sam.id), 15);
});

test("un enfant ne peut ni valider, ni déduire, ni changer les temps", () => {
  const p = k.pointer(d, sam, d.corvees[0]!.id, J, T);
  for (const f of [
    () => k.valider(d, sam, p.id, null), () => k.refuser(d, sam, p.id, ""), () => k.deduire(d, sam, sam.id, 1),
    () => k.remettreAZero(d, sam, sam.id), () => k.changerActivation(d, sam, parent.id, false),
    () => k.enregistrerCorvee(d, sam, null, { nom: "Dormir", domaine: "Autre", minutes: 500, active: true }),
  ]) assert.throws(f, k.ErreurMetier);
});

test("le temps est figé au pointage", () => {
  const c = corvee("Passer l’aspirateur");
  const p = k.pointer(d, sam, c.id, J, T);
  k.enregistrerCorvee(d, parent, c.id, { nom: c.nom, domaine: c.domaine, minutes: 50, active: true });
  k.valider(d, parent, p.id, 999, T);
  assert.equal(k.solde(d, sam.id), 15);
});

test("une mission proposée devient réutilisable par tous après validation", () => {
  const p = k.proposer(d, sam, "  Démêler   les câbles ", J, T);
  const c = k.corveeDe(d, p);
  assert.throws(() => k.pointer(d, lea, c.id, J, T), /plus dans la liste/);
  assert.throws(() => k.proposer(d, sam, "démêler les câbles", J, T), /attend déjà/);
  assert.throws(() => k.valider(d, parent, p.id, null, T), /Fixez/);
  assert.throws(() => k.valider(d, parent, p.id, 0, T), /entier/);
  k.valider(d, parent, p.id, 25, T);
  assert.equal(k.solde(d, sam.id), 25);
  assert.equal(k.pointer(d, lea, c.id, J, T).minutes, 25);
  assert.equal(k.proposer(d, sam, "DÉMÊLER LES CÂBLES", J, T).corveeId, c.id);
});

test("une mission proposée puis refusée ou annulée ne rejoint pas la liste", () => {
  const p = k.proposer(d, sam, "Regarder un film", J, T);
  k.refuser(d, parent, p.id, "Bien tenté", T);
  assert.equal(k.corveeDe(d, p).active, false);
  assert.equal(p.mot, "Bien tenté");
  assert.equal(k.solde(d, sam.id), 0);
  const avant = d.corvees.length;
  const q = k.proposer(d, sam, "Regarder un film", J, T);
  k.annuler(d, sam, q.id);
  assert.equal(d.corvees.length, avant);
});

test("annulation : la sienne, et seulement avant la réponse", () => {
  const p = k.pointer(d, sam, d.corvees[0]!.id, J, T);
  assert.throws(() => k.annuler(d, lea, p.id), /introuvable/);
  k.valider(d, parent, p.id, null, T);
  assert.throws(() => k.annuler(d, sam, p.id), /Trop tard/);
});

test("déduction et remise à zéro ne rendent jamais le compteur négatif", () => {
  k.valider(d, parent, k.pointer(d, sam, corvee("Préparer le dîner").id, J, T).id, null, T);
  const reste = k.pointer(d, sam, corvee("Laver la voiture").id, J, T);
  k.deduire(d, parent, sam.id, 30, T);
  assert.equal(k.solde(d, sam.id), 10);
  assert.throws(() => k.deduire(d, parent, sam.id, 11, T), /pas assez/);
  assert.throws(() => k.deduire(d, parent, sam.id, -5, T), /entier/);
  k.remettreAZero(d, parent, sam.id, T);
  assert.equal(k.solde(d, sam.id), 0);
  assert.throws(() => k.remettreAZero(d, parent, sam.id, T), /déjà à zéro/);
  k.valider(d, parent, reste.id, null, T);
  assert.equal(k.solde(d, sam.id), 30);
});

test("aujourd’hui ou hier seulement, à l’heure de Paris", () => {
  const id = d.corvees[0]!.id;
  const minuitPasse = new Date("2027-01-10T23:30:00Z");
  assert.equal(jourLocal(minuitPasse), "2027-01-11");
  k.pointer(d, sam, id, "2027-01-11", minuitPasse);
  k.pointer(d, sam, id, "2027-01-10", minuitPasse);
  for (const j of ["2027-01-09", "2027-01-12", "", "n'importe quoi"]) assert.throws(() => k.pointer(d, sam, id, j, minuitPasse), /hier/);
});

test("prévenir : une fois par lot", () => {
  assert.throws(() => k.prevenir(d, sam, T), /Rien de nouveau/);
  k.pointer(d, sam, d.corvees[0]!.id, J, T);
  k.pointer(d, lea, d.corvees[0]!.id, J, T);
  assert.equal(k.prevenir(d, sam, T).length, 1);
  assert.throws(() => k.prevenir(d, sam, T), /Rien de nouveau/);
  k.pointer(d, sam, d.corvees[1]!.id, J, T);
  assert.equal(k.prevenir(d, sam, T).length, 2);
});

test("comptes : doublons refusés et secrets contrôlés", () => {
  assert.equal(parent.email, "papa@famille.example");
  assert.throws(() => k.ajouterUtilisateur(d, { role: "parent", nom: "B", email: "PAPA@famille.example", secret: "x" }), /déjà/);
  assert.throws(() => k.ajouterUtilisateur(d, { role: "parent", nom: "B", email: "a@b.example, c@d.example", secret: "x" }), /valide/);
  assert.throws(() => k.ajouterUtilisateur(d, { role: "enfant", nom: "sam", email: null, secret: "x" }), /déjà/);
  assert.throws(() => k.changerActivation(d, parent, parent.id, false), /propre compte/);
  assert.throws(() => k.verifierCode("12345"), /6 chiffres/);
  assert.throws(() => k.verifierMotDePasse("court"), /10 caractères/);
});

test("tableau des temps : ajout et saisies refusées", () => {
  const saisie = { nom: "Trier les photos", domaine: "Maison", minutes: 20, active: true };
  const c = k.enregistrerCorvee(d, parent, null, saisie);
  assert.equal(k.pointer(d, sam, c.id, J, T).minutes, 20);
  assert.throws(() => k.enregistrerCorvee(d, parent, null, saisie), /déjà ce nom/);
  assert.throws(() => k.enregistrerCorvee(d, parent, null, { ...saisie, nom: " " }), /Il manque/);
  assert.throws(() => k.enregistrerCorvee(d, parent, null, { ...saisie, nom: "x".repeat(81) }), /80 caractères/);
  assert.throws(() => k.enregistrerCorvee(d, parent, null, { ...saisie, nom: "B", domaine: "?" }), /Domaine/);
  assert.throws(() => k.enregistrerCorvee(d, parent, "absent", { ...saisie, nom: "B" }), /introuvable/);
  k.enregistrerCorvee(d, parent, c.id, { ...saisie, active: false });
  assert.throws(() => k.proposer(d, sam, saisie.nom, J, T), /retiré/);
});

test("changer un code ou désactiver un compte ferme ses sessions", () => {
  const ouvrir = () => { d.sessions = [sam, lea].map((u) => ({ empreinte: u.id, utilisateurId: u.id, expireLe: "2099" })); };
  ouvrir();
  k.changerSecret(d, sam.id, "nouveau");
  assert.equal(sam.secret, "nouveau");
  assert.deepEqual(d.sessions.map((s) => s.utilisateurId), [lea.id]);
  ouvrir();
  k.changerActivation(d, parent, sam.id, false);
  assert.deepEqual(d.sessions.map((s) => s.utilisateurId), [lea.id]);
  assert.throws(() => k.pointer(d, sam, d.corvees[0]!.id, J, T), /ouverte/);
  k.changerActivation(d, parent, sam.id, true);
  assert.equal(sam.actif, true);
});

test("hachage, blocage des essais et durées", async () => {
  const h = await hacher("123456");
  assert.ok(!h.includes("123456"));
  assert.equal(await verifier("123456", h), true);
  assert.equal(await verifier("123457", h), false);
  const e = new Essais();
  for (let i = 0; i < 5; i++) { assert.equal(e.bloque("a", 0), false); e.compter("a", 0); }
  assert.equal(e.bloque("a", 1), true);
  assert.equal(e.bloque("b", 1), false);
  assert.equal(e.bloque("a", 16 * 60_000), false);
  assert.deepEqual([0, 20, 60, 65, 85].map(duree), ["0 min", "20 min", "1 h", "1 h 05", "1 h 25"]);
  assert.deepEqual([J, "2027-01-09", "2026-12-25"].map((j) => jourLisible(j, T)), ["Aujourd’hui", "Hier", "25 décembre"]);
});
