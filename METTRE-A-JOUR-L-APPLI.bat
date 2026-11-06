@echo off
chcp 65001 >nul
title Mise a jour de l'appli Quiz LLCER
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0outils\mise-a-jour.ps1"
