@echo off
cd /d "%~dp0"
:menu
cls
echo ORDINIUM - DESENVOLVIMENTO
echo 1 - Publicar Hosting em segundo plano
echo 2 - Publicar Hosting com janela visivel
echo 3 - Publicar regras e Hosting (confirmacao)
echo 4 - Login Firebase
echo 5 - Abrir logs
echo 0 - Sair
choice /c 123450 /n /m "Escolha: "
if errorlevel 6 exit /b
if errorlevel 5 goto logs
if errorlevel 4 goto login
if errorlevel 3 goto regras
if errorlevel 2 goto visivel
if errorlevel 1 goto fundo
goto menu
:fundo
start "" powershell.exe -NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File "%~dp0Publicar-DEV.ps1" -SegundoPlano
exit /b
:visivel
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Publicar-DEV.ps1"
pause
goto menu
:regras
choice /c SN /n /m "Publicar regras do Firestore e Hosting? [S/N] "
if errorlevel 2 goto menu
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Publicar-DEV.ps1" -Regras
pause
goto menu
:login
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Publicar-DEV.ps1" -Login
pause
goto menu
:logs
if not exist "%~dp0.local-runtime\logs" mkdir "%~dp0.local-runtime\logs"
explorer "%~dp0.local-runtime\logs"
goto menu
