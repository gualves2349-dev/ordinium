$ErrorActionPreference='Stop'
Set-Location -LiteralPath $PSScriptRoot
& node security-tests/preflight.mjs
if($LASTEXITCODE -ne 0){throw 'Preflight falhou'}
& node Testar-Carga-Patch04.mjs
if($LASTEXITCODE -ne 0){throw 'Teste carga falhou'}
& node Testar-SuperAdmin-Patch05.mjs
if($LASTEXITCODE -ne 0){throw 'Teste Super Admin falhou'}
if((Read-Host 'Digite ordinium-7e14f para publicar somente Hosting DEV') -ne 'ordinium-7e14f'){throw 'Cancelado'}
& firebase.cmd deploy --only hosting --project ordinium-7e14f
if($LASTEXITCODE -ne 0){throw 'Deploy falhou'}
