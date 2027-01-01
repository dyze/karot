/** Limite les essais de connexion : 5 échecs bloquent un compte pendant 15 minutes. */
const MAX = 5;
const BLOCAGE = 15 * 60_000;

export class Essais {
  private echecs = new Map<string, { n: number; jusqua: number }>();

  bloque(cle: string, t = Date.now()): boolean {
    const e = this.echecs.get(cle);
    if (e && e.jusqua <= t) this.echecs.delete(cle);
    return !!e && e.jusqua > t && e.n >= MAX;
  }
  /** À appeler avant la vérification, pour que des essais simultanés comptent tous. */
  compter(cle: string, t = Date.now()) {
    if (this.echecs.size > 10_000) for (const [k, e] of this.echecs) if (e.jusqua <= t) this.echecs.delete(k);
    this.echecs.set(cle, { n: (this.echecs.get(cle)?.n ?? 0) + 1, jusqua: t + BLOCAGE });
  }
  reussite(cle: string) { this.echecs.delete(cle); }
}
