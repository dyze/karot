import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";

const N = 2 ** 15;
const deriver = (secret: string, sel: Buffer) =>
  new Promise<Buffer>((ok, ko) => scrypt(secret, sel, 32, { N, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (e, k) => (e ? ko(e) : ok(k))));

export async function hacher(secret: string): Promise<string> {
  const sel = randomBytes(16);
  return `${sel.toString("base64url")}.${(await deriver(secret, sel)).toString("base64url")}`;
}

export async function verifier(secret: string, hache: string): Promise<boolean> {
  const [sel = "", cle = ""] = hache.split(".");
  const attendu = Buffer.from(cle, "base64url");
  const obtenu = await deriver(secret, Buffer.from(sel, "base64url"));
  return attendu.length === obtenu.length && timingSafeEqual(attendu, obtenu);
}

export const nouveauJeton = () => randomBytes(32).toString("base64url");
export const empreinte = (jeton: string) => createHash("sha256").update(jeton).digest("hex");
