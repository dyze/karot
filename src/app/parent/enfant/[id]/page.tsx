import { notFound } from "next/navigation";
import { Historique } from "@/composants/Historique";
import { acces } from "@/lib/auth";
import { solde } from "@/lib/domaine";
import { duree } from "@/lib/temps";

export default async function HistoriqueEnfant({ params }: { params: Promise<{ id: string }> }) {
  const { d } = await acces("parent");
  const { id } = await params;
  const e = d.utilisateurs.find((u) => u.id === id && u.role === "enfant");
  if (!e) notFound();
  return (
    <main>
      <header className="titre"><div><a href="/parent">Retour</a><h1>{e.nom}</h1><p>{duree(solde(d, e.id))} au compteur</p></div></header>
      <div className="contenu"><section className="carte"><Historique d={d} enfantId={e.id} /></section></div>
    </main>
  );
}
