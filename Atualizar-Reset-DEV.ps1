$ErrorActionPreference='Stop'
Set-Location -LiteralPath $PSScriptRoot
& node security-tests/preflight.mjs
if($LASTEXITCODE -ne 0){throw 'Preflight falhou'}
& node Testar-Carga-Patch04.mjs
if($LASTEXITCODE -ne 0){throw 'Carga falhou'}
& node Testar-SuperAdmin-Patch05.mjs
if($LASTEXITCODE -ne 0){throw 'Super Admin falhou'}
& firebase.cmd emulators:exec --config firebase.reset-spark-dev.json --only firestore --project demo-ordinium-reset 'node --test security-tests/reset-spark-dev.test.mjs'
if($LASTEXITCODE -ne 0){throw 'Teste de regras do reset falhou. Nada publicado.'}
Write-Host 'Publicacao altera Rules DEV e Hosting. Exclusivo para unidades DEV inativas com carga ficticia.'
if((Read-Host 'Digite ordinium-7e14f para publicar Rules e Hosting DEV') -ne 'ordinium-7e14f'){throw 'Cancelado'}
& firebase.cmd deploy --config firebase.reset-spark-dev.json --only firestore:rules,hosting --project ordinium-7e14f
if($LASTEXITCODE -ne 0){throw 'Publicacao falhou; confira o resultado antes de repetir'}
