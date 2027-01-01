#!/usr/bin/env bash
# Partie du déploiement qui s'exécute sur le serveur. Lancée par deployer.ts.
#   installer.sh deployer <domaine> <commit>
#   installer.sh revenir [--avec-donnees]
set -euo pipefail
umask 022

RACINE=/opt/karot
VERSIONS=$RACINE/versions
ACTUELLE=$RACINE/actuelle
DONNEES=/var/lib/karot
SAUVEGARDES=/var/backups/karot
CONFIGURATION=/etc/karot.env
SERVICE=/etc/systemd/system/karot.service
CADDYFILE=/etc/caddy/Caddyfile
VERSIONS_GARDEES=3
SAUVEGARDES_GARDEES=10

MAINTENANT=$(date +%Y%m%d-%H%M%S)
version_en_place=""   # version à rétablir si la bascule échoue
version_neuve=""      # dossier à supprimer en cas d'échec
sauvegarde=""         # données à rétablir si la bascule échoue
bascule_en_cours=non

etape() { printf '\n== %s\n' "$1"; }
echouer() { printf '\nArrêt : %s\n' "$1" >&2; exit 1; }

verifier_serveur() {
  etape "Vérification du serveur"
  [ -x /usr/bin/node ] || echouer "Node.js est absent de /usr/bin/node. Il faut la version 22.18 ou plus récente."
  /usr/bin/node -e 'const [a, b] = process.versions.node.split(".").map(Number); process.exit(a > 22 || (a === 22 && b >= 18) ? 0 : 1)' \
    || echouer "Node.js $(/usr/bin/node -v) est trop ancien. Il faut la version 22.18 ou plus récente."
  for outil in npm curl caddy; do
    command -v "$outil" >/dev/null || echouer "la commande $outil est absente."
  done
  systemctl is-active --quiet caddy || echouer "Caddy ne tourne pas en tant que service."
  [ -f "$CADDYFILE" ] || echouer "$CADDYFILE est absent."
  if ! systemctl is-active --quiet karot && (exec 3<>/dev/tcp/127.0.0.1/3000) 2>/dev/null; then
    echouer "le port 3000 est déjà pris par un autre programme."
  fi
}

construire() {
  etape "Construction de la version $(basename "$version_neuve")"
  mkdir -p "$version_neuve"
  cp -R "$1/." "$version_neuve"
  chmod -R u=rwX,go=rX "$version_neuve"
  (cd "$version_neuve" && npm ci --no-audit --no-fund && KAROT_COMMIT=$2 npm run build)
  id karot >/dev/null 2>&1 || useradd --system --user-group --shell /usr/sbin/nologin karot
  chown -R karot:karot "$version_neuve/.next"
}

creer_configuration() {
  [ -f "$CONFIGURATION" ] && return
  etape "Création de $CONFIGURATION"
  install -m 600 "$version_neuve/.env.exemple" "$CONFIGURATION"
  sed -i "s|^KAROT_URL=.*|KAROT_URL=https://$1|" "$CONFIGURATION"
}

arreter_site() {
  if systemctl is-active --quiet karot; then systemctl stop karot; fi
}

sauvegarder_donnees() {
  [ -d "$DONNEES" ] || return 0
  etape "Sauvegarde des données dans $1"
  install -d -m 700 "$SAUVEGARDES"
  tar -czf "$1.partiel" -C "$DONNEES" .
  mv "$1.partiel" "$1"
  sauvegarde=$1
}

restaurer_donnees() {
  find "$DONNEES" -mindepth 1 -delete
  tar -xzpf "$1" -C "$DONNEES"
}

site_repond() {
  for _ in $(seq 30); do
    sleep 1
    # Cette page lit les données : elle prouve que le site et son dossier fonctionnent.
    if systemctl is-active --quiet karot && curl -fsS -o /dev/null --noproxy '*' http://127.0.0.1:3000/installation 2>/dev/null; then return 0; fi
  done
  return 1
}

activer() {
  etape "Démarrage de la version $(basename "$1")"
  ln -sfn "$1" "$ACTUELLE" \
    && cp "$1/deploiement/karot.service" "$SERVICE" \
    && systemctl daemon-reload \
    && systemctl enable --quiet karot \
    && { systemctl reset-failed karot 2>/dev/null || true; } \
    && systemctl restart karot \
    && site_repond
}

annuler_bascule() {
  etape "Échec : retour à l'état précédent"
  journalctl -u karot -n 20 --no-pager || true
  systemctl stop karot || true
  if [ -n "$sauvegarde" ]; then restaurer_donnees "$sauvegarde"; fi
  if [ -z "$version_en_place" ]; then
    rm -f "$ACTUELLE"
    echo "Aucune version précédente : le site est arrêté."
  elif activer "$version_en_place"; then
    echo "La version précédente est de nouveau en ligne."
  else
    echo "La version précédente ne répond pas non plus. Voir : sudo journalctl -u karot -n 50"
  fi
}

