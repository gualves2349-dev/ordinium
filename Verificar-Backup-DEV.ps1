param([Parameter(Mandatory=$true)][string]$Zip)
$ErrorActionPreference='Stop'
$expected=(Get-Content -Raw -LiteralPath ($Zip+'.sha256')).Trim()
if($expected -notmatch '^[A-Fa-f0-9]{64}$' -or (Get-FileHash -Algorithm SHA256 -LiteralPath $Zip).Hash -ne $expected){throw 'Hash divergente. Nao restaure.'}
Add-Type -AssemblyName System.IO.Compression.FileSystem
$archive=[IO.Compression.ZipFile]::OpenRead((Resolve-Path -LiteralPath $Zip).Path)
try { foreach($name in @('public/index.html','firestore.rules','firebase.json','.firebaserc')){if(!($archive.Entries | Where-Object {$_.FullName.Replace('\','/') -eq $name})){throw "Arquivo ausente: $name"}} } finally {$archive.Dispose()}
Write-Host 'Integridade e estrutura basica OK. Extraia em pasta separada e execute preflight e testes antes de restaurar.'
