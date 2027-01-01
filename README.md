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

Ces commandes conviennent à un serveur Linux avec systemd, Node.js 22.18 ou plus récent dans `/usr/bin/node`, et Caddy.

1. Copiez le code dans `/opt/karot`, puis construisez le site :

   ```sh
   sudo useradd --system --shell /usr/sbin/nologin karot
   cd /opt/karot
   sudo npm ci && sudo npm run build
   sudo chown -R karot:karot .next
   ```

2. Créez la configuration, puis adaptez-la :

   ```sh
   sudo install -m 600 .env.exemple /etc/karot.env
   sudo nano /etc/karot.env
   ```

3. Lancez le service :

   ```sh
   sudo cp deploiement/karot.service /etc/systemd/system/
   sudo systemctl daemon-reload
   sudo systemctl enable --now karot
   ```

4. Ajoutez le contenu de `deploiement/Caddyfile` à `/etc/caddy/Caddyfile` avec votre domaine, puis `sudo systemctl reload caddy`.

5. Ouvrez le site. Le code d'installation s'affiche avec `sudo cat /var/lib/karot/code-installation.txt`.

Pour mettre à jour : remplacez le code, relancez `npm ci`, `npm run build` et le `chown`, puis `sudo systemctl restart karot`.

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
