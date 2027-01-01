import type { Metadata } from "next";
import { Formulaire } from "@/composants/Formulaire";
import { Karot } from "@/composants/Karot";
import { acces } from "@/lib/auth";
import { corveeDe, enAttente, solde } from "@/lib/domaine";
import { duree, jourLisible } from "@/lib/temps";
import { annuler, prevenir, seDeconnecter } from "../actions";

export const metadata: Metadata = { title: "Mon compteur" };

function commentaire(minutes: number) {
  if (minutes === 0) return "Zéro pointé. Karot ne dit rien, mais il te regarde.";
  if (minutes < 60) return "C’est un début. Même les légendes ont commencé par une poubelle.";
  if (minutes < 180) return "Karot valide ton attitude. Tes parents valident le reste.";
  return "Tu as plus de temps libre que tes parents. Évite de le leur dire.";
}

const NOTES: Record<string, string> = {
  pointee: "C’est noté. Karot est presque impressionné.",
  proposee: "Idée envoyée au comité parental.",
};

export default async function AccueilEnfant({ searchParams }: { searchParams: Promise<{ note?: string }> }) {
  const { d, moi } = await acces("enfant");
  const minutes = solde(d, moi.id);
  const attente = enAttente(d, moi.id);
  const aSignaler = attente.some((p) => !p.notifieLe);
  const note = NOTES[(await searchParams).note ?? ""];
  return (
    <main className="etroit page-enfant">
      <header className="barre">
        <strong>Salut {moi.nom}</strong>
        <a href="/enfant/historique">Mon historique</a>
      </header>
      <section className="compteur">
        <h1>{duree(minutes)}</h1>
        <p className="fort">de temps de loisir{minutes > 0 && ", gagné à la sueur de ton front"}.</p>
        <p className="doux">{commentaire(minutes)}</p>
        <Karot taille={150} humeur={minutes === 0 ? "doute" : "cool"} />
      </section>
      <div className="contenu">
        {note && <p className="note" role="status">{note}</p>}
        <section className="carte">
          <h2>En attente du verdict</h2>
          {attente.length === 0 && <p>Rien à juger pour l’instant. Le lave-vaisselle, lui, t’attend.</p>}
          <ul className="lignes">
            {attente.map((p) => {
              const c = corveeDe(d, p);
              return (
                <li key={p.id}>
                  <div><strong>{c.nom}</strong><small>{jourLisible(p.jour)}{p.notifieLe && ", parents prévenus"}</small></div>
                  <span className="temps">{p.minutes === null ? "temps à fixer" : `+${duree(p.minutes)}`}</span>
                  <Formulaire action={annuler}>
                    <input type="hidden" name="pointageId" value={p.id} />
                    <button className="lien" aria-label={`Annuler : ${c.nom}`}>Annuler</button>
                  </Formulaire>
                </li>
              );
            })}
          </ul>
        </section>
        <a className="bouton principal" href="/enfant/mission">J’ai fait une mission</a>
        <Formulaire action={prevenir} className="pile">
          <button disabled={!aSignaler}>Prévenir mes parents</button>
        </Formulaire>
        {!aSignaler && attente.length > 0 && <p className="centre">Tes parents sont déjà au courant. Patience.</p>}
        <form action={seDeconnecter} className="centre"><button className="lien">Me déconnecter</button></form>
      </div>
    </main>
  );
}
