const ENCRE = "#22103F";

/** La mascotte. « cool » porte des lunettes, « doute » lève un sourcil. */
export function Karot({ humeur = "cool", taille }: { humeur?: "cool" | "doute"; taille: number }) {
  return (
    <svg className="karot" aria-hidden="true" viewBox="0 0 200 250" width={taille} height={taille * 1.25}>
      <path d="M98 66C70 50 62 26 70 6c20 8 30 30 30 56zM102 66c28-14 40-36 34-54-22 6-34 28-36 52z" fill="#1E8E4E" />
      <path d="M100 64C88 40 92 16 102 0c12 16 14 40 2 64z" fill="#35B56B" />
      <path d="M36 92C34 52 166 52 164 92c-2 62-38 134-64 152C74 226 38 154 36 92z" fill="#FF7A1F" />
      <path d="M140 66c16 6 25 14 24 26-2 62-38 134-64 152-4-3-8-7-12-11 34-36 60-104 52-167z" fill="#DB5208" />
      <path d="M52 150h26M110 176h24M78 204h18" stroke="#B94300" strokeWidth="5" strokeLinecap="round" />
      {humeur === "cool" ? (
        <>
          <path d="M48 92h46v16a20 20 0 0 1-40 2zM106 92h46l-6 18a20 20 0 0 1-40-2z" fill={ENCRE} />
          <path d="M90 95h20" stroke={ENCRE} strokeWidth="7" />
          <path d="M58 98h10l-8 12zM116 98h10l-8 12z" fill="#fff" />
        </>
      ) : (
        <>
          <circle cx="76" cy="102" r="15" fill="#fff" /><circle cx="124" cy="102" r="15" fill="#fff" />
          <circle cx="81" cy="103" r="7" fill={ENCRE} /><circle cx="129" cy="103" r="7" fill={ENCRE} />
          <path d="M58 84l32 4M110 76l32-8" stroke={ENCRE} strokeWidth="7" strokeLinecap="round" />
        </>
      )}
      <path d="M84 136c12 8 26 6 34-6" fill="none" stroke={ENCRE} strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}
