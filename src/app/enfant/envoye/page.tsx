import type { Metadata } from "next";
import { Karot } from "@/composants/Karot";
import { acces } from "@/lib/auth";
import { enAttente } from "@/lib/domaine";
import { duree } from "@/lib/temps";

export const metadata: Metadata = { title: "Parents prévenus" };

export default async function Envoye({ searchParams }: { searchParams: Promise<{ mail?: string }> }) {
  const { d, moi } = await acces("enfant");
  const attente = enAttente(d, moi.id);
  const minutes = attente.reduce((s, p) => s + (p.minutes ?? 0), 0);
  const aFixer = attente.filter((p) => p.minutes === null).length;
  const n = attente.length;
  const mail = (await searchParams).mail === "1";
  return (
    <main className="etroit envoye">
      <Karot taille={210} />
      <div className="feuille">
        <h1>Tes parents sont prévenus</h1>
        <p className="grand">{mail ? "L’e-mail est parti" : "L’alerte est affichée dans leur espace"} avec {n} mission{n > 1 && "s"} et zéro excuse. Maintenant, prends l’air innocent.</p>
        {!mail && <p>L’e-mail, lui, n’est pas parti. Tu peux aussi leur dire de vive voix, ça marche encore.</p>}
        <p className="note"><strong>{duree(minutes)} à valider</strong>{aFixer > 0 && `, plus ${aFixer} temps à fixer`}</p>
        <a className="bouton sombre" href="/enfant">Retour à l’accueil</a>
      </div>
    </main>
  );
}
