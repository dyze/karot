import type { Metadata } from "next";
import { Formulaire } from "@/composants/Formulaire";
import { acces } from "@/lib/auth";
import type { Utilisateur } from "@/lib/types";
import { changerActivation, changerSecret, creerCompte } from "../../actions";

export const metadata: Metadata = { title: "Famille" };

const Code = ({ texte }: { texte: string }) => (
  <label>{texte}<input name="secret" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="off" title="6 chiffres" required /></label>
);

export default async function Famille() {
  const { d, moi } = await acces("parent");
  const compte = (u: Utilisateur) => (
    <li key={u.id} className={u.actif ? "" : "inactive"}>
      <div>
        <strong>{u.nom}{u.id === moi.id && " (vous)"}</strong><small>{u.email ?? "Se connecte avec ce pseudo et son code"}{!u.actif && ". Compte désactivé"}</small>
        {(u.role === "enfant" || u.id === moi.id) && (
          <details>
            <summary>{u.role === "enfant" ? "Changer le code" : "Changer le mot de passe"}</summary>
            <Formulaire action={changerSecret} vider className="pile">
              <input type="hidden" name="utilisateurId" value={u.id} />
              {u.role === "enfant" ? <Code texte="Nouveau code à 6 chiffres" /> :
                <label>Nouveau mot de passe, 10 caractères au moins<input name="secret" type="password" minLength={10} autoComplete="new-password" required /></label>}
              <button>Enregistrer</button>
            </Formulaire>
          </details>
        )}
      </div>
      {u.id !== moi.id && (
        <Formulaire action={changerActivation}>
          <input type="hidden" name="utilisateurId" value={u.id} />
          <button className="lien" name="actif" value={u.actif ? "non" : "oui"} aria-label={`${u.actif ? "Désactiver" : "Réactiver"} ${u.nom}`}>{u.actif ? "Désactiver" : "Réactiver"}</button>
        </Formulaire>
      )}
    </li>
  );
  return (
    <main>
      <header className="titre"><div><h1>{d.famille.nom ? `Famille ${d.famille.nom}` : "La famille"}</h1><p>Chacun son compte, chacun ses missions.</p></div></header>
      <div className="contenu">
        <section className="carte"><h2>Comptes</h2><ul className="lignes">{d.utilisateurs.map(compte)}</ul></section>
        <div className="grille">
          <section className="carte">
            <h2>Ajouter un enfant</h2>
            <Formulaire action={creerCompte} vider className="pile">
              <input type="hidden" name="role" value="enfant" />
              <label>Prénom ou pseudo<input name="nom" maxLength={40} autoComplete="off" required /></label>
              <Code texte="Code à 6 chiffres" />
              <button className="principal">Créer le compte</button>
            </Formulaire>
          </section>
          <section className="carte">
            <h2>Ajouter un parent</h2>
            <Formulaire action={creerCompte} vider className="pile">
              <input type="hidden" name="role" value="parent" />
              <label>Prénom<input name="nom" maxLength={40} autoComplete="off" required /></label>
              <label>E-mail<input name="email" type="email" autoComplete="off" required /></label>
              <label>Mot de passe, 10 caractères au moins<input name="secret" type="password" minLength={10} autoComplete="new-password" required /></label>
              <button>Créer le compte</button>
            </Formulaire>
          </section>
        </div>
      </div>
    </main>
  );
}
