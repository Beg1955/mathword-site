#!/bin/bash
# ============================================================================
#  Installateur des onglets Word « Macros Maxima » et « GeoGebra » pour WordMat
#  mathword.fr — Mac
#  Installe, met à jour (il suffit de le relancer) ou désinstalle (--desinstaller).
#  Les fichiers vont dans le conteneur de Microsoft Office, le seul que Word peut lire :
#    ~/Library/Group Containers/UBF8T346G9.Office/MathWord          macros, menu, fiches d'aide
#    ~/Library/Group Containers/UBF8T346G9.Office/User Content/Startup/Word   onglets .dotm
#  Au premier démarrage de Word, l'onglet Macros Maxima demande à WordMat de charger les macros.
# ============================================================================
ADRESSE="${MATHWORD_ADRESSE:-https://mathword.fr/aide/telechargement/}"
GC="$HOME/Library/Group Containers/UBF8T346G9.Office"
DEST="$GC/MathWord"

titre()  { printf '\n\033[36m%s\033[0m\n' "$1"; }
ok()     { printf '  \033[32m[ok]\033[0m %s\n' "$1"; }
info()   { printf '  %s\n' "$1"; }
alerte() { printf '  \033[33m[!]\033[0m %s\n' "$1"; }
arret()  { printf '\n\033[31mERREUR : %s\033[0m\n\n' "$1"; exit 1; }

# dossier de démarrage de Word (noms « .localized » sur le disque, selon les versions d'Office)
dossier_demarrage() {
  local uc
  if [ -d "$GC/User Content.localized" ]; then uc="$GC/User Content.localized"
  elif [ -d "$GC/User Content" ]; then uc="$GC/User Content"
  else uc="$GC/User Content.localized"; fi
  if [ -d "$uc/Startup.localized/Word" ]; then echo "$uc/Startup.localized/Word"
  elif [ -d "$uc/Startup/Word" ]; then echo "$uc/Startup/Word"
  else echo "$uc/Startup.localized/Word"; fi
}
DEMARRAGE="$(dossier_demarrage)"

version_installee() { [ -f "$DEST/version.txt" ] && tr -d ' \r\n' < "$DEST/version.txt"; }

# vrai si la version $1 est plus récente que $2
plus_recente() {
  [ -z "$2" ] && return 0
  [ "$1" = "$2" ] && return 1
  [ "$(printf '%s\n%s\n' "$1" "$2" | sort -t. -k1,1n -k2,2n -k3,3n | tail -n1)" = "$1" ]
}

attendre_fermeture_word() {
  while pgrep -x "Microsoft Word" >/dev/null 2>&1; do
    alerte "Word est ouvert : enregistrez vos documents et quittez Word (Cmd+Q)."
    read -r -p "  Puis appuyez sur Entrée pour continuer " _
  done
}

desinstaller() {
  titre "Désinstallation de MathWord"
  attendre_fermeture_word
  if [ -f "$DEST/onglets.txt" ]; then
    while IFS= read -r n; do
      n="${n%$'\r'}"
      [ -n "$n" ] && [ -f "$DEMARRAGE/$n" ] && rm -f "$DEMARRAGE/$n" && ok "retiré : $n"
    done < "$DEST/onglets.txt"
  fi
  rm -rf "$DEST" && ok "dossier supprimé : $DEST"
  info "Dans WordMat, la ligne « MathWord » du fichier de code peut être retirée (Paramètres de WordMat)."
  titre "MathWord est désinstallé."
}

