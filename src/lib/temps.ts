export const FUSEAU = process.env.KAROT_FUSEAU || "Europe/Paris";

/** 85 → « 1 h 25 », 60 → « 1 h », 20 → « 20 min ». */
export function duree(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${String(m).padStart(2, "0")}`;
}

/** Jour local au format AAAA-MM-JJ. */
export function jourLocal(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: FUSEAU, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

export function veille(jour: string): string {
  return new Date(Date.parse(`${jour}T12:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
}

export function jourLisible(jour: string, maintenant = new Date()): string {
  const aujourdhui = jourLocal(maintenant);
  if (jour === aujourdhui) return "Aujourd’hui";
  if (jour === veille(aujourdhui)) return "Hier";
  return new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", day: "numeric", month: "long" }).format(new Date(`${jour}T12:00:00Z`));
}
