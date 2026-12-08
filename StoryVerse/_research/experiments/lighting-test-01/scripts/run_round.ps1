# usage: powershell -ExecutionPolicy Bypass -File scripts\run_round.ps1 -Round 1 [-Python path\to\python.exe]
param([int]$Round = 1, [string]$Python = "python")
$ErrorActionPreference = "Stop"
$SB = Split-Path -Parent $PSScriptRoot
Set-Location $SB
$env:NODE_OPTIONS = "--use-system-ca"
node scripts\stills.mjs $Round
& $Python -I scripts\measure.py $Round
Write-Host "Round $Round finished. See measurements\round${Round}_summary.md and comparisons\round$Round"
