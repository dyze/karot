"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function Menu({ attente }: { attente: number }) {
  const ici = usePathname();
  const lien = (href: string, texte: string) => <Link href={href} aria-current={ici === href ? "page" : undefined}>{texte}</Link>;
  return (
    <nav aria-label="Menu">
      {lien("/parent", attente > 0 ? `À valider (${attente})` : "À valider")}
      {lien("/parent/temps", "Temps")}
      {lien("/parent/famille", "Famille")}
    </nav>
  );
}
