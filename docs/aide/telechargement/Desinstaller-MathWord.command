#!/bin/bash
# ============================================================================
#  Désinstallation des onglets Word « Macros Maxima » et « GeoGebra » (MathWord) — Mac
#  Double-cliquez sur ce fichier (la première fois : clic droit > Ouvrir).
#  Ne demande ni connexion Internet ni mot de passe : seuls les fichiers de MathWord sont retirés,
#  WordMat et vos documents ne sont pas touchés.
# ============================================================================
GC="$HOME/Library/Group Containers/UBF8T346G9.Office"
DEST="$GC/MathWord"

titre()  { printf '\n\033[36m%s\033[0m\n' "$1"; }
ok()     { printf '  \033[32m[ok]\033[0m %s\n' "$1"; }
info()   { printf '  %s\n' "$1"; }
alerte() { printf '  \033[33m[!]\033[0m %s\n' "$1"; }
fin()    { echo ""; read -r -p "Appuyez sur Entrée pour fermer cette fenêtre." _; exit "${1:-0}"; }

titre "Désinstallation de MathWord (onglets Macros Maxima et GeoGebra)"

# fichiers des onglets : liste faite à l'installation, sinon les noms habituels
onglets=()
if [ -f "$DEST/onglets.txt" ]; then
  while IFS= read -r n; do n="${n%$'\r'}"; [ -n "$n" ] && onglets+=("$n"); done < "$DEST/onglets.txt"
fi
[ ${#onglets[@]} -eq 0 ] && onglets=("MenuMaxima.dotm" "MenuGeogebra.dotm" "MenuGeoGebra.dotm" "MenuGeoGebra_commandes.csv")

# dossiers de démarrage de Word possibles (noms « .localized » selon les versions d'Office)
dossiers=()
for uc in "$GC/User Content.localized" "$GC/User Content"; do
  for st in "Startup.localized/Word" "Startup/Word"; do
    [ -d "$uc/$st" ] && dossiers+=("$uc/$st")
  done
done

trouve=0
for d in "${dossiers[@]}"; do for n in "${onglets[@]}"; do [ -f "$d/$n" ] && trouve=1; done; done
[ -d "$DEST" ] && trouve=1
if [ $trouve -eq 0 ]; then
  ok "MathWord n'est pas installé sur ce Mac : rien à retirer."
  fin 0
fi

read -r -p "  Retirer MathWord de ce Mac ? (O/N) " r
case "$r" in [oO]*) ;; *) info "Rien n'a été modifié."; fin 0 ;; esac

# Word doit être fermé (il garde les onglets ouverts)
while pgrep -x "Microsoft Word" >/dev/null 2>&1; do
  alerte "Word est ouvert : enregistrez vos documents et quittez Word (Cmd+Q)."
  read -r -p "  Puis appuyez sur Entrée pour continuer " _
done

for d in "${dossiers[@]}"; do
  for n in "${onglets[@]}"; do
    [ -f "$d/$n" ] && rm -f "$d/$n" && ok "onglet retiré : $n"
  done
done
if [ -d "$DEST" ]; then rm -rf "$DEST" && ok "macros, menu et fiches d'aide retirés"; fi

titre "MathWord est désinstallé. Au prochain démarrage de Word, les onglets ont disparu."
info "WordMat reste installé. Si vous le souhaitez, retirez dans ses paramètres la ligne"
info "qui charge les macros MathWord (fichier de code de WordMat)."
fin 0
