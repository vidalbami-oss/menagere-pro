@echo off
chcp 65001 >nul
title Ménagère Pro
cd /d "%~dp0"
where node >nul 2>nul
if %errorlevel%==0 (
  echo Ménagère Pro démarre sur http://localhost:5173
  echo Laissez cette fenêtre ouverte pendant l'utilisation. Fermez-la pour arrêter.
  start "" http://localhost:5173
  node tools\serve.js 5173
) else (
  echo Node.js n'est pas installé : ouverture directe dans le navigateur.
  start "" "%~dp0index.html"
)
