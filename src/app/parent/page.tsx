import type { Metadata } from "next";
import { Formulaire } from "@/composants/Formulaire";
import { Karot } from "@/composants/Karot";
import { acces } from "@/lib/auth";
import { corveeDe, enAttente, solde } from "@/lib/domaine";
import { duree, jourLisible } from "@/lib/temps";
import { deduire, remettreAZero, repondre } from "../actions";

export const metadata: Metadata = { title: "À valider" };

export default async function AccueilParent() {
  const { d } = await acces("parent");
  const enfants = d.utilisateurs.filter((u) => u.role === "enfant" && u.actif);
  const nom = (id: string) => d.utilisateurs.find((u) => u.id === id)?.nom ?? "";
  const attente = enAttente(d);
  const finis = enfants.filter((e) => attente.some((p) => p.enfantId === e.id && p.notifieLe)).map((e) => e.nom);
  const liste = new Intl.ListFormat("fr").format(finis);
  return (
    <main>
      <header className="titre">
        <div>
          <h1>{finis.length > 0 ? `${liste} ${finis.length > 1 ? "disent" : "dit"} avoir fini` : "Le tribunal des missions"}</h1>
          <p>{attente.length === 0 ? "Rien à valider. Profitez du calme." : `${attente.length} mission${attente.length > 1 ? "s" : ""} à vérifier, loupe non fournie.`}</p>
        </div>
        <Karot taille={84} humeur={attente.length > 0 ? "doute" : "cool"} />
      </header>
      <div className="contenu">
        {enfants.length === 0 && <p className="note">Commencez par <a href="/parent/famille">créer le compte de votre enfant</a>.</p>}
        {attente.map((p) => {
          const c = corveeDe(d, p);
          const proposee = c.statut === "proposee";
          return (
            <Formulaire key={p.id} action={repondre} className="carte pile">
              <input type="hidden" name="pointageId" value={p.id} />
              <div><strong className="gros">{c.nom}</strong><small>{nom(p.enfantId)}, {jourLisible(p.jour).toLowerCase()}{p.minutes !== null && `, +${duree(p.minutes)}`}</small></div>
              {proposee && (
                <label>Idée de {nom(p.enfantId)}. Temps gagné, en minutes
                  <input name="minutes" type="number" min={1} max={600} defaultValue={15} required />
                  <small>Une fois validée, cette mission rejoint la liste.</small>
                </label>
              )}
              <div className="rang">
                <button className="sombre" name="reponse" value="valider">Valider</button>
                <details>
                  <summary>Refuser</summary>
                  <div className="pile">
                    <label>Un mot d’explication, si vous voulez<input name="mot" maxLength={300} /></label>
                    <button name="reponse" value="refuser" formNoValidate>Confirmer le refus</button>
                  </div>
                </details>
              </div>
            </Formulaire>
          );
        })}
        <div className="grille">
          {enfants.map((e) => {
            const s = solde(d, e.id);
            return (
              <section key={e.id} className="solde">
                <div className="entre"><h2>{e.nom}</h2><strong>{duree(s)}</strong></div>
                {s > 0 && (
                  <Formulaire action={deduire} vider className="pile">
                    <input type="hidden" name="enfantId" value={e.id} />
                    <label htmlFor={`deduire-${e.id}`}>Temps utilisé, en minutes</label>
                    <div className="rang"><input id={`deduire-${e.id}`} name="minutes" type="number" min={1} max={s} required /><button className="principal">Déduire</button></div>
                  </Formulaire>
                )}
                <div className="entre">
                  <a href={`/parent/enfant/${e.id}`}>Voir l’historique</a>
                  {s > 0 && (
                    <details>
                      <summary>Remettre à zéro</summary>
                      <Formulaire action={remettreAZero} className="pile">
                        <input type="hidden" name="enfantId" value={e.id} />
                        <button>Oui, effacer {duree(s)}</button>
                      </Formulaire>
                    </details>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </main>
  );
}
