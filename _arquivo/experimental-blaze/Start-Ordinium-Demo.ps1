[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path -Parent $PSCommandPath
Set-Location -LiteralPath $repoRoot
$projectId = 'demo-ordinium'
$runtime = Join-Path $repoRoot '.local-runtime'
$configDir = Join-Path $runtime 'firebase-config'
$cacheDir = Join-Path $runtime 'firebase-cache'
$emulatorDir = Join-Path $runtime 'emulators'
$logsDir = Join-Path $runtime 'logs'
$runtimeFile = Join-Path $runtime 'ordinium-demo-processes.json'
$firebaseConfig = Join-Path $repoRoot 'firebase.local-phase-c.json'
$previewScript = Join-Path $repoRoot 'security-tests/local-browser-preview.mjs'
$seedScript = Join-Path $repoRoot 'security-tests/seed-demo-environment.mjs'
$node = (Get-Command node.exe -ErrorAction Stop).Source
$firebase = (Get-Command firebase.cmd -ErrorAction Stop).Source

if (Test-Path -LiteralPath $runtimeFile) {
  throw 'Há um arquivo de sessão local anterior. Execute Stop-Ordinium-Demo.ps1 ou confira as portas 4173/9099/8080/5001/4400.'
}
$config = Get-Content -Raw -LiteralPath $firebaseConfig | ConvertFrom-Json
if ($config.functions[0].source -ne 'functions-dev' -or $config.firestore.rules -ne 'firestore.hybrid.rules') {
  throw 'Configuração local inesperada: exige functions-dev e firestore.hybrid.rules.'
}
foreach ($name in @('auth', 'firestore', 'functions')) {
  if ($config.emulators.$name.host -ne '127.0.0.1') { throw "O emulador $name precisa usar 127.0.0.1." }
}
$demoPorts = @(4173, 9099, 8080, 5001, 4400)
foreach ($port in $demoPorts) {
  $listener = Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue | Select-Object -First 1
  if ($listener) { throw "A porta local $port já está em uso (PID $($listener.OwningProcess)); nada foi iniciado." }
}

foreach ($dir in @($configDir, $cacheDir, $emulatorDir, $logsDir)) {
  New-Item -ItemType Directory -Force -Path $dir | Out-Null
}
$savedEnv = @{}
function Set-LocalEnv([string]$Name, [string]$Value) {
  if (-not $savedEnv.ContainsKey($Name)) { $savedEnv[$Name] = [Environment]::GetEnvironmentVariable($Name, 'Process') }
  [Environment]::SetEnvironmentVariable($Name, $Value, 'Process')
}
function Restore-LocalEnv {
  foreach ($key in $savedEnv.Keys) { [Environment]::SetEnvironmentVariable($key, $savedEnv[$key], 'Process') }
}
function Test-LocalPort([int]$Port) {
  $client = [System.Net.Sockets.TcpClient]::new()
  try { $task = $client.ConnectAsync('127.0.0.1', $Port); return $task.Wait(250) -and $client.Connected }
  catch { return $false }
  finally { $client.Dispose() }
}
function Wait-LocalPort([int]$Port, [int]$Seconds, [Diagnostics.Process]$Owner) {
  $limit = [DateTime]::UtcNow.AddSeconds($Seconds)
  while ([DateTime]::UtcNow -lt $limit) {
    if ($Owner.HasExited) { throw "O processo do emulador encerrou; consulte $logsDir\demo-firebase-out.log e demo-firebase-err.log." }
    if (Test-LocalPort $Port) { return }
    Start-Sleep -Milliseconds 300
  }
  throw "Tempo esgotado aguardando a porta local $Port. Consulte os logs em $logsDir."
}

$emulatorProcess = $null
$previewProcess = $null
try {
  Set-LocalEnv 'XDG_CONFIG_HOME' $configDir
  Set-LocalEnv 'XDG_CACHE_HOME' $cacheDir
  Set-LocalEnv 'FIREBASE_EMULATORS_PATH' $emulatorDir
  Set-LocalEnv 'GCLOUD_PROJECT' $projectId
  Set-LocalEnv 'GCE_METADATA_IP' '127.0.0.1'
  Set-LocalEnv 'GCE_METADATA_HOST' '127.0.0.1'
  Set-LocalEnv 'CI' 'true'
  $firebaseArgs = @('emulators:start', '--project', $projectId, '--config', $firebaseConfig,
    '--only', 'auth,firestore,functions', '--non-interactive')
  $emulatorProcess = Start-Process -FilePath $firebase -ArgumentList $firebaseArgs -WorkingDirectory $repoRoot `
    -RedirectStandardOutput (Join-Path $logsDir 'demo-firebase-out.log') `
    -RedirectStandardError (Join-Path $logsDir 'demo-firebase-err.log') -PassThru -WindowStyle Hidden
  Wait-LocalPort 9099 120 $emulatorProcess
  Wait-LocalPort 8080 120 $emulatorProcess
  Wait-LocalPort 5001 120 $emulatorProcess

  $startupDeadline = [DateTime]::UtcNow.AddSeconds(90)
  $functionsReady = $false
  while ([DateTime]::UtcNow -lt $startupDeadline) {
    if ($emulatorProcess.HasExited) { throw "Firebase CLI encerrou; consulte $logsDir."
    }
    $log = Get-Content -Raw -LiteralPath (Join-Path $logsDir 'demo-firebase-out.log') -ErrorAction SilentlyContinue
    if ($log -match 'Loaded functions definitions from source:') { $functionsReady = $true; break }
    Start-Sleep -Milliseconds 300
  }
  if (-not $functionsReady) { throw "Functions Emulator não carregou; consulte $logsDir\demo-firebase-out.log." }

  Set-LocalEnv 'ORDINIUM_PREVIEW_HOST' '127.0.0.1'
  Set-LocalEnv 'ORDINIUM_PREVIEW_PORT' '4173'
  $previewProcess = Start-Process -FilePath $node -ArgumentList @($previewScript) -WorkingDirectory $repoRoot `
    -RedirectStandardOutput (Join-Path $logsDir 'demo-preview-out.log') `
    -RedirectStandardError (Join-Path $logsDir 'demo-preview-err.log') -PassThru -WindowStyle Hidden
  Wait-LocalPort 4173 20 $previewProcess

  Set-LocalEnv 'FIREBASE_AUTH_EMULATOR_HOST' '127.0.0.1:9099'
  Set-LocalEnv 'FIRESTORE_EMULATOR_HOST' '127.0.0.1:8080'
  $seedOutput = & $node $seedScript 2>&1
  if ($LASTEXITCODE -ne 0) { throw "Seed local falhou: $($seedOutput -join [Environment]::NewLine)" }
  $seedOutput | ForEach-Object { Write-Output $_ }
  $probe = Invoke-WebRequest -Uri 'http://127.0.0.1:4173/?ordiniumEmulator=demo' -UseBasicParsing
  if ($probe.StatusCode -ne 200) { throw "Preview retornou HTTP $($probe.StatusCode)." }

  [PSCustomObject]@{ firebasePid = $emulatorProcess.Id; previewPid = $previewProcess.Id; project = $projectId; startedAt = (Get-Date).ToString('o') } |
    ConvertTo-Json | Set-Content -LiteralPath $runtimeFile -Encoding UTF8
  Write-Output 'Demonstração local pronta; todos os serviços usam loopback e demo-ordinium.'
  Write-Output 'Gestor:      http://127.0.0.1:4173/?ordiniumEmulator=demo&bookingGateway=callable&acesso=manager'
  Write-Output 'Super Admin: http://127.0.0.1:4173/?ordiniumEmulator=demo&bookingGateway=callable&acesso=superadmin'
  Write-Output 'Funcionário: http://127.0.0.1:4173/?ordiniumEmulator=demo&bookingGateway=callable&acesso=barber'
  Write-Output 'Cliente:     http://127.0.0.1:4173/?ordiniumEmulator=demo&bookingGateway=callable&agenda=ordinium-demo&acesso=customer'
  Write-Output 'Cliente Rápido: http://127.0.0.1:4173/rapido/?ordiniumEmulator=demo&bookingGateway=callable&agenda=ordinium-demo'
  Write-Output 'Para encerrar: .\Stop-Ordinium-Demo.ps1'
} catch {
  if (Test-LocalPort 4400) {
    try { Invoke-RestMethod -Method Post -Uri 'http://127.0.0.1:4400/emulator/v1/projects/demo-ordinium:shutdown' | Out-Null } catch { }
  }
  if ($previewProcess -and -not $previewProcess.HasExited) { Stop-Process -Id $previewProcess.Id -ErrorAction SilentlyContinue }
  throw
} finally {
  Restore-LocalEnv
}
