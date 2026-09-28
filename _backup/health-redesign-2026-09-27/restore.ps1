# Put the Engine > Health page back exactly as it was on 27 Sep 2026,
# before the health redesign.
#
# Run it from anywhere:
#     & "G:\ASTRA FINAL\_backup\health-redesign-2026-09-27\restore.ps1"

$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$root = Resolve-Path (Join-Path $here "..\..")
Push-Location $root
try {
    $pairs = @(
        @("layer5_viz\gcs_console\src\pages\detail\Health.tsx"),
        @("layer5_viz\gcs_console\src\components\Core.tsx"),
        @("layer5_viz\gcs_console\src\pages\Overview.tsx"),
        @("layer4_core\twin_api.py")
    )
    foreach ($p in $pairs) {
        $rel = $p[0]
        Copy-Item (Join-Path $here $rel) $rel -Force
        Write-Host "  restored $rel"
    }
    Remove-Item "layer5_viz\gcs_console\src\pages\detail\HealthIndices.tsx" -ErrorAction SilentlyContinue
    Write-Host ""
    Write-Host "Restored from $here"
    Write-Host "Rebuild the console:  cd layer5_viz\gcs_console; npm run build"
    Write-Host "Restart the API too - it reads twin_api.py at startup."
}
finally { Pop-Location }