installer() {
  titre "Installation des onglets Word MathWord (macros Maxima et GeoGebra pour WordMat)"
  [ -d "$GC" ] || arret "Microsoft Office ne semble pas installé (dossier $GC introuvable)."
  if [ ! -d "/Library/Application Support/Microsoft/Office365/User Content.localized/Add-Ins.localized/WordMat" ] \
     && ! ls "$DEMARRAGE"/WordMat*.dotm >/dev/null 2>&1; then
    alerte "WordMat ne semble pas installé. Les onglets MathWord s'en servent pour les calculs :"
    alerte "installez-le depuis https://www.eduap.com (gratuit), puis relancez cet installateur."
    read -r -p "  Continuer quand même ? (O/N) " r
    case "$r" in [oO]*) ;; *) exit 0 ;; esac
  fi

  local tmp; tmp="$(mktemp -d "${TMPDIR:-/tmp}/mathword.XXXXXX")" || arret "dossier temporaire impossible."
  local enligne installee
  enligne="$(curl -fsSL "${ADRESSE}version.txt?t=$(date +%s)" 2>/dev/null | tr -d ' \r\n')"
  installee="$(version_installee)"
  if [ -n "$enligne" ]; then
    info "Version disponible : $enligne"
    [ -n "$installee" ] && info "Version installée  : $installee"
    if [ -n "$installee" ] && ! plus_recente "$enligne" "$installee"; then
      read -r -p "  MathWord est déjà à jour. Réinstaller quand même ? (O/N) " r
      case "$r" in [oO]*) ;; *) exit 0 ;; esac
    fi
    info "Téléchargement (quelques Mo)..."
    curl -fSL --progress-bar "${ADRESSE}MathWord.zip?t=$(date +%s)" -o "$tmp/MathWord.zip" || arret "téléchargement impossible."
  elif [ -f "./MathWord.zip" ]; then
    alerte "pas d'accès à mathword.fr : installation du fichier MathWord.zip placé à côté de l'installateur."
    cp "./MathWord.zip" "$tmp/MathWord.zip"
  else
    arret "impossible de joindre $ADRESSE (connexion Internet ?)."
  fi

  attendre_fermeture_word
  info "Décompression..."
  unzip -q -o "$tmp/MathWord.zip" -d "$tmp" || arret "le fichier téléchargé est illisible."
  local src="$tmp/MathWord"
  [ -f "$src/version.txt" ] || arret "le fichier téléchargé est incomplet."

  mkdir -p "$DEST"
  for d in macros aide menu; do
    rm -rf "${DEST:?}/$d"
    [ -d "$src/$d" ] && cp -R "$src/$d" "$DEST/$d"
  done
  cp "$src/version.txt" "$DEST/"
  printf "; Fichier fabriqué par l'installateur MathWord\nDossierAide=%s\n" "$DEST/aide" > "$DEST/aide.ini"
  ok "macros Maxima, menu et fiches d'aide : $DEST"

  mkdir -p "$DEMARRAGE"
  : > "$DEST/onglets.txt"
  for f in "$src/word/"*; do
    [ -f "$f" ] || continue
    n="$(basename "$f")"
    cp "$f" "$DEMARRAGE/$n"
    echo "$n" >> "$DEST/onglets.txt"
    case "$n" in *.dotm) ok "onglet Word : ${n%.dotm}" ;; esac
  done
  # fichiers venus d'Internet : retirer la quarantaine, sinon Word peut bloquer les macros
  xattr -dr com.apple.quarantine "$DEST" "$DEMARRAGE" 2>/dev/null
  # copie de l'installateur (relance possible sans le site)
  [ -f "$0" ] && cp "$0" "$DEST/installer-mac.sh" 2>/dev/null

  rm -rf "$tmp"
  titre "MathWord $(version_installee) est installé. Ouvrez Word : les onglets « Macros Maxima » et « GeoGebra » sont dans le ruban."
  info "Au premier démarrage, Word peut demander l'autorisation d'accéder aux fichiers : acceptez."
  info "Pour une mise à jour : relancez cet installateur."
}

case "$1" in
  --desinstaller|-d) desinstaller ;;
  --forcer|-f) installer ;;
  *)
    if [ -n "$(version_installee)" ]; then
      titre "MathWord $(version_installee) est déjà installé sur ce Mac."
      info "1. Mettre à jour (ou réinstaller)"
      info "2. Désinstaller"
      info "3. Quitter"
      read -r -p "  Votre choix : " c
      case "$c" in 1) installer ;; 2) desinstaller ;; *) exit 0 ;; esac
    else
      installer
    fi ;;
esac
