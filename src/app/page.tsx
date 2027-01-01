import { redirect } from "next/navigation";
import { connecte } from "@/lib/auth";
import { stockage } from "@/lib/stockage";

export default async function Accueil() {
  const d = await stockage.lire();
  const moi = await connecte(d);
  if (moi) redirect(moi.role === "parent" ? "/parent" : "/enfant");
  redirect(d.utilisateurs.length === 0 ? "/installation" : "/connexion");
}
