import type { Metadata } from "next";
import { Formulaire } from "@/composants/Formulaire";
import { Karot } from "@/composants/Karot";
import { acces } from "@/lib/auth";
import { DOMAINES } from "@/lib/catalogue";
import { duree, jourLocal, veille } from "@/lib/temps";
import { pointer, proposer } from "../../actions";

export const metadata: Metadata = { title: "J’ai fait une mission" };

export default async function ChoixCorvee() {
  const { d } = await acces("enfant");
  const corvees = d.corvees.filter((c) => c.active && c.statut === "acceptee");
  const aujourdhui = jourLocal(new Date());
  const jours = (
    <fieldset className="jours">
      <legend>C’était quand ?</legend>
      <label><input type="radio" name="jour" value={aujourdhui} defaultChecked />Aujourd’hui</label>
      <label><input type="radio" name="jour" value={veille(aujourdhui)} />Hier</label>
    </fieldset>
  );
  return (
    <main className="etroit">
      <header className="titre">
        <div><a href="/enfant">Retour</a><h1>Alors, t’as fait quoi ?</h1><a href="#autre">Pas dans la liste ?</a></div>
        <Karot taille={84} humeur="doute" />
      </header>
      <div className="contenu">
        <Formulaire action={pointer} className="pile">
          {jours}
          {DOMAINES.map((domaine) => {
            const liste = corvees.filter((c) => c.domaine === domaine);
            return liste.length > 0 && (
              <fieldset key={domaine} className="choix">
                <legend>{domaine}</legend>
                {liste.map((c) => (
                  <label key={c.id}>
                    <input type="radio" name="corveeId" value={c.id} required />
                    <span><strong>{c.nom}</strong>{c.blague && <small>{c.blague}</small>}</span>
                    <span className="temps">+{duree(c.minutes ?? 0)}</span>
                  </label>
                ))}
              </fieldset>
            );
          })}
          <div className="pied"><button className="principal">C’est fait</button></div>
        </Formulaire>
        <section id="autre" className="carte">
          <h2>Autre mission</h2>
          <p>Tes parents fixeront le temps gagné. Si c’est validé, elle rejoint la liste.</p>
          <Formulaire action={proposer} className="pile">
            <label>Qu’est-ce que tu as fait ?<input name="nom" maxLength={80} required placeholder="Ex. dompter le tas de chaussettes" /></label>
            {jours}
            <button>Proposer cette mission</button>
          </Formulaire>
        </section>
      </div>
    </main>
  );
}
