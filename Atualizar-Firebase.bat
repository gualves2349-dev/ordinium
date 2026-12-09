@echo off
setlocal EnableExtensions
chcp 65001 >nul
cd /d "%~dp0"
set "PROJETO=ordinium-7e14f"

for /f "tokens=2 delims='" %%v in ('findstr /c:"ORDINIUM_RELEASE =" public\release.js') do set "VERSAO=%%v"

where firebase >nul 2>nul
if errorlevel 1 (
  echo [ERRO] Firebase CLI nao encontrado. Instale com: npm install -g firebase-tools
  pause
  exit /b 1
)

:menu
cls
echo ==========================================================
echo   ORDINIUM - Atualizacao do Firebase
echo   Pasta:   %CD%
echo   Projeto: %PROJETO% (DEV)
echo   Versao:  %VERSAO% (public\release.js)
echo ==========================================================
echo   1. Publicar TUDO (indices + regras + site)
echo   2. Publicar so o SITE (hosting)
echo   3. Publicar so REGRAS e INDICES do Firestore
echo   4. Rodar testes locais (preflight, verificadores e emulador)
echo   5. Ver projeto ativo e versao (nao publica nada)
echo   0. Sair
echo.
set "OP="
set /p "OP=Escolha uma opcao: "
if "%OP%"=="1" goto tudo
if "%OP%"=="2" goto site
if "%OP%"=="3" goto regras
if "%OP%"=="4" goto testes
if "%OP%"=="5" goto info
if "%OP%"=="0" exit /b 0
goto menu

:confirmar
echo.
echo Vai publicar a versao %VERSAO% no projeto %PROJETO%.
set "OK="
set /p "OK=Digite S para confirmar: "
if /i not "%OK%"=="S" (
  echo Cancelado. Nada foi publicado.
  pause
  goto menu
)
exit /b 0

:tudo
call :confirmar || goto menu
if /i not "%OK%"=="S" goto menu
call firebase deploy --only firestore:indexes --project %PROJETO% || goto falhou
call firebase deploy --only firestore:rules --project %PROJETO% || goto falhou
call firebase deploy --only hosting --project %PROJETO% || goto falhou
goto sucesso

:site
call :confirmar || goto menu
if /i not "%OK%"=="S" goto menu
call firebase deploy --only hosting --project %PROJETO% || goto falhou
goto sucesso

:regras
call :confirmar || goto menu
if /i not "%OK%"=="S" goto menu
call firebase deploy --only firestore:indexes --project %PROJETO% || goto falhou
call firebase deploy --only firestore:rules --project %PROJETO% || goto falhou
goto sucesso

:testes
echo.
call node security-tests\preflight.mjs || goto falhou
for %%f in (Testar-*.mjs) do (
  call node "%%f" || goto falhou
)
if not exist security-tests\node_modules (
  echo Instalando dependencias dos testes...
  call npm ci --prefix security-tests || goto falhou
)
call firebase emulators:exec --only firestore --project demo-ordinium "npm --prefix security-tests test" || goto falhou
echo.
echo Testes concluidos com sucesso.
pause
goto menu

:info
echo.
call firebase use
echo Versao no codigo: %VERSAO%
pause
goto menu

:sucesso
echo.
echo Publicacao concluida: versao %VERSAO% no projeto %PROJETO%.
echo Abra o site, recarregue com Ctrl+Shift+R e confira a faixa do topo: deve mostrar %VERSAO% RC.
pause
goto menu

:falhou
echo.
echo [ERRO] A etapa falhou. Leia a mensagem acima. O que ja foi publicado continua publicado.
pause
goto menu