terminer() {
  local code=$?
  trap - EXIT
  set +e
  if [ "$code" -ne 0 ]; then
    if [ "$bascule_en_cours" = oui ]; then
      annuler_bascule
    elif [ -n "$version_neuve" ]; then
      printf '\nLa préparation a échoué. Le site en ligne n’a pas changé.\n'
    fi
    if [ -n "$version_neuve" ]; then rm -rf "$version_neuve"; fi
  fi
  exit "$code"
}

brancher_caddy() {
  grep -qF "$1" "$CADDYFILE" && return
  etape "Ajout de $1 à Caddy"
  local copie="$CADDYFILE.avant-karot-$MAINTENANT"
  cp -p "$CADDYFILE" "$copie"
  { echo; grep -v '^#' "$ACTUELLE/deploiement/Caddyfile" | sed "s/votre-domaine\.example/$1/"; } >> "$CADDYFILE"
  if ! { caddy validate --config "$CADDYFILE" --adapter caddyfile && systemctl reload caddy; }; then
    cp -p "$copie" "$CADDYFILE"
    echouer "Caddy refuse la configuration. Son fichier a été remis comme avant. Karot tourne, mais n'est pas encore accessible de l'extérieur."
  fi
}

faire_le_menage() {
  local en_ligne precedente
  en_ligne=$(readlink -f "$ACTUELLE")
  precedente=$(cat "$en_ligne/.precedente" 2>/dev/null || true)
  ls -1d "$VERSIONS"/*/ | sort -r | tail -n +$((VERSIONS_GARDEES + 1)) | while read -r dossier; do
    dossier=${dossier%/}
    case "$dossier" in "$en_ligne" | "$precedente") ;; *) rm -rf "$dossier" ;; esac
  done
  if [ -d "$SAUVEGARDES" ]; then
    find "$SAUVEGARDES" -name '*.tar.gz' -printf '%T@ %p\n' | sort -rn | tail -n +$((SAUVEGARDES_GARDEES + 1)) | cut -d' ' -f2- | xargs -r -d '\n' rm -f
  fi
}

deployer() {
  local domaine=$1 commit=$2 source
  source=$(cd "$(dirname "$0")/.." && pwd)
  verifier_serveur
  version_neuve=$VERSIONS/$MAINTENANT-$commit
  construire "$source" "$commit"
  creer_configuration "$domaine"
  printf '%s' "$version_en_place" > "$version_neuve/.precedente"

  bascule_en_cours=oui
  arreter_site
  sauvegarder_donnees "$SAUVEGARDES/avant-$(basename "$version_neuve").tar.gz"
  activer "$version_neuve" || echouer "la nouvelle version ne répond pas."
  bascule_en_cours=non
  version_neuve=""

  brancher_caddy "$domaine"
  faire_le_menage
  etape "En ligne : https://$domaine"
  if [ ! -f "$DONNEES/utilisateurs.json" ]; then
    echo "Pour créer le premier compte, lisez le code d'installation : sudo cat $DONNEES/code-installation.txt"
  fi
}

revenir() {
  [ -n "$version_en_place" ] || echouer "aucune version n'est en ligne."
  local cible donnees_d_avant
  cible=$(cat "$version_en_place/.precedente")
  [ -n "$cible" ] && [ -d "$cible" ] || echouer "il n'y a pas de version précédente."
  donnees_d_avant=$SAUVEGARDES/avant-$(basename "$version_en_place").tar.gz
  if [ "${1:-}" = --avec-donnees ] && [ ! -f "$donnees_d_avant" ]; then echouer "$donnees_d_avant est absent."; fi

  bascule_en_cours=oui
  arreter_site
  sauvegarder_donnees "$SAUVEGARDES/avant-retour-$MAINTENANT.tar.gz"
  if [ "${1:-}" = --avec-donnees ]; then restaurer_donnees "$donnees_d_avant"; fi
  activer "$cible" || echouer "la version précédente ne répond pas."
  bascule_en_cours=non
  etape "Retour effectué : $(basename "$cible") est en ligne"
}

[ "$(id -u)" -eq 0 ] || echouer "ce script se lance avec sudo."
exec 9> /run/karot-deploiement.lock
flock -n 9 || echouer "un autre déploiement est en cours."
if [ -L "$ACTUELLE" ]; then version_en_place=$(readlink -f "$ACTUELLE"); fi
trap terminer EXIT
trap 'exit 1' INT TERM HUP

case "${1:-}" in
  deployer) [ $# -eq 3 ] || echouer "il faut un domaine et un commit."; deployer "$2" "$3" ;;
  revenir) revenir "${2:-}" ;;
  *) echouer "action inconnue." ;;
esac
