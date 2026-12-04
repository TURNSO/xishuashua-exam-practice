$ErrorActionPreference = 'Stop'
$androidRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
& (Join-Path $androidRoot 'sync-assets.ps1')
$gradle = Get-Command gradle -ErrorAction SilentlyContinue
$gradlew = Join-Path $androidRoot 'gradlew.bat'
Push-Location $androidRoot
try {
    if (Test-Path -LiteralPath $gradlew) { & $gradlew assembleDebug }
    elseif ($gradle) { & $gradle.Source assembleDebug }
    else { throw '找不到 Gradle。请先安装 Android Studio，或在 Android Studio 中打开 android 文件夹后执行 Build > Build APK(s)。' }
    if ($LASTEXITCODE -ne 0) { throw 'APK 构建失败，请检查上面的 Gradle 错误信息。' }
} finally { Pop-Location }
Write-Host "APK 输出目录：$(Join-Path $androidRoot 'app/build/outputs/apk/debug')"
