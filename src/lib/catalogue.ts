import type { Corvee } from "./types.ts";

export const DOMAINES = ["Chambre", "Cuisine", "Linge", "Maison", "Extérieur et animaux", "Autre"] as const;

const LIGNES: [domaine: string, nom: string, minutes: number, blague: string][] = [
  ["Chambre", "Faire son lit", 5, "Il sera défait ce soir, et alors ?"],
  ["Chambre", "Ranger sa chambre", 20, "On doit revoir le sol"],
  ["Chambre", "Changer ses draps", 15, "La housse de couette va résister"],
  ["Cuisine", "Mettre et débarrasser la table", 10, "Les deux. Oui, les deux."],
  ["Cuisine", "Vider le lave-vaisselle", 10, "Aucune assiette blessée, si possible"],
  ["Cuisine", "Remplir le lave-vaisselle", 10, "Tetris, mais avec des restes"],
  ["Cuisine", "Préparer le dîner", 40, "Les céréales ne comptent pas"],
  ["Cuisine", "Nettoyer le plan de travail et l’évier", 10, "Les miettes ont assez vécu"],
  ["Linge", "Lancer une lessive", 15, "Sans tout teindre en rose"],
  ["Linge", "Étendre une lessive", 15, "Le sèche-linge humain, c’est toi"],
  ["Linge", "Plier et ranger le linge", 20, "Retrouve la deuxième chaussette"],
  ["Maison", "Sortir les poubelles et le tri", 10, "Opération odorante"],
  ["Maison", "Passer l’aspirateur", 15, "Sous le canapé aussi"],
  ["Maison", "Nettoyer la salle de bain", 30, "Courage, soldat"],
  ["Maison", "Faire les vitres d’une pièce", 20, "Le monde extérieur existe"],
  ["Maison", "Faire une petite course", 20, "Et rapporter la monnaie"],
  ["Extérieur et animaux", "S’occuper de l’animal", 10, "Il te le rendra en poils"],
  ["Extérieur et animaux", "Promener le chien", 20, "Ou l’inverse"],
  ["Extérieur et animaux", "Tondre la pelouse", 40, "Avec l’accord d’un parent"],
  ["Extérieur et animaux", "Laver la voiture", 30, "La voiture, pas le voisin"],
];

export function catalogueDeDepart(nouvelId: () => string): Corvee[] {
  return LIGNES.map(([domaine, nom, minutes, blague]) => ({
    id: nouvelId(), nom, domaine, blague, minutes, active: true, statut: "acceptee", auteurId: null,
  }));
}
