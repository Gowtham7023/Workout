# One-time setup for lighting-test-01. Reads V1 (never writes to it). Run from the sandbox folder:
#   cd C:\StoryVerse\_research\experiments\lighting-test-01 ; powershell -ExecutionPolicy Bypass -File scripts\setup.ps1
$ErrorActionPreference = "Stop"
$SB  = Split-Path -Parent $PSScriptRoot
$V1  = "C:\StoryVerse\jensen-short\project"
Set-Location $SB
if (-not (Test-Path "$SB\node_modules")) {
  Write-Host "Copying node_modules from V1 (read-only source, no install) ..."
  robocopy "$V1\node_modules" "$SB\node_modules" /E /NFL /NDL /NJH /NJS /NP | Out-Null
  if ($LASTEXITCODE -ge 8) { throw "robocopy failed ($LASTEXITCODE)" }
}
New-Item -ItemType Directory -Force "$SB\refs","$SB\stills","$SB\measurements","$SB\comparisons" | Out-Null
$frames = Get-Content "$SB\frames.json" -Raw | ConvertFrom-Json
foreach ($f in $frames) {
  $out = "$SB\refs\v1_$($f.id)_f$($f.frame).png"
  # frame-accurate (select by index), scaled to 720x1280 with lanczos. Input is the original V1 MP4, opened read-only.
  ffmpeg -y -v error -i "$V1\out\the-wrong-school.mp4" -vf "select=eq(n\,$($f.frame)),scale=720:1280:flags=lanczos" -vframes 1 $out
  Write-Host "reference frame:" $out
}
Get-FileHash "$V1\out\the-wrong-school.mp4" -Algorithm SHA256 | Format-List
Write-Host "setup done"
