<#
.SYNOPSIS
  Install this agent kit into another project (Claude Code + Antigravity/Gemini).
.DESCRIPTION
  Copies AGENTS.md, CLAUDE.md, GEMINI.md and .agents/{skills,agents,workflows,scripts,README.md,NOTICE.md}
  into -Target, then mirrors the kit into <Target>/.claude for Claude Code (sync-claude.ps1).
  - Existing AGENTS.md / CLAUDE.md / GEMINI.md are NOT overwritten unless -Force (with -Force the old file is backed up).
  - A target item with the same name as a kit item that the kit did not install earlier is moved to
    <Target>/.agents/.kit-backup/<timestamp>/ before the kit copy is written. Nothing is deleted.
.EXAMPLE
  powershell -ExecutionPolicy Bypass -File .agents/scripts/install.ps1 -Target D:\Code\MyApp
  powershell -ExecutionPolicy Bypass -File .agents/scripts/install.ps1 -Target D:\Code\MyApp -Force
#>
param(
    [Parameter(Mandatory = $true)][string]$Target,
    [switch]$Force
)
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'kit-common.ps1')

$kitRoot = Get-NormalizedPath (Join-Path $PSScriptRoot '..\..')
if (-not (Test-Path -LiteralPath $Target -PathType Container)) { throw "Target folder does not exist: $Target" }
$Target = Get-NormalizedPath (Resolve-Path -LiteralPath $Target).Path

# Refuse the kit itself, a folder inside it, or a folder that contains it (path check) ...
$sep = [IO.Path]::DirectorySeparatorChar
if ($Target -ieq $kitRoot -or $Target.StartsWith($kitRoot + $sep, 'OrdinalIgnoreCase') -or $kitRoot.StartsWith($Target + $sep, 'OrdinalIgnoreCase')) {
    throw "Target overlaps the kit folder ($kitRoot). Choose a separate project folder."
}
# ... and the same folder reached through a junction / subst drive (marker check).
$marker = Join-Path $kitRoot ".agents\.install-probe-$([guid]::NewGuid().ToString('N'))"
[IO.File]::WriteAllText($marker, 'probe')
try {
    if (Test-Path -LiteralPath (Join-Path $Target ".agents\$(Split-Path $marker -Leaf)")) { throw 'Target is the kit folder reached through a link. Aborting.' }
}
finally { Remove-Item -Force -LiteralPath $marker }

$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$dstAgentsDir = Join-Path $Target '.agents'
$backupRoot = Join-Path $dstAgentsDir ".kit-backup\$stamp"
New-Item -ItemType Directory -Force -Path $dstAgentsDir | Out-Null
$manifestPath = Join-Path $dstAgentsDir '.kit-manifest'
$manifest = Read-KitManifest $manifestPath
$backups = @()

# 1. Root instruction files
$skipped = @()
foreach ($file in 'AGENTS.md', 'CLAUDE.md', 'GEMINI.md') {
    $dst = Join-Path $Target $file
    if ((Test-Path -LiteralPath $dst) -and -not $Force) { $skipped += $file; continue }
    $b = Install-KitItem -Source (Join-Path $kitRoot $file) -Destination $dst -RelName "root/$file" -Manifest $manifest -BackupRoot $backupRoot
    if ($b) { $backups += $b }
}

# 2. .agents content
$srcAgentsDir = Join-Path $kitRoot '.agents'
$kitScripts = 'install.ps1', 'sync-claude.ps1', 'check-kit.ps1', 'kit-common.ps1'
$sourceOnlyWorkflows = @('update-kit.md')
foreach ($sub in 'skills', 'agents', 'workflows', 'rules', 'scripts') {
    $src = Join-Path $srcAgentsDir $sub
    if (-not (Test-Path $src)) { continue }
    $dst = Join-Path $dstAgentsDir $sub
    New-Item -ItemType Directory -Force -Path $dst | Out-Null
    $items = Get-ChildItem -LiteralPath $src
    if ($sub -eq 'scripts') { $items = $items | Where-Object { $_.Name -in $kitScripts } }  # workspace-only helpers stay home
    if ($sub -eq 'workflows') { $items = $items | Where-Object { $_.Name -notin $sourceOnlyWorkflows } }  # need Agents/, kit source only
    foreach ($item in $items) {
        $b = Install-KitItem -Source $item.FullName -Destination (Join-Path $dst $item.Name) -RelName "$sub/$($item.Name)" -Manifest $manifest -BackupRoot $backupRoot
        if ($b) { $backups += $b }
    }
}
foreach ($file in 'README.md', 'NOTICE.md') {
    $b = Install-KitItem -Source (Join-Path $srcAgentsDir $file) -Destination (Join-Path $dstAgentsDir $file) -RelName $file -Manifest $manifest -BackupRoot $backupRoot
    if ($b) { $backups += $b }
}
Write-KitManifest $manifestPath $manifest

# 3. Claude Code mirror
& (Join-Path $PSScriptRoot 'sync-claude.ps1') -Root $Target

Write-Host "Kit installed into $Target"
if ($backups.Count -gt 0) { Write-Warning ("Existing items with kit names were moved to backup:`n  " + ($backups -join "`n  ")) }
if ($skipped.Count -gt 0) {
    Write-Warning ("Kept existing (not overwritten): " + ($skipped -join ', ') + ". Merge the kit version by hand or re-run with -Force.")
}
