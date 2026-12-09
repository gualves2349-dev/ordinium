[CmdletBinding()]
param(
  [ValidateSet('Legacy', 'Hybrid', 'Integration', 'All')]
  [string]$Suite = 'All'
)

$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path -Parent (Split-Path -Parent $PSCommandPath)
Set-Location -LiteralPath $repoRoot

$projectId = 'demo-ordinium'
$runtimeRoot = Join-Path $repoRoot '.local-runtime'
$configRoot = Join-Path $runtimeRoot 'firebase-config'
$cacheRoot = Join-Path $runtimeRoot 'firebase-cache'
$emulatorRoot = Join-Path $runtimeRoot 'emulators'
$logsRoot = Join-Path $runtimeRoot 'logs'
$requiredFirestoreJar = Join-Path $emulatorRoot 'cloud-firestore-emulator-v1.22.0.jar'
$expectedFirestoreSha256 = '9b6498b7f62714d67f48f59b3818883cd682dbcd46b9f59511de81c97bb5166c'

foreach ($directory in @($configRoot, $cacheRoot, $emulatorRoot, $logsRoot)) {
  New-Item -ItemType Directory -Force -Path $directory | Out-Null
}

$firebaseCommand = Get-Command firebase -ErrorAction Stop
if (-not (Test-Path -LiteralPath $requiredFirestoreJar -PathType Leaf)) {
  throw "Firestore Emulator 1.22.0 não está no cache isolado. Recurso necessário: $requiredFirestoreJar. O runner não baixa binários nem habilita rede."
}
$actualHash = (Get-FileHash -Algorithm SHA256 -LiteralPath $requiredFirestoreJar).Hash.ToLowerInvariant()
if ($actualHash -ne $expectedFirestoreSha256) {
  throw "SHA-256 inesperado para Firestore Emulator 1.22.0: $actualHash. Esperado: $expectedFirestoreSha256."
}

# Escopo process-only: não altera variáveis globais, USERPROFILE ou HOME.
$env:XDG_CONFIG_HOME = $configRoot
$env:XDG_CACHE_HOME = $cacheRoot
$env:FIREBASE_EMULATORS_PATH = $emulatorRoot
$env:CI = 'true'
$env:GCLOUD_PROJECT = $projectId
$env:GCE_METADATA_IP = '127.0.0.1'
$env:GCE_METADATA_HOST = '127.0.0.1'
$stressCounts = if ($env:ORDINIUM_STRESS_COUNTS) { $env:ORDINIUM_STRESS_COUNTS } else { '2,8,16' }
if ($stressCounts -notmatch '^(2|8|16|24|32|64|128)(,(2|8|16|24|32|64|128))*$') {
  throw 'ORDINIUM_STRESS_COUNTS aceita somente 2,8,16,24,32,64,128, em ordem explícita.'
}
$stressValues = @($stressCounts -split ',' | ForEach-Object { [int]$_ })
$uniqueStressValues = @($stressValues | Sort-Object -Unique)
$sortedStressValues = @($stressValues | Sort-Object)
if ($uniqueStressValues.Count -ne $stressValues.Count -or ($sortedStressValues -join ',') -ne ($stressValues -join ',')) {
  throw 'ORDINIUM_STRESS_COUNTS deve ser crescente, sem duplicatas.'
}
$env:ORDINIUM_STRESS_COUNTS = $stressCounts
$env:ORDINIUM_ENFORCE_APP_CHECK = 'false'
$env:ORDINIUM_CONSUME_APP_CHECK_TOKEN = 'false'

function Assert-LocalConfig([string]$Path, [string]$ExpectedRules, [bool]$NeedsFunctions) {
  $config = Get-Content -Raw -LiteralPath $Path | ConvertFrom-Json
  if ($config.firestore.rules -ne $ExpectedRules) {
    throw "Configuração inesperada de Rules em $Path."
  }
  foreach ($name in @('auth', 'firestore', 'functions')) {
    if ($NeedsFunctions -or $name -eq 'firestore') {
      $emulator = $config.emulators.$name
      if (-not $emulator -or $emulator.host -ne '127.0.0.1') {
        throw "O emulador $name precisa estar explicitamente preso a 127.0.0.1 em $Path."
      }
    }
  }
  if ($NeedsFunctions -and $config.functions[0].source -ne 'functions-dev') {
    throw "A integração local só pode carregar o entrypoint functions-dev."
  }
}

Assert-LocalConfig (Join-Path $repoRoot 'firebase.local-legacy.json') 'firestore.rules' $false
Assert-LocalConfig (Join-Path $repoRoot 'firebase.local-phase-c.json') 'firestore.hybrid.rules' $true

$results = [System.Collections.Generic.List[object]]::new()
function Invoke-LocalSuite([string]$Name, [string]$ConfigName, [string]$Only, [string]$Command) {
  $configPath = Join-Path $repoRoot $ConfigName
  $cliLog = Join-Path $logsRoot "$($Name.ToLowerInvariant())-cli.log"
  $firestoreLog = Join-Path $repoRoot 'firestore-debug.log'
  $startedAt = Get-Date
  $arguments = @('emulators:exec', '--project', $projectId, '--config', $configPath,
    '--only', $Only, '--non-interactive', $Command)

  Write-Host "=== $Name | project=$projectId | emulators=$Only ==="
  & $firebaseCommand.Source @arguments 2>&1 | Tee-Object -FilePath $cliLog
  $firebaseExit = $LASTEXITCODE

  $checkerExit = 2
  if ((Test-Path -LiteralPath $firestoreLog -PathType Leaf) -and
    ((Get-Item -LiteralPath $firestoreLog).LastWriteTime -ge $startedAt)) {
    $capturedLog = Join-Path $logsRoot "$($Name.ToLowerInvariant())-firestore-debug.log"
    Copy-Item -LiteralPath $firestoreLog -Destination $capturedLog -Force
    $checkerArguments = @((Join-Path $repoRoot 'security-tests/check-emulator-log.mjs'), $capturedLog)
    & node @checkerArguments
    $checkerExit = $LASTEXITCODE
  } else {
    Write-Error "O Firestore Emulator não produziu firestore-debug.log novo para $Name; checker não executado."
  }

  if ($Name -eq 'Integration') {
    & node (Join-Path $repoRoot 'security-tests/analyze-callable-metrics.mjs') $cliLog
    $metricsExit = $LASTEXITCODE
  } else {
    $metricsExit = 0
  }

  $results.Add([PSCustomObject]@{
    Suite = $Name
    EmulatorExit = $firebaseExit
    RulesLogCheckerExit = $checkerExit
    MetricsExit = $metricsExit
    CliLog = $cliLog
  })
}

if ($Suite -in @('Legacy', 'All')) {
  Invoke-LocalSuite 'Legacy' 'firebase.local-legacy.json' 'firestore' 'npm --prefix security-tests test'
}
if ($Suite -in @('Hybrid', 'All')) {
  Invoke-LocalSuite 'Hybrid' 'firebase.local-phase-c.json' 'firestore' 'node --test security-tests/phase-c-rules.test.mjs'
}
if ($Suite -in @('Integration', 'All')) {
  Invoke-LocalSuite 'Integration' 'firebase.local-phase-c.json' 'auth,firestore,functions' 'node --test security-tests/phase-c-integration.test.mjs'
}

$results | Format-Table -AutoSize
if ($results.Where({ $_.EmulatorExit -ne 0 -or $_.RulesLogCheckerExit -ne 0 -or $_.MetricsExit -ne 0 }).Count) {
  exit 1
}
