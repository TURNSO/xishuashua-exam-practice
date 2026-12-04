$ErrorActionPreference = 'Stop'
$androidRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$projectRoot = Split-Path -Parent $androidRoot
$assets = Join-Path $androidRoot 'app/src/main/assets'
New-Item -ItemType Directory -Force -Path $assets | Out-Null
Get-ChildItem -LiteralPath (Join-Path $projectRoot 'public') -File | Copy-Item -Destination $assets -Force
Copy-Item -LiteralPath (Join-Path $projectRoot 'parser.mjs') -Destination $assets -Force
Write-Host "已同步 Android WebView 资源到 $assets"
