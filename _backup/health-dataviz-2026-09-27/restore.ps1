# Back to the Health page as it was BEFORE the data-visualisation redesign
# (the 80%-zoom layout pass is kept).
#
# Earlier rollback points, if you want to go further back:
#   _backup\health-layout-2026-09-27\restore.ps1     before the layout pass
#   _backup\health-redesign-2026-09-27\restore.ps1   the original page
#
# Run it from anywhere:
#     & "G:\ASTRA FINAL\_backup\health-dataviz-2026-09-27\restore.ps1"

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
    Remove-Item "layer5_viz\gcs_console\src\pages\detail\HealthFigures.tsx" -ErrorAction SilentlyContinue
    Write-Host ""
    Write-Host "Restored from $here"
    Write-Host "Rebuild the console:  cd layer5_viz\gcs_console; npm run build"
}
finally { Pop-Location }
