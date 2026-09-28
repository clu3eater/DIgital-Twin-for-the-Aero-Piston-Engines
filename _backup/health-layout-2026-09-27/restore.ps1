# Back to the Health page as it was BEFORE the 80%-zoom layout pass.
# The information redesign (instruction fix, band scale, contribution bar,
# "what sets this score") is KEPT -- this undoes only the layout rebuild.
#
# To go all the way back to the original page instead, use the other folder:
#     & "G:\ASTRA FINAL\_backup\health-redesign-2026-09-27\restore.ps1"
#
# Run it from anywhere:
#     & "G:\ASTRA FINAL\_backup\health-layout-2026-09-27\restore.ps1"

$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$root = Resolve-Path (Join-Path $here "..\..")
Push-Location $root
try {
    $files = @(
        "layer5_viz\gcs_console\src\pages\detail\Health.tsx",
        "layer5_viz\gcs_console\src\pages\detail\HealthIndices.tsx"
    )
    foreach ($rel in $files) {
        Copy-Item (Join-Path $here $rel) $rel -Force
        Write-Host "  restored $rel"
    }
    Write-Host ""
    Write-Host "Restored from $here"
    Write-Host "Rebuild the console:  cd layer5_viz\gcs_console; npm run build"
}
finally { Pop-Location }
