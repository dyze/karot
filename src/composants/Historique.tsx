import { corveeDe } from "@/lib/domaine";
import { duree, jourLisible, jourLocal } from "@/lib/temps";
import type { Donnees } from "@/lib/types";

const STATUT = { attente: "En attente", validee: "Validée", refusee: "Refusée" } as const;

/** Missions, déductions et remises à zéro d'un enfant, les plus récentes d'abord. */
export function Historique({ d, enfantId }: { d: Donnees; enfantId: string }) {
  const nom = (id: string | null) => d.utilisateurs.find((u) => u.id === id)?.nom ?? "un parent";
  const lignes = [
    ...d.pointages.filter((p) => p.enfantId === enfantId).map((p) => ({
      id: p.id, date: p.creeLe, titre: corveeDe(d, p).nom, statut: p.statut as string,
      detail: `${jourLisible(p.jour)}. ${STATUT[p.statut]}${p.reponduPar ? ` par ${nom(p.reponduPar)}` : ""}.`,
      mot: p.mot, temps: p.minutes === null ? "" : p.statut === "refusee" ? "0 min" : `+${duree(p.minutes)}`,
    })),
    ...d.mouvements.filter((m) => m.enfantId === enfantId && m.motif !== "validation").map((m) => ({
      id: m.id, date: m.date, titre: m.motif === "deduction" ? "Temps utilisé" : "Remise à zéro", statut: "retrait",
      detail: `${jourLisible(jourLocal(new Date(m.date)))}. Par ${nom(m.auteurId)}.`, mot: null, temps: `-${duree(-m.minutes)}`,
    })),
  ].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 200);
  if (lignes.length === 0) return <p>Encore rien ici. Une page blanche, pleine de promesses.</p>;
  return (
    <ul className="lignes">
      {lignes.map((l) => (
        <li key={l.id} className={l.statut}>
          <div><strong>{l.titre}</strong><small>{l.detail}</small>{l.mot && <small className="mot">« {l.mot} »</small>}</div>
          <span className="temps">{l.temps}</span>
        </li>
      ))}
    </ul>
  );
}
