# Copy catalog PNGs into assets/catalog. Place source files in assets/catalog-import
# using the same filenames as assets/catalog (e.g. boho-bob-knotless.png), then run this script.

$root = Split-Path $PSScriptRoot -Parent
$srcDir = Join-Path $root "assets\catalog-import"
$destDir = Join-Path $root "assets\catalog"
New-Item -ItemType Directory -Force -Path $destDir | Out-Null
if (-not (Test-Path $srcDir)) {
  Write-Host "Create folder and add PNGs: $srcDir"
  exit 0
}
Get-ChildItem -Path $srcDir -Filter "*.png" -File | ForEach-Object {
  $to = Join-Path $destDir $_.Name
  Copy-Item -Force $_.FullName $to
  Write-Host "OK $($_.Name)"
}
