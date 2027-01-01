"use client";

import { startTransition, useActionState, useEffect, useRef, type ReactNode } from "react";
import type { Etat } from "@/app/actions";

type Props = {
  action: (etat: Etat, f: FormData) => Promise<Etat>;
  children: ReactNode;
  className?: string;
  /** Vide les champs après une réussite. */
  vider?: boolean;
};

/** Formulaire avec message d'erreur ou de réussite, qui garde la saisie en cas d'erreur. */
export function Formulaire({ action, children, className, vider }: Props) {
  const [etat, envoyer, enCours] = useActionState(action, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (vider && etat.ok) ref.current?.reset(); }, [etat, vider]);
  return (
    <form
      ref={ref}
      action={envoyer}
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        if (enCours) return;
        const f = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
        startTransition(() => envoyer(f));
      }}
    >
      <fieldset className="nu" disabled={enCours}>{children}</fieldset>
      <p className={etat.erreur ? "message erreur" : "message"} role="status">{etat.erreur ?? etat.ok}</p>
    </form>
  );
}
