import type { NextConfig } from "next";
import paquet from "./package.json" with { type: "json" };

const { KAROT_COMMIT } = process.env;

const config: NextConfig = {
  poweredByHeader: false,
  // Inscrite dans le site à la construction : elle décrit le code, pas les données.
  env: { KAROT_VERSION: KAROT_COMMIT ? `${paquet.version} · ${KAROT_COMMIT}` : paquet.version },
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "same-origin" },
        { key: "X-Robots-Tag", value: "noindex, nofollow" },
      ],
    }];
  },
};
export default config;
