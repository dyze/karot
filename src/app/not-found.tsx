import { Karot } from "@/composants/Karot";

export default function Introuvable() {
  return <main className="etroit entree"><Karot taille={150} humeur="doute" /><h1>Page introuvable</h1><p>Elle a dû partir faire ses corvées.</p><a className="bouton principal" href="/">Retour à l’accueil</a></main>;
}
