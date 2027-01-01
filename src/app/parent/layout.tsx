import type { ReactNode } from "react";
import { Menu } from "@/composants/Menu";
import { acces } from "@/lib/auth";
import { enAttente } from "@/lib/domaine";
import { seDeconnecter } from "../actions";

export default async function CadreParent({ children }: { children: ReactNode }) {
  const { d } = await acces("parent");
  return (
    <div className="large">
      <header className="barre parent">
        <Menu attente={enAttente(d).length} />
        <form action={seDeconnecter}><button className="lien">Quitter</button></form>
      </header>
      {children}
    </div>
  );
}
