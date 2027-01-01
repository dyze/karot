# Karot : design

Un enfant gagne du temps de loisir en faisant des corvées. Il pointe ce qu'il a fait, un parent valide, et le temps s'ajoute à son compteur.

## Objectifs

- Une seule famille, avec plusieurs enfants et plusieurs parents, et un compteur par enfant.
- Un usage d'abord sur téléphone, drôle et adapté à un ado de 14 ans.
- Des données lisibles et faciles à copier, sur un serveur de la famille.

## Hors objectifs

- Ouverture au public ou inscription libre.
- Serveur de base de données.
- Plafond de temps gagné, punitions ou temps négatif.

## Parcours d'une corvée

```mermaid
flowchart LR
  A[L'enfant pointe] --> B[En attente]
  P[L'enfant propose une corvée] --> B
  B --> C{Un parent répond}
  C -- valide --> D[Temps ajouté]
  C -- refuse --> E[Refusée, sans perte de temps]
  D --> F[Déduction ou remise à zéro par un parent]
```

## Règles

| Sujet | Règle |
| --- | --- |
| Date | Une corvée se pointe pour aujourd'hui ou hier. |
| Annulation | L'enfant peut annuler tant qu'aucun parent n'a répondu. |
| Temps figé | Le temps d'une corvée de la liste est celui du moment du pointage. |
| Corvée proposée | Le parent fixe son temps en la validant. Elle rejoint alors la liste, pour tous les enfants. |
| Proposition refusée | Elle ne rejoint pas la liste. |
| Validation | Le premier parent qui répond décide. |
| Notification | L'enfant prévient ses parents quand il pense avoir fini, une fois par lot de corvées. |
| Déduction | Jamais plus que le solde. |
| Remise à zéro | L'historique reste. Les corvées en attente compteront dans le nouveau compteur. |

## Architecture

```mermaid
flowchart LR
  N[Navigateur] -- HTTPS --> C[Caddy] -- 127.0.0.1:3000 --> A[Actions et pages Next.js]
  A --> R[domaine.ts : règles]
  A --> S[stockage.ts] --> J[(Fichiers JSON)]
  A --> M[courriel.ts] -- SMTP --> E[E-mail aux parents]
```

### Dépendances

| Paquet | Rôle |
| --- | --- |
| `next`, `react`, `react-dom` | Pages et actions du site |
| `server-only` | Empêche d'envoyer du code serveur au navigateur |
| `nodemailer` | Envoi des e-mails |
| `@fontsource/bowlby-one`, `@fontsource-variable/figtree` | Polices servies par le site |
| `typescript`, `@types/*` | Développement seulement |

### Fichiers de données

| Fichier | Contenu |
| --- | --- |
| `famille.json` | Nom de la famille |
| `utilisateurs.json` | Comptes, avec mots de passe et codes hachés |
| `corvees.json` | Tableau des temps et corvées proposées |
| `mouvements.json` | Gains, déductions et remises à zéro |
| `pointages.json` | Corvées pointées et leur statut |
| `sessions.json` | Connexions ouvertes, valables 60 jours |

- Les opérations passent une par une, dans un seul processus.
- Chaque fichier est écrit à côté, puis remplace l'ancien.
- Un mouvement est écrit avant son pointage. Si une coupure les sépare, la lecture suivante termine la validation.
- Une copie est faite avant la première modification de chaque jour. Les 14 dernières sont gardées.

### Sécurité

- Le premier compte demande un code écrit dans un fichier du serveur.
- Un parent se connecte avec son e-mail et un mot de passe d'au moins 10 caractères, un enfant avec son pseudo et un code à 6 chiffres.
- Cinq essais ratés bloquent un compte pendant 15 minutes.

## Déploiement

Un service systemd derrière Caddy. Les étapes sont dans le [README](../README.md#installer-sur-un-serveur-avec-caddy).
