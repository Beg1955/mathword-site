@echo off
rem Installe ou met a jour les onglets Word MathWord (macros Maxima pour WordMat).
rem Double-cliquez sur ce fichier. Il telecharge la derniere version de l'installateur sur mathword.fr.
rem Pour desinstaller : Installer-MathWord.cmd -Desinstaller
chcp 65001 >nul
title Installation de MathWord
set "PS1=%TEMP%\MathWord-installer.ps1"
powershell -NoProfile -ExecutionPolicy Bypass -Command "try{[Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12;(New-Object Net.WebClient).DownloadFile('https://mathword.fr/aide/telechargement/installer.ps1?t='+[DateTime]::Now.Ticks,$env:PS1);exit 0}catch{exit 1}"
if not errorlevel 1 (
  powershell -NoProfile -ExecutionPolicy Bypass -File "%PS1%" %*
  exit /b
)
if exist "%~dp0installer.ps1" (
  powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0installer.ps1" %*
  exit /b
)
echo.
echo Impossible de telecharger l'installateur depuis mathword.fr.
echo Verifiez la connexion Internet, puis relancez ce fichier.
echo.
pause
