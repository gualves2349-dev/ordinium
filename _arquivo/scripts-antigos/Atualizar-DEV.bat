@echo off
setlocal EnableExtensions DisableDelayedExpansion
cd /d "%~dp0" || goto fail
node security-tests/preflight.mjs || goto fail
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0Backup-Codigo-DEV.ps1" || goto fail
for %%F in (Testar-Conta-90.62.mjs Testar-Identidade-90.60.mjs Testar-Interface-90.58.mjs Testar-Jornada-90.61.mjs Testar-Onboarding-90.54.mjs Testar-Onboarding-90.66.mjs) do (
 node "%%F" || goto fail
)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0Publicar-DEV.ps1" -Regras || goto fail
echo Publicacao DEV concluida: https://ordinium-7e14f.web.app
pause
exit /b 0
:fail
echo Processo interrompido. Confira os logs DEV. Nao publique manualmente.
pause
exit /b 1
