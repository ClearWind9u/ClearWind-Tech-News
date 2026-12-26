<#
.SYNOPSIS
  Mirror the kit from .agents/ into .claude/ so Claude Code discovers it.
.DESCRIPTION
  .agents/skills/*       -> .claude/skills/*       (skills, invocable as /name)
  .agents/agents/*.md    -> .claude/agents/*.md    (subagents)
  .agents/workflows/*.md -> .claude/commands/*.md  (workflows as /name)
  .claude/settings.json  -> created with the memory hooks if missing; an existing file is never
                            modified (the snippet to merge is printed instead).
  A same-named item in .claude/ that the kit did not write earlier (not in .claude/.kit-manifest)
  and that differs from the kit version is moved to .claude/.kit-backup/<timestamp>/ first.
.EXAMPLE
  powershell -ExecutionPolicy Bypass -File .agents/scripts/sync-claude.ps1
  powershell -ExecutionPolicy Bypass -File .agents/scripts/sync-claude.ps1 -Root D:\Code\MyApp
#>
param(
    [string]$Root = (Join-Path $PSScriptRoot '..\..')
)
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'kit-common.ps1')

$Root = Get-NormalizedPath (Resolve-Path -LiteralPath $Root).Path
$src = Join-Path $Root '.agents'
if (-not (Test-Path (Join-Path $src 'skills'))) { throw "Kit not found: $src\skills" }
$claude = Join-Path $Root '.claude'
New-Item -ItemType Directory -Force -Path $claude | Out-Null

$manifestPath = Join-Path $claude '.kit-manifest'
$manifest = Read-KitManifest $manifestPath
$backupRoot = Join-Path $claude ".kit-backup\$(Get-Date -Format 'yyyyMMdd-HHmmss')"
$backups = @()
$counts = @{}

$map = @(
    @{ From = 'skills'; To = 'skills'; Dirs = $true },
    @{ From = 'agents'; To = 'agents'; Dirs = $false },
    @{ From = 'workflows'; To = 'commands'; Dirs = $false }
)
foreach ($m in $map) {
    $from = Join-Path $src $m.From
    if (-not (Test-Path $from)) { continue }
    $to = Join-Path $claude $m.To
    New-Item -ItemType Directory -Force -Path $to | Out-Null
    $items = if ($m.Dirs) { Get-ChildItem -Path $from -Directory } else { Get-ChildItem -Path $from -Filter '*.md' -File }
    foreach ($item in $items) {
        $b = Install-KitItem -Source $item.FullName -Destination (Join-Path $to $item.Name) -RelName "$($m.To)/$($item.Name)" -Manifest $manifest -BackupRoot $backupRoot
        if ($b) { $backups += $b }
    }
    $counts[$m.To] = @($items).Count
}
Write-KitManifest $manifestPath $manifest
Write-Host ("Synced {0} skills, {1} agents, {2} workflows (commands) -> {3}" -f $counts['skills'], $counts['agents'], $counts['commands'], $claude)
if ($backups.Count -gt 0) { Write-Warning ("Existing items with kit names were moved to backup:`n  " + ($backups -join "`n  ")) }

# Hooks: SessionStart re-injects docs/ai/STATE.md + recent log + git status (startup, resume, clear, compaction);
# PreCompact marks the compaction in the audit log. Requires `python` on PATH.
$memory = 'python .claude/skills/session/scripts/memory.py'
$settingsPath = Join-Path $claude 'settings.json'
$snippet = @"
{
  "hooks": {
    "SessionStart": [
      {
        "matcher": "startup|resume|clear|compact",
        "hooks": [ { "type": "command", "command": "$memory hook", "timeout": 20 } ]
      }
    ],
    "PreCompact": [
      {
        "matcher": "manual|auto",
        "hooks": [ { "type": "command", "command": "$memory precompact", "timeout": 20 } ]
      }
    ]
  }
}
"@
if (-not (Test-Path $settingsPath)) {
    [IO.File]::WriteAllText($settingsPath, $snippet + "`n", (New-Object Text.UTF8Encoding($false)))
    Write-Host "Created $settingsPath with the memory hooks"
}
elseif (((Get-Content -Raw $settingsPath) -notmatch 'memory\.py hook') -or ((Get-Content -Raw $settingsPath) -notmatch 'memory\.py precompact')) {
    Write-Warning "$settingsPath exists and was not modified. Merge these hooks into it by hand:`n$snippet"
}
else {
    Write-Host 'Memory hooks already present in .claude/settings.json'
}
