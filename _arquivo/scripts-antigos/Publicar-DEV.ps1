param([switch]$Regras,[switch]$SegundoPlano,[switch]$Login)
$ErrorActionPreference='Stop'
Set-Location -LiteralPath $PSScriptRoot
$project='ordinium-7e14f'
$logDir=Join-Path $PSScriptRoot '.local-runtime\logs'
New-Item -ItemType Directory -Force $logDir | Out-Null
$log=Join-Path $logDir ('deploy-'+(Get-Date -Format 'yyyyMMdd-HHmmss-fff')+'.log')
$mutex=New-Object System.Threading.Mutex($false,'Local\OrdiniumDeploy')
$owned=$false; $result=1
function Run-Firebase([string[]]$Arguments) {
  & $script:cli @Arguments 2>&1 | ForEach-Object { "$_" | Tee-Object -FilePath $log -Append }
  if ($LASTEXITCODE -ne 0) { throw "Firebase falhou (codigo $LASTEXITCODE)." }
}
try {
  try { $owned=$mutex.WaitOne(0) } catch [System.Threading.AbandonedMutexException] { $owned=$true }
  if (!$owned) { throw 'Ja existe uma publicacao em andamento.' }
  $cfg=Get-Content -Raw -LiteralPath '.firebaserc' | ConvertFrom-Json
  $hosting=Get-Content -Raw -LiteralPath 'firebase.json' | ConvertFrom-Json
  if ($cfg.projects.default -ne $project -or $hosting.hosting.public -ne 'public') { throw 'Projeto ou pasta Hosting incorretos. Publicacao bloqueada.' }
  if (!(Test-Path 'public/index.html') -or !(Test-Path 'public/rapido/quick.js')) { throw 'Arquivos de Hosting ausentes.' }
  if (!$Login -and ((Get-Content -Raw 'public/firebase-config.js') -match 'PREENCHER_' -or (Get-Content -Raw 'public/sw.js') -match 'PREENCHER_')) { throw 'Configure o novo Firebase antes de publicar.' }
  $script:cli=(Get-Command firebase.cmd -ErrorAction Stop).Source
  if ($Login) { Run-Firebase -Arguments @('login'); $result=0 }
  else {
    foreach ($file in @('public/firebase-config.js','public/sw.js')) {
      $content=Get-Content -Raw -LiteralPath $file
      if ($content -notmatch ('"projectId"\s*:\s*"'+[regex]::Escape($project)+'"')) { throw "Projeto DEV divergente em $file" }
    }
    if ($PSScriptRoot -notmatch '^D:\\') { throw 'Publicacao permitida somente a partir de D:.' }
    foreach ($file in Get-ChildItem -File 'Testar-*.mjs') { & node $file.FullName; if ($LASTEXITCODE -ne 0) { throw "Verificador falhou: $file" } }
    & node 'security-tests/preflight.mjs'
    if ($LASTEXITCODE -ne 0) { throw 'Preflight falhou. Publicacao bloqueada.' }
    Push-Location 'security-tests'
    try { & npm.cmd ci --cache (Join-Path $PSScriptRoot '.local-runtime/npm-cache') --no-audit --no-fund; if ($LASTEXITCODE -ne 0) { throw 'npm ci falhou.' } } finally { Pop-Location }
    & npm.cmd audit --prefix security-tests --cache (Join-Path $PSScriptRoot '.local-runtime/npm-cache') --audit-level=high
    if ($LASTEXITCODE -ne 0) { throw 'Auditoria npm nao aprovada. Publicacao bloqueada.' }
    & powershell.exe -NoProfile -ExecutionPolicy Bypass -File (Join-Path $PSScriptRoot 'security-tests/run-local-firebase-tests.ps1') -Suite Legacy
    if ($LASTEXITCODE -ne 0) { throw 'Suite de seguranca falhou. Publicacao bloqueada.' }
    if ($Regras) {
      if (!(Test-Path 'firestore.rules')) { throw 'Arquivo de regras ausente.' }
      Run-Firebase -Arguments @('deploy','--only','firestore:rules,firestore:indexes','--project',$project,'--non-interactive')
    }
    Run-Firebase -Arguments @('deploy','--only','hosting','--project',$project,'--non-interactive')
    $result=0
  }
} catch { $_.Exception.Message | Tee-Object -FilePath $log -Append }
finally {
  if ($owned) { $mutex.ReleaseMutex() }; $mutex.Dispose()
  $status=if ($result -eq 0) {'SUCESSO'} else {'FALHA - consulte o log'}
  "$status`r`n$log" | Set-Content -LiteralPath (Join-Path $logDir 'ultimo-status.txt')
  if ($SegundoPlano) { try { $shell=New-Object -ComObject WScript.Shell; $null=$shell.Popup("$status`n$log",15,'Ordinium',64) } catch {} }
}
exit $result
