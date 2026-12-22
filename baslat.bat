@echo off
chcp 65001 >nul
title StellaCode - n8n

rem Uretilen projelerin kaydedilecegi klasor (bu dosyanin yanindaki uretilen-projeler)
if not exist "%~dp0uretilen-projeler" mkdir "%~dp0uretilen-projeler"

rem n8n bu klasore dosya yazabilsin
set "N8N_RESTRICT_FILE_ACCESS_TO=%~dp0uretilen-projeler;%USERPROFILE%\.n8n-files"

echo n8n baslatiliyor... Tarayicida http://localhost:5678 adresini acabilirsiniz.
echo Kapatmak icin bu pencerede Ctrl+C tuslarina basin.
echo.

where n8n >nul 2>nul
if %errorlevel%==0 (
  n8n start
) else (
  npx n8n start
)
pause
