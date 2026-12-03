# Run from any directory: powershell -File D:\Doc\hackthon\deploy-bridge.ps1
# SSH keys are optional. Without a key, scp and ssh each prompt for the password.
[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $false
$pi = 'auto_probe@auto-probe.local'
$remoteHome = '/home/auto_probe'
$destination = "$remoteHome/bridge"
$id = [guid]::NewGuid().ToString('N')
$stage = "$remoteHome/.bridge-upload-$id"
$backup = "$remoteHome/.bridge-backup-$id"
$options = @('-o', 'ConnectTimeout=10', '-o', 'StrictHostKeyChecking=yes')

$source = Join-Path $PSScriptRoot 'bridge'
if (-not (Test-Path -LiteralPath $source -PathType Container)) {
    throw "Local folder not found: $source"
}
$entries = @(Get-Item -LiteralPath $source -Force) + @(Get-ChildItem -LiteralPath $source -Force -Recurse)
foreach ($entry in $entries) {
    if ($entry.Attributes -band [IO.FileAttributes]::ReparsePoint) {
        throw "Refusing to upload a link or reparse point: $($entry.FullName)"
    }
}
$scp = (Get-Command scp.exe -CommandType Application -ErrorAction Stop).Source
$ssh = (Get-Command ssh.exe -CommandType Application -ErrorAction Stop).Source

# Upload to a new path first, without touching the live directory.
Write-Host "Uploading $source to $pi ..."
Push-Location -LiteralPath $PSScriptRoot
try {
    & $scp @options -r ./bridge "${pi}:$stage"
    $uploadExit = $LASTEXITCODE
} finally {
    Pop-Location
}
if ($uploadExit -ne 0) {
    throw "SCP failed (exit $uploadExit). The live directory was not touched. A partial upload may remain at $stage."
}

# All remote paths below consist only of fixed, shell-safe characters and a GUID.
# mv -T prevents accidentally moving a directory inside an existing directory.
$activate = @(
    'set -eu'
    "test -d $stage && test ! -L $stage || exit 10"
    "test ! -e $backup && test ! -L $backup || exit 11"
    'saved=0'
    "if test -e $destination || test -L $destination; then mv -T -- $destination $backup; saved=1; fi"
    ('if ! mv -T -- {0} {1}; then if test $saved = 1; then mv -T -- {2} {1} || exit 14; fi; exit 12; fi' -f $stage, $destination, $backup)
    ('if test $saved = 1; then rm -rf -- {0} || exit 13; fi' -f $backup)
) -join '; '

& $ssh @options -T $pi $activate
$activateExit = $LASTEXITCODE
if ($activateExit -ne 0) {
    throw "Remote replacement did not finish cleanly (exit $activateExit). Check $destination, $stage and $backup on $pi before retrying."
}
Write-Host "Done: ${pi}:$destination was replaced."
