import type { Metadata } from "next";
import { Historique } from "@/composants/Historique";
import { Karot } from "@/composants/Karot";
import { acces } from "@/lib/auth";

export const metadata: Metadata = { title: "Mon historique" };

export default async function MonHistorique() {
  const { d, moi } = await acces("enfant");
  return (
    <main className="etroit">
      <header className="titre"><div><a href="/enfant">Retour</a><h1>Tes exploits, archivés</h1></div><Karot taille={84} /></header>
      <div className="contenu"><section className="carte"><Historique d={d} enfantId={moi.id} /></section></div>
    </main>
  );
}
