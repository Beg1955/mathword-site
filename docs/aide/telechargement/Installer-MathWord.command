#!/bin/bash
# Installe ou met à jour les onglets Word MathWord (macros Maxima pour WordMat) sur Mac.
# Double-cliquez sur ce fichier (la première fois : clic droit > Ouvrir).
# Il télécharge la dernière version de l'installateur sur mathword.fr.
# Pour désinstaller : bash Installer-MathWord.command --desinstaller
cd "$(dirname "$0")" || exit 1
URL="https://mathword.fr/aide/telechargement/installer-mac.sh"
TMP="${TMPDIR:-/tmp}/mathword-installer-$$.sh"
if curl -fsSL "$URL?t=$(date +%s)" -o "$TMP"; then
  bash "$TMP" "$@"
elif [ -f ./installer-mac.sh ]; then
  bash ./installer-mac.sh "$@"
else
  echo ""
  echo "Impossible de télécharger l'installateur depuis mathword.fr."
  echo "Vérifiez la connexion Internet, puis relancez ce fichier."
fi
echo ""
read -r -p "Appuyez sur Entrée pour fermer cette fenêtre." _
