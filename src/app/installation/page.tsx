import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Formulaire } from "@/composants/Formulaire";
import { Karot } from "@/composants/Karot";
import { codeInstallation } from "@/lib/auth";
import { stockage } from "@/lib/stockage";
import { installer } from "../actions";

export const metadata: Metadata = { title: "Installation" };

export default async function Installation() {
  await connection();
  if ((await stockage.lire()).utilisateurs.length > 0) redirect("/connexion");
  await codeInstallation();
  return (
    <main className="etroit entree">
      <Karot taille={130} />
      <h1>Bienvenue chez Karot</h1>
      <p>Créez le premier compte parent. Le code d’installation se trouve sur le serveur, dans le fichier <code>code-installation.txt</code> du dossier de données.</p>
      <Formulaire action={installer} className="carte pile">
        <label>Code d’installation<input name="code" inputMode="numeric" autoComplete="off" required /></label>
        <label>Nom de la famille<input name="famille" maxLength={60} required /></label>
        <label>Votre prénom<input name="nom" maxLength={40} autoComplete="given-name" required /></label>
        <label>Votre e-mail<input name="email" type="email" autoComplete="username" required /></label>
        <label>Mot de passe, 10 caractères au moins<input name="motDePasse" type="password" autoComplete="new-password" minLength={10} required /></label>
        <button className="principal">Créer la famille</button>
      </Formulaire>
    </main>
  );
}
