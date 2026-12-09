param([switch]$Continuo,[ValidateRange(60,86400)][int]$Intervalo=300)
$ErrorActionPreference='Stop'
$root=Join-Path $PSScriptRoot '.local-runtime\health'
New-Item -ItemType Directory -Force $root | Out-Null
$log=Join-Path $root ('hosting-'+(Get-Date -Format yyyyMMdd)+'.csv')
do {
 $timer=[Diagnostics.Stopwatch]::StartNew();$ok=$false;$status=0
 try {$r=Invoke-WebRequest -UseBasicParsing -Uri 'https://ordinium-7e14f.web.app/' -TimeoutSec 20;$status=[int]$r.StatusCode;$ok=($status -eq 200 -and $r.Content -match 'Ordinium')} catch {}
 $timer.Stop();[pscustomobject]@{UTC=[DateTime]::UtcNow.ToString('o');HTTP=$status;OK=$ok;Milliseconds=$timer.ElapsedMilliseconds} | Export-Csv -LiteralPath $log -Append -NoTypeInformation
 if(!$ok){Write-Warning 'Hosting DEV nao respondeu conforme esperado.';try{[console]::Beep(880,400)}catch{}}else{Write-Host "Hosting DEV OK: $($timer.ElapsedMilliseconds) ms"}
 if($Continuo){Start-Sleep -Seconds $Intervalo}
}while($Continuo)
