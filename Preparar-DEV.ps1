$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
if ($PSScriptRoot -notmatch '^D:\\') { throw 'Extraia o pacote em D:\\ antes de executar.' }
$runtime = Join-Path $PSScriptRoot '.local-runtime'
foreach ($name in @('logs','temp','npm-cache','emulators')) { New-Item -ItemType Directory -Force (Join-Path $runtime $name) | Out-Null }
$env:TEMP = Join-Path $runtime 'temp'; $env:TMP = $env:TEMP
$env:npm_config_cache = Join-Path $runtime 'npm-cache'
Start-Transcript -Path (Join-Path $runtime 'logs/preparacao.txt') -Force
try {
  & node security-tests/preflight.mjs; if ($LASTEXITCODE -ne 0) { throw 'Preflight falhou' }
  foreach ($file in Get-ChildItem -File 'Testar-*.mjs') { & node $file.FullName; if ($LASTEXITCODE -ne 0) { throw "Falha: $file" } }
  & node --test security-tests/check-emulator-log.test.mjs; if ($LASTEXITCODE -ne 0) { throw 'Checker falhou' }
  $securityDir = Join-Path $PSScriptRoot 'security-tests'
  if (!(Test-Path -LiteralPath (Join-Path $securityDir 'package.json') -PathType Leaf)) { throw "package.json ausente em $securityDir" }
  Push-Location -LiteralPath $securityDir
  try {
    & npm.cmd install --package-lock-only --ignore-scripts --no-audit --no-fund
    if ($LASTEXITCODE -ne 0) { throw 'Resolucao das dependencias corrigidas falhou. Envie os logs.' }
    & npm.cmd ci --no-audit --no-fund
    if ($LASTEXITCODE -ne 0) { throw 'Instalacao falhou' }
    & npm.cmd audit --json | Set-Content -Encoding UTF8 (Join-Path $runtime 'logs/npm-audit.json')
    $auditExit = $LASTEXITCODE
  } finally { Pop-Location }
  Write-Host "npm audit exit: $auditExit (consulte npm-audit.json)"
  $jar = 'cloud-firestore-emulator-v1.22.0.jar'
  $target = Join-Path $runtime "emulators/$jar"
  if (!(Test-Path -LiteralPath $target)) {
    $source = Join-Path 'D:\ordinium' ".local-runtime/emulators/$jar"
    if (Test-Path -LiteralPath $source) { Copy-Item -LiteralPath $source -Destination $target }
    else { throw "Emulador ausente em D:. Necessario $target. Nenhum download automatico." }
  }
  & powershell.exe -NoProfile -ExecutionPolicy Bypass -File security-tests/run-local-firebase-tests.ps1 -Suite Legacy
  $suiteExit = $LASTEXITCODE
  $cliLog = Join-Path $runtime 'logs/legacy-cli.log'
  if (Test-Path -LiteralPath $cliLog) {
    & node security-tests/diagnose-cli.mjs $cliLog | Set-Content -Encoding UTF8 (Join-Path $runtime 'logs/diagnostico-cenarios.json')
  }
  Write-Host "Resultado: suite=$suiteExit; npm audit=$auditExit"
  if ($suiteExit -ne 0) { throw 'Seguranca nao aprovada. Consulte diagnostico-cenarios.json e npm-audit.json.' }
  if ($auditExit -ne 0) { throw 'Auditoria npm pendente. Envie os logs.' }
  Write-Host 'Validacoes locais concluidas. Nenhuma publicacao realizada.'
} finally { Stop-Transcript }
