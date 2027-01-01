import "server-only";
import nodemailer from "nodemailer";
import { duree, jourLisible } from "./temps.ts";

export type Annonce = { nom: string; jour: string; minutes: number | null };

/** Renvoie true si l'e-mail est parti. Ne lève jamais d'erreur : l'alerte du site suffit. */
export async function annoncerAuxParents(destinataires: string[], enfant: string, corvees: Annonce[]): Promise<boolean> {
  const { KAROT_SMTP_URL, KAROT_SMTP_EXPEDITEUR, KAROT_URL } = process.env;
  if (!KAROT_SMTP_URL || !KAROT_SMTP_EXPEDITEUR || !KAROT_URL || destinataires.length === 0) {
    console.warn("Karot : e-mail non envoyé, configuration SMTP incomplète.");
    return false;
  }
  const lignes = corvees.map((c) => `- ${c.nom} (${jourLisible(c.jour).toLowerCase()}) : ${c.minutes === null ? "temps à fixer" : duree(c.minutes)}`);
  const n = corvees.length;
  try {
    const transport = nodemailer.createTransport({ url: KAROT_SMTP_URL, connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 15_000 });
    await transport.sendMail({
      from: KAROT_SMTP_EXPEDITEUR,
      to: destinataires,
      subject: `${enfant} a ${n === 1 ? "une mission" : `${n} missions`} à faire valider`,
      text: [`${enfant} pense avoir fini ses missions :`, "", ...lignes, "", `Pour vérifier et valider : ${new URL("/parent", KAROT_URL)}`, "", "Karot, la carotte qui ne juge pas (mais qui note)."].join("\n"),
    });
    return true;
  } catch (e) {
    console.error("Karot : échec de l’envoi de l’e-mail.", e instanceof Error ? e.message : e);
    return false;
  }
}
