import type { Metadata } from "next";
import { Formulaire } from "@/composants/Formulaire";
import { acces } from "@/lib/auth";
import { DOMAINES } from "@/lib/catalogue";
import type { Corvee } from "@/lib/types";
import { enregistrerCorvee } from "../../actions";

export const metadata: Metadata = { title: "Tableau des temps" };

function Ligne({ c }: { c?: Corvee }) {
  return (
    <Formulaire action={enregistrerCorvee} vider={!c} className={c?.active === false ? "ligne-temps inactive" : "ligne-temps"}>
      {c && <input type="hidden" name="corveeId" value={c.id} />}
      <label className="nom">Mission<input name="nom" defaultValue={c?.nom} maxLength={80} required /></label>
      <label>Domaine<select name="domaine" defaultValue={c?.domaine ?? "Maison"}>{DOMAINES.map((x) => <option key={x}>{x}</option>)}</select></label>
      <label className="min">Minutes<input name="minutes" type="number" min={1} max={600} defaultValue={c?.minutes ?? undefined} required /></label>
      {c && <label className="case"><input name="active" type="checkbox" defaultChecked={c.active} />Active</label>}
      <button>{c ? "Enregistrer" : "Ajouter"}</button>
    </Formulaire>
  );
}

export default async function TableauDesTemps() {
  const { d } = await acces("parent");
  const corvees = d.corvees.filter((c) => c.statut === "acceptee");
  return (
    <main>
      <header className="titre"><div><h1>Tableau des temps</h1><p>Changer un temps ne modifie pas les missions déjà pointées.</p></div></header>
      <div className="contenu">
        <section className="carte"><h2>Ajouter une mission</h2><Ligne /></section>
        {DOMAINES.map((domaine) => {
          const liste = corvees.filter((c) => c.domaine === domaine);
          return liste.length > 0 && (
            <section key={domaine} className="carte"><h2>{domaine}</h2>{liste.map((c) => <Ligne key={c.id} c={c} />)}</section>
          );
        })}
      </div>
    </main>
  );
}
