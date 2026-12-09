$ErrorActionPreference='Stop'
Set-Location -LiteralPath $PSScriptRoot
$root=Join-Path $PSScriptRoot '.local-runtime\backups'
New-Item -ItemType Directory -Force $root | Out-Null
$stage=Join-Path $root ([guid]::NewGuid().ToString())
New-Item -ItemType Directory $stage | Out-Null
try {
  foreach($name in @('public','security-tests','firestore.rules','firestore.indexes.json','firebase.json','.firebaserc','Atualizar-Firebase.bat','Testar-Seguranca-DEV.bat','Backup-Codigo-DEV.ps1','Backup-Codigo-DEV.bat','Verificar-Backup-DEV.ps1','Monitorar-DEV.ps1','Backup-Banco-DEV.ps1','CHANGELOG.md','PROJECT_STATUS.md','docs')) {
    if(!(Test-Path -LiteralPath $name)) { Write-Host "Aviso: $name ausente, ignorado."; continue }
    if($name -eq 'security-tests') { New-Item -ItemType Directory (Join-Path $stage $name) | Out-Null; Get-ChildItem $name -File | Where-Object { $_.Extension -ne '.log' } | Copy-Item -Destination (Join-Path $stage $name) }
    else { Copy-Item -LiteralPath $name -Destination $stage -Recurse -Force }
  }
  $zip=Join-Path $root ('ordinium-dev-'+(Get-Date -Format 'yyyyMMdd-HHmmss-fff')+'.zip')
  Add-Type -AssemblyName System.IO.Compression.FileSystem
  [System.IO.Compression.ZipFile]::CreateFromDirectory($stage,$zip)
  $hash=(Get-FileHash -Algorithm SHA256 -LiteralPath $zip).Hash
  $hash | Set-Content -Encoding ASCII -LiteralPath ($zip+'.sha256')
  Write-Host "SHA256: $hash"
  Write-Host "Backup de CODIGO: $zip. Nao inclui banco de dados."
} finally { Remove-Item -LiteralPath $stage -Recurse -Force }
