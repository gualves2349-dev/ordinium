[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path -Parent $PSCommandPath
$runtimeFile = Join-Path $repoRoot '.local-runtime/ordinium-demo-processes.json'
if (-not (Test-Path -LiteralPath $runtimeFile)) {
  Write-Output 'Não há sessão de demonstração registrada.'
  return
}
$session = Get-Content -Raw -LiteralPath $runtimeFile | ConvertFrom-Json
if ($session.project -ne 'demo-ordinium') { throw 'Recusa encerrar uma sessão cujo projeto não seja demo-ordinium.' }

try {
  Invoke-RestMethod -Method Post -Uri 'http://127.0.0.1:4400/emulator/v1/projects/demo-ordinium:shutdown' | Out-Null
} catch {
  throw 'O Hub local não confirmou o encerramento. Mantive o arquivo de sessão para preservar o controle dos processos.'
}

$preview = Get-Process -Id $session.previewPid -ErrorAction SilentlyContinue
if ($preview -and $preview.ProcessName -eq 'node' -and $preview.Path -eq (Get-Command node.exe).Source) {
  Stop-Process -Id $preview.Id -ErrorAction SilentlyContinue
}

$deadline = [DateTime]::UtcNow.AddSeconds(15)
while ([DateTime]::UtcNow -lt $deadline) {
  $listeners = @(4173, 9099, 8080, 5001, 4400 | Where-Object {
    Get-NetTCPConnection -State Listen -LocalPort $_ -ErrorAction SilentlyContinue
  })
  if ($listeners.Count -eq 0) { break }
  Start-Sleep -Milliseconds 300
}
if ($listeners.Count -gt 0) { throw "Ainda há serviços nas portas: $($listeners -join ', '). Mantive o arquivo de sessão." }
Remove-Item -LiteralPath $runtimeFile -Force
Write-Output 'Preview e Firebase Emulators de demonstração encerrados.'
