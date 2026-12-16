# Install (or remove with -Uninstall) the Localdeck native helper for the current user on Windows.
# Registers it with Chrome, Chromium, Brave, Edge and Firefox. Requires Python 3 on PATH (py or python).
param([switch]$Uninstall, [string]$ExtensionId = "ebkaooaoabmahokcppblingbigfikjbf")

$ErrorActionPreference = "Stop"
$Name = "dev.localdeck.host"
$InstallDir = Join-Path $env:LOCALAPPDATA "Localdeck"
$Keys = @(
  "HKCU:\Software\Google\Chrome\NativeMessagingHosts\$Name",
  "HKCU:\Software\Chromium\NativeMessagingHosts\$Name",
  "HKCU:\Software\BraveSoftware\Brave-Browser\NativeMessagingHosts\$Name",
  "HKCU:\Software\Microsoft\Edge\NativeMessagingHosts\$Name"
)
$FirefoxKey = "HKCU:\Software\Mozilla\NativeMessagingHosts\$Name"

if ($Uninstall) {
  foreach ($key in $Keys + $FirefoxKey) { Remove-Item -Path $key -ErrorAction SilentlyContinue }
  Remove-Item -Recurse -Force $InstallDir -ErrorAction SilentlyContinue
  Write-Host "Localdeck helper removed."
  exit 0
}

$Python = Get-Command py -ErrorAction SilentlyContinue
if (-not $Python) { $Python = Get-Command python -ErrorAction SilentlyContinue }
if (-not $Python) { throw "Python 3 is required." }

New-Item -ItemType Directory -Force -Path $InstallDir | Out-Null
Copy-Item (Join-Path $PSScriptRoot "localdeck_host.py") $InstallDir -Force
$Launcher = Join-Path $InstallDir "localdeck_host.bat"
"@echo off`r`n`"$($Python.Source)`" -u `"%~dp0localdeck_host.py`" %*" | Set-Content -Encoding ASCII $Launcher

$Chromium = @{ name = $Name; description = "Localdeck: list listening TCP ports"; path = $Launcher; type = "stdio";
  allowed_origins = @("chrome-extension://$ExtensionId/") }
$Firefox = @{ name = $Name; description = "Localdeck: list listening TCP ports"; path = $Launcher; type = "stdio";
  allowed_extensions = @("localdeck@manuamest.dev") }
$ChromiumManifest = Join-Path $InstallDir "$Name.chromium.json"
$FirefoxManifest = Join-Path $InstallDir "$Name.firefox.json"
$Chromium | ConvertTo-Json | Set-Content -Encoding UTF8 $ChromiumManifest
$Firefox | ConvertTo-Json | Set-Content -Encoding UTF8 $FirefoxManifest

foreach ($key in $Keys) {
  New-Item -Path $key -Force | Out-Null
  Set-ItemProperty -Path $key -Name "(default)" -Value $ChromiumManifest
}
New-Item -Path $FirefoxKey -Force | Out-Null
Set-ItemProperty -Path $FirefoxKey -Name "(default)" -Value $FirefoxManifest

Write-Host "Localdeck helper installed in $InstallDir. Reopen the Localdeck popup."
