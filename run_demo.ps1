<#
.SYNOPSIS
    Start the demonstration copy of ASTRA on this computer -- the same copy the
    judges get from the hosted link.

.DESCRIPTION
    The four demo accounts are listed on the login screen (password sih2026),
    one aircraft starts signed off with a mission allotted to the operator, and
    account changes are refused. See layer4_core/demo.py.

    It runs on its OWN data folder, made fresh from the models and fleet data
    on every start, so it never touches your own accounts, aircraft or flights
    in data\. Run .\run.ps1 once first: that sets up Python and builds the
    console.

.EXAMPLE
    .\run_demo.ps1
    .\run_demo.ps1 -Port 9000
#>
param([int]$Port = 8011)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Definition
$py = Join-Path $root '.venv\Scripts\python.exe'
if (-not (Test-Path $py) -or -not (Test-Path (Join-Path $root 'layer5_viz\gcs_console\dist\index.html'))) {
    Write-Host 'Run .\run.ps1 once first: it sets up Python and builds the console.' -ForegroundColor Red
    exit 1
}

# A fresh data folder every start: only what the running system reads.
$run = Join-Path $env:TEMP 'astra-demo-run'
if (Test-Path $run) { Remove-Item -Recurse -Force $run }
New-Item -ItemType Directory -Force (Join-Path $run 'data\synthetic') | Out-Null
foreach ($d in 'models', 'physics', 'terrain_tiles') {
    $src = Join-Path $root "data\$d"
    if (Test-Path $src) { Copy-Item -Recurse $src (Join-Path $run "data\$d") }
}
foreach ($f in 'train.parquet', 'val.parquet', 'test.parquet', 'manifest.json') {
    $src = Join-Path $root "data\synthetic\$f"
    if (Test-Path $src) { Copy-Item $src (Join-Path $run 'data\synthetic') }
}

$env:DT_DEMO_MODE = '1'
$env:DT_DEMO_IDLE_RESET_MIN = '0'   # nothing here would restart it, so never exit
$env:DT_DATA_DIR = Join-Path $run 'data'
$env:DT_PORT = "$Port"

$url = "http://127.0.0.1:$Port/"
Write-Host ''
Write-Host "  ASTRA demonstration copy:  $url" -ForegroundColor Green
Write-Host '  Logins are on the screen (password sih2026).  Ctrl+C to stop.'
Write-Host ''
# Open the browser once the server has had a moment to start.
Start-Process powershell -WindowStyle Hidden -ArgumentList "-NoProfile -Command Start-Sleep 6; Start-Process '$url'"

Push-Location $root
try { & $py -m layer4_core.twin_api } finally { Pop-Location }
