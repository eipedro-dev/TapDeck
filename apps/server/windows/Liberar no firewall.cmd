@echo off
rem Deixa o celular chegar a este PC, so pela rede local. O Windows pede a sua permissao.
set "TAPDECK_SCRIPT=%~dp0app\firewall.ps1"
powershell -NoProfile -Command "Start-Process powershell -Verb RunAs -ArgumentList ('-NoProfile -NoExit -ExecutionPolicy Bypass -File \"{0}\"' -f $env:TAPDECK_SCRIPT)"
