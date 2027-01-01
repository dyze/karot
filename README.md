# Karot

Un site web où un enfant gagne du temps de loisir en accomplissant des missions. L'enfant pointe, un parent valide, le compteur monte.

## Essayer sur son ordinateur

Il faut Node.js 22.18 ou plus récent.

```sh
npm ci
npm run dev
```

Ouvrez http://localhost:3000. Le code d'installation demandé est dans `donnees/code-installation.txt`.

## Installer sur un serveur avec Caddy

Il faut un serveur Linux avec systemd, Node.js 22.18 ou plus récent dans `/usr/bin/node`, Caddy en service, et un accès SSH avec `sudo`.

La même commande, lancée depuis votre ordinateur, sert à la première installation et à chaque mise à jour :

```sh
node deploiement/deployer.ts identifiant@votre-domaine.example
```

Ajoutez `--domaine votre-domaine.example` si le nom utilisé en SSH n'est pas celui du site. Seul ce qui est dans un commit est mis en ligne.

Le script :

1. construit la nouvelle version à part, pendant que le site continue de tourner ;
2. arrête le site, sauvegarde les données, puis démarre la nouvelle version ;
3. revient seul à la version et aux données précédentes si le site ne répond pas ;
4. ajoute le domaine à Caddy la première fois.

La version affichée en bas à droite du site contient le commit mis en ligne : comparez-le avec `git log -1 --oneline`.

**Premier compte** : ouvrez le site, puis lisez le code d'installation avec `sudo cat /var/lib/karot/code-installation.txt`.

**E-mails** : remplissez les lignes `KAROT_SMTP_…` avec `sudo nano /etc/karot.env`, puis `sudo systemctl restart karot`.

### Revenir en arrière

| Option à ajouter à la commande | Site | Données |
| --- | --- | --- |
| `--revenir` | Version précédente | Gardées telles quelles |
| `--revenir --avec-donnees` | Version précédente | Celles d'avant la dernière mise à jour |

Avec `--avec-donnees`, ce qui a été saisi depuis la mise à jour disparaît du site. Une copie reste dans `/var/backups/karot`.

Le serveur garde 3 versions et 10 sauvegardes, sur le même disque que le site.

## Données

Tout est dans des fichiers JSON, dans le dossier `KAROT_DONNEES`. Une copie est faite dans `sauvegardes/` avant la première modification de chaque jour, et les 14 dernières sont gardées. Elles sont sur le même disque : copiez aussi ce dossier ailleurs.

- Ne lancez jamais deux instances du site sur le même dossier.
- Arrêtez le service avant de modifier un fichier à la main ou de restaurer une copie.

## Développer

Les règles de travail sont dans [CLAUDE.md](CLAUDE.md), la conception dans [docs/Design.md](docs/Design.md).

```sh
npm run typecheck
npm test
npm run build
```
