@echo off
rem Abre o programa do PC. Deixe esta janela aberta enquanto usa o celular.
title Tapdeck
if not defined TAPDECK_CLOUD_URL set "TAPDECK_CLOUD_URL={{NUVEM}}"
if not exist "%~dp0app\node.exe" (
  echo Falta extrair: clique no arquivo .zip com o botao direito e escolha "Extrair tudo".
  echo Depois, abra o Tapdeck que esta na pasta nova.
  pause
  exit /b 1
)
"%~dp0app\node.exe" "%~dp0app\dist\tapdeck\main.js"
echo.
pause
