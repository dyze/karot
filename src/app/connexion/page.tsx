import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Formulaire } from "@/composants/Formulaire";
import { Karot } from "@/composants/Karot";
import { connecte } from "@/lib/auth";
import { stockage } from "@/lib/stockage";
import { seConnecter } from "../actions";

export const metadata: Metadata = { title: "Connexion" };

export default async function Connexion({ searchParams }: { searchParams: Promise<{ role?: string }> }) {
  const d = await stockage.lire();
  if (d.utilisateurs.length === 0) redirect("/installation");
  if (await connecte(d)) redirect("/");
  const parent = (await searchParams).role === "parent";
  return (
    <main className="etroit entree">
      <Karot taille={150} humeur={parent ? "doute" : "cool"} />
      <h1>{parent ? "Côté parents" : "Mot de passe, camarade ?"}</h1>
      <nav className="onglets" aria-label="Type de compte">
        <a href="/connexion" aria-current={parent ? undefined : "page"}>Enfant</a>
        <a href="/connexion?role=parent" aria-current={parent ? "page" : undefined}>Parent</a>
      </nav>
      <Formulaire key={String(parent)} action={seConnecter} className="carte pile">
        <input type="hidden" name="role" value={parent ? "parent" : "enfant"} />
        <label>{parent ? "E-mail" : "Pseudo"}
          <input name="identifiant" type={parent ? "email" : "text"} autoComplete="username" autoCapitalize="none" required />
        </label>
        <label>{parent ? "Mot de passe" : "Code à 6 chiffres"}
          <input name="secret" type="password" inputMode={parent ? undefined : "numeric"} autoComplete="current-password" required />
        </label>
        <button className="principal">Entrer</button>
      </Formulaire>
    </main>
  );
}
