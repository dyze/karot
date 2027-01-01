"use client";

export default function Erreur({ reset }: { reset: () => void }) {
  return <main className="etroit entree"><h1>Karot a glissé</h1><p>Quelque chose n’a pas marché. Réessaie, et préviens un parent si ça recommence.</p><button className="principal" onClick={reset}>Réessayer</button></main>;
}
