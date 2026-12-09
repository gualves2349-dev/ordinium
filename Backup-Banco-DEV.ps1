param([Parameter(Mandatory=$true)][string]$Bucket,[switch]$Executar)
$ErrorActionPreference='Stop'
# Managed export requires billing and permissions; never changes billing or imports.
if($Bucket -notmatch '^gs://[a-z0-9][a-z0-9._-]+$'){throw 'Informe bucket dedicado DEV: gs://nome-do-bucket'}
$dest=$Bucket+'/ordinium-dev/'+(Get-Date -Format 'yyyyMMdd-HHmmss')
Write-Host "Exportacao Firestore DEV para $dest. Requer Blaze e bucket autorizado. Pode gerar cobranca."
if(!$Executar){Write-Host 'Simulacao: nenhuma chamada executada.';exit 0}
if((Read-Host 'Confirme projeto e custos digitando ordinium-7e14f') -ne 'ordinium-7e14f'){throw 'Cancelado'}
& gcloud firestore export $dest --project=ordinium-7e14f --database='(default)'
if($LASTEXITCODE -ne 0){throw 'Exportacao falhou'}
Write-Host 'Confira resultado no console. Este procedimento nao exporta usuarios do Authentication.'
