import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource/bowlby-one/latin.css";
import "@fontsource-variable/figtree";
import "./styles.css";

export const metadata: Metadata = { title: { default: "Karot", template: "%s · Karot" }, description: "Des missions, du temps de loisir." };
// Chaque page dépend des fichiers JSON : rien ne doit être figé à la construction.
export const dynamic = "force-dynamic";
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#CDBBFF" };

export default function Racine({ children }: { children: ReactNode }) {
  return <html lang="fr"><body>{children}<footer className="version">Version {process.env.KAROT_VERSION}</footer></body></html>;
}
