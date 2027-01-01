/* Met le site en ligne depuis l'ordinateur de développement. Voir « Installer sur un serveur » dans README.md. */
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { parseArgs } from "node:util";

const AIDE = `Mettre en ligne :    node deploiement/deployer.ts identifiant@serveur [--domaine nom]
Revenir en arrière : node deploiement/deployer.ts identifiant@serveur --revenir [--avec-donnees]`;
const ARCHIVE = "karot-deploiement.tar.gz";
const PROJET = path.join(import.meta.dirname, "..");

function quitter(message: string): never {
  console.error(message);
  process.exit(1);
}

function lancer(commande: string, args: string[], dossier = PROJET) {
  const { status, error } = spawnSync(commande, args, { cwd: dossier, stdio: "inherit" });
  if (error) quitter(`Impossible de lancer ${commande} : ${error.message}`);
  if (status !== 0) quitter(`Arrêt : ${commande} a échoué.`);
}

function git(...args: string[]): string {
  const { status, stdout, stderr } = spawnSync("git", args, { cwd: PROJET, encoding: "utf8" });
  if (status !== 0) quitter(`Arrêt : git ${args[0]} a échoué. ${stderr ?? ""}`);
  return stdout.trim();
}

function envoyer(serveur: string) {
  const dossier = mkdtempSync(path.join(tmpdir(), "karot-"));
  try {
    // Sans autocrlf=false, git sous Windows mettrait des fins de ligne que bash refuse.
    git("-c", "core.autocrlf=false", "archive", "--format=tar.gz", "-o", path.join(dossier, ARCHIVE), "HEAD");
    lancer("scp", [ARCHIVE, `${serveur}:${ARCHIVE}`], dossier);
  } finally {
    rmSync(dossier, { recursive: true, force: true });
  }
}

function deployer(serveur: string, domaine: string) {
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(domaine)) quitter(`Nom de domaine incorrect : ${domaine}. Précisez-le avec --domaine.`);
  if (git("status", "--porcelain")) console.warn("Attention : les changements qui ne sont pas dans un commit ne seront pas mis en ligne.");
  const commit = git("rev-parse", "--short", "HEAD");
  envoyer(serveur);
  lancer("ssh", ["-t", serveur, [
    `d=$(mktemp -d) && tar -xzf ${ARCHIVE} -C $d && sudo bash $d/deploiement/installer.sh deployer ${domaine} ${commit}`,
    `code=$?; rm -rf $d ${ARCHIVE}; exit $code`,
  ].join("; ")]);
}

function revenir(serveur: string, avecDonnees: boolean) {
  lancer("ssh", ["-t", serveur, `sudo bash /opt/karot/actuelle/deploiement/installer.sh revenir${avecDonnees ? " --avec-donnees" : ""}`]);
}

function lireArguments() {
  try {
    return parseArgs({
      allowPositionals: true,
      options: { domaine: { type: "string" }, revenir: { type: "boolean" }, "avec-donnees": { type: "boolean" } },
    });
  } catch {
    quitter(AIDE);
  }
}

const { values, positionals } = lireArguments();
const [serveur] = positionals;
if (!serveur || positionals.length > 1 || (values["avec-donnees"] && !values.revenir)) quitter(AIDE);
if (values.revenir) revenir(serveur, values["avec-donnees"] ?? false);
else deployer(serveur, values.domaine ?? serveur.slice(serveur.indexOf("@") + 1));
