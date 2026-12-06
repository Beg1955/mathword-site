# ============================================================================
#  Installateur des onglets Word « Macros Maxima » (et GeoGebra) pour WordMat
#  mathword.fr — Windows
#  Installe, met à jour (il suffit de le relancer) ou désinstalle :
#    - les onglets Word (.dotm)      -> dossier de démarrage de Word
#    - le menu, les macros Maxima et les fiches d'aide -> %APPDATA%\MathWord
#    - le chargement des macros par WordMat (fichier de code de WordMat)
# ============================================================================
param([switch]$Desinstaller, [switch]$Forcer)

$ErrorActionPreference = 'Stop'
$Adresse  = 'https://mathword.fr/aide/telechargement/'
$Dest     = Join-Path $env:APPDATA 'MathWord'
$Marque   = '/* MathWord */'
try { [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12 } catch {}
try { $Host.UI.RawUI.WindowTitle = 'Installation de MathWord' } catch {}

function Titre($t) { Write-Host ''; Write-Host $t -ForegroundColor Cyan }
function Ok($t)    { Write-Host "  [ok] $t" -ForegroundColor Green }
function Info($t)  { Write-Host "  $t" }
function Alerte($t){ Write-Host "  [!] $t" -ForegroundColor Yellow }
function Arret($t) { Write-Host ''; Write-Host "ERREUR : $t" -ForegroundColor Red; Write-Host ''; Read-Host 'Appuyez sur Entrée pour fermer'; exit 1 }

# ---------------------------------------------------------------- emplacements
function DossierDemarrageWord {
  foreach ($v in '16.0', '15.0') {
    try {
      $p = (Get-ItemProperty "HKCU:\Software\Microsoft\Office\$v\Word\Options" -Name 'STARTUP-PATH' -ErrorAction Stop).'STARTUP-PATH'
      if ($p -and (Test-Path $p)) { return $p }
    } catch {}
  }
  return (Join-Path $env:APPDATA 'Microsoft\Word\STARTUP')
}
$Demarrage  = DossierDemarrageWord
$CodeWordMat = Join-Path $env:APPDATA 'WordMat\WordMatCodeFile.mac'
$Latin1 = [Text.Encoding]::GetEncoding('iso-8859-1')   # encodage du fichier de code de WordMat

function VersionInstallee {
  $f = Join-Path $Dest 'version.txt'
  if (Test-Path $f) { return (Get-Content $f -Raw).Trim() } else { return '' }
}
function EnVersion($v) {          # '1.2' -> [version] 1.2.0.0
  $p = @(($v.Trim() + '.0.0.0').Split('.')[0..3] | ForEach-Object { [int]$_ })
  return New-Object Version($p[0], $p[1], $p[2], $p[3])
}
function PlusRecente($a, $b) {   # vrai si la version a est plus récente que b
  if (-not $b) { return $true }
  try { return (EnVersion $a) -gt (EnVersion $b) } catch { return $a -ne $b }
}

# ---------------------------------------------------------------- Word doit être fermé
function AttendreFermetureWord {
  while (Get-Process WINWORD -ErrorAction SilentlyContinue) {
    Alerte 'Word est ouvert : enregistrez vos documents et fermez Word.'
    Read-Host '  Puis appuyez sur Entrée pour continuer' | Out-Null
  }
}

# ---------------------------------------------------------------- chargement des macros par WordMat
function ConfigurerWordMat($toutMac) {
  $ligne = 'load("' + ($toutMac -replace '\\', '/') + '")$ ' + $Marque
  New-Item -ItemType Directory -Force -Path (Split-Path $CodeWordMat) | Out-Null
  $lignes = @()
  if (Test-Path $CodeWordMat) { $lignes = @([IO.File]::ReadAllLines($CodeWordMat, $Latin1) | Where-Object { $_ -notlike "*$Marque*" }) }
  $lignes += $ligne
  [IO.File]::WriteAllLines($CodeWordMat, [string[]]$lignes, $Latin1)
  # option de WordMat « utiliser le fichier de code » (même réglage que dans les paramètres de WordMat)
  # (New-Item -Force recréerait une clé existante vide : on ne la crée que si elle manque)
  if (-not (Test-Path 'HKCU:\SOFTWARE\WORDMAT\Settings')) { New-Item -Path 'HKCU:\SOFTWARE\WORDMAT\Settings' -Force | Out-Null }
  Set-ItemProperty -Path 'HKCU:\SOFTWARE\WORDMAT\Settings' -Name 'UseCodeFile' -Value '1' -Type String
}
function DeconfigurerWordMat {
  if (Test-Path $CodeWordMat) {
    $lignes = @([IO.File]::ReadAllLines($CodeWordMat, $Latin1) | Where-Object { $_ -notlike "*$Marque*" })
    [IO.File]::WriteAllLines($CodeWordMat, [string[]]$lignes, $Latin1)
  }
}

# ---------------------------------------------------------------- désinstallation
function Desinstaller {
  Titre 'Désinstallation de MathWord'
  AttendreFermetureWord
  $f = Join-Path $Dest 'onglets.txt'
  if (Test-Path $f) {
    foreach ($n in Get-Content $f) { $p = Join-Path $Demarrage $n; if ($n -and (Test-Path $p)) { Remove-Item $p -Force; Ok "onglet retiré : $n" } }
  }
  DeconfigurerWordMat; Ok 'WordMat ne charge plus les macros MathWord'
  if (Test-Path $Dest) { Remove-Item $Dest -Recurse -Force; Ok "dossier supprimé : $Dest" }
  Titre 'MathWord est désinstallé.'
}

# ---------------------------------------------------------------- installation / mise à jour
function Installer {
  Titre 'Installation des onglets Word MathWord (macros Maxima pour WordMat)'

  # poste de développement : ne pas écraser le travail en cours de l'auteur
  $dev = @(@("$env:USERPROFILE\Documents\MenuMaxima\macros.xlsx", "$env:USERPROFILE\OneDrive\Documents\MenuMaxima\macros.xlsx",
             $(if ($env:OneDrive) { "$env:OneDrive\Documents\MenuMaxima\macros.xlsx" })) | Where-Object { $_ -and (Test-Path $_) })
  if ($dev.Count -gt 0 -and -not $Forcer) {
    Arret "ce PC contient les fichiers de travail de MathWord ($($dev[0])).`n  L'installateur est destiné aux utilisateurs ; relancez-le avec -Forcer pour l'utiliser quand même."
  }

  # WordMat
  if (-not (Test-Path 'HKCU:\SOFTWARE\WORDMAT') -and -not (Test-Path (Join-Path $Demarrage 'WordMat.dotm')) -and -not (Test-Path "${env:ProgramFiles(x86)}\WordMat") -and -not (Test-Path "$env:ProgramFiles\WordMat")) {
    Alerte "WordMat ne semble pas installé. Les onglets MathWord s'en servent pour les calculs :"
    Alerte 'installez-le depuis https://www.eduap.com (gratuit), puis relancez cet installateur.'
    $r = Read-Host '  Continuer quand même ? (O/N)'
    if ($r -notmatch '^[oO]') { exit 0 }
  }

  # version en ligne
  $tmp = Join-Path $env:TEMP ('MathWord-' + [guid]::NewGuid().ToString('N').Substring(0, 8))
  New-Item -ItemType Directory -Force -Path $tmp | Out-Null
  $zip = Join-Path $tmp 'MathWord.zip'
  $local = if ($PSScriptRoot) { Join-Path $PSScriptRoot 'MathWord.zip' } else { '' }
  $client = New-Object Net.WebClient
  $client.Encoding = [Text.Encoding]::UTF8
  $enLigne = ''
  try { $enLigne = $client.DownloadString($Adresse + 'version.txt?t=' + [DateTime]::Now.Ticks).Trim() } catch {}
  $installee = VersionInstallee

  if ($enLigne) {
    Info "Version disponible : $enLigne"
    if ($installee) { Info "Version installée  : $installee" }
    if ($installee -and -not (PlusRecente $enLigne $installee)) {
      $r = Read-Host '  MathWord est déjà à jour. Réinstaller quand même ? (O/N)'
      if ($r -notmatch '^[oO]') { exit 0 }
    }
    Info 'Téléchargement (quelques Mo)...'
    try { $client.DownloadFile($Adresse + 'MathWord.zip?t=' + [DateTime]::Now.Ticks, $zip) }
    catch { Arret "téléchargement impossible : $($_.Exception.Message)" }
  } elseif ($local -and (Test-Path $local)) {
    Alerte "pas d'accès à mathword.fr : installation du fichier MathWord.zip placé à côté de l'installateur."
    Copy-Item $local $zip
  } else {
    Arret "impossible de joindre $Adresse (connexion Internet ?)."
  }

  # Word fermé, puis copie des fichiers
  AttendreFermetureWord
  Info 'Décompression...'
  Expand-Archive -Path $zip -DestinationPath $tmp -Force
  $src = Join-Path $tmp 'MathWord'
  if (-not (Test-Path (Join-Path $src 'version.txt'))) { Arret 'le fichier téléchargé est incomplet.' }

  New-Item -ItemType Directory -Force -Path $Dest | Out-Null
  foreach ($d in 'macros', 'aide', 'menu') {
    $cible = Join-Path $Dest $d
    if (Test-Path $cible) { Remove-Item $cible -Recurse -Force }
    if (Test-Path (Join-Path $src $d)) { Copy-Item (Join-Path $src $d) $cible -Recurse -Force }
  }
  Copy-Item (Join-Path $src 'version.txt') $Dest -Force
  Get-ChildItem $Dest -Recurse -File | Unblock-File
  Ok "macros Maxima, menu et fiches d'aide : $Dest"

  # onglets Word (fichiers .dotm du dossier de démarrage de Word)
  New-Item -ItemType Directory -Force -Path $Demarrage | Out-Null
  $onglets = @()
  foreach ($f in Get-ChildItem (Join-Path $src 'word') -File) {
    Copy-Item $f.FullName (Join-Path $Demarrage $f.Name) -Force
    Unblock-File (Join-Path $Demarrage $f.Name)   # sinon Word bloque les macros d'un fichier venu d'Internet
    $onglets += $f.Name
    if ($f.Extension -eq '.dotm') { Ok "onglet Word : $($f.BaseName)" }
  }
  Set-Content -Path (Join-Path $Dest 'onglets.txt') -Value $onglets -Encoding UTF8

  # fiches d'aide : emplacement lu par le bouton « Aide sur la fonction »
  $ini = "; Fichier fabriqué par l'installateur MathWord`r`nDossierAide=" + (Join-Path $Dest 'aide') + "`r`n"
  [IO.File]::WriteAllText((Join-Path $Dest 'aide.ini'), $ini, (New-Object Text.UTF8Encoding($false)))

  # copie de l'installateur, pour le bouton « Mise à jour » du ruban
  if ($PSCommandPath -and (Test-Path $PSCommandPath)) { Copy-Item $PSCommandPath (Join-Path $Dest 'installer.ps1') -Force }
  else { try { $client.DownloadFile($Adresse + 'installer.ps1', (Join-Path $Dest 'installer.ps1')) } catch {} }

  ConfigurerWordMat (Join-Path $Dest 'macros\tout.mac')
  Ok 'WordMat chargera les macros à chaque calcul'

  Remove-Item $tmp -Recurse -Force -ErrorAction SilentlyContinue
  Titre ("MathWord " + (VersionInstallee) + " est installé. Ouvrez Word : l'onglet « Macros Maxima » est dans le ruban.")
  Info 'Pour une mise à jour : bouton « Mise à jour » du ruban, ou relancez cet installateur.'
}

# ---------------------------------------------------------------- menu
try {
  if ($Desinstaller) { Desinstaller }
  elseif ((VersionInstallee) -and -not $Forcer) {
    Titre ("MathWord " + (VersionInstallee) + ' est déjà installé sur ce PC.')
    Info '1. Mettre à jour (ou réinstaller)'
    Info '2. Désinstaller'
    Info '3. Quitter'
    switch (Read-Host '  Votre choix') { '1' { Installer } '2' { Desinstaller } default { exit 0 } }
  }
  else { Installer }
} catch {
  Arret $_.Exception.Message
}
Write-Host ''
Read-Host 'Appuyez sur Entrée pour fermer' | Out-Null
