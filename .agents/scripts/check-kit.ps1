<#
.SYNOPSIS
  Validate the agent kit: frontmatter, broken relative links, always-loaded token cost, script tests.
.EXAMPLE
  powershell -ExecutionPolicy Bypass -File .agents/scripts/check-kit.ps1
#>
param(
    [string]$Root = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
)
$ErrorActionPreference = 'Stop'
$errors = New-Object System.Collections.Generic.List[string]

function Get-Frontmatter([string]$path) {
    $text = [IO.File]::ReadAllText($path)
    $m = [regex]::Match($text, '(?s)\A---\r?\n(.*?)\r?\n---')
    if (-not $m.Success) { return $null }
    $fields = @{}
    foreach ($line in $m.Groups[1].Value -split '\r?\n') {
        $kv = [regex]::Match($line, '^([A-Za-z_-]+):\s*(.*)$')
        if ($kv.Success) { $fields[$kv.Groups[1].Value] = $kv.Groups[2].Value.Trim() }
    }
    return $fields
}

# 1. Skills
$descChars = 0
$skills = Get-ChildItem -Path (Join-Path $Root '.agents\skills') -Directory
foreach ($s in $skills) {
    $file = Join-Path $s.FullName 'SKILL.md'
    if (-not (Test-Path $file)) { $errors.Add("skill $($s.Name): missing SKILL.md"); continue }
    $fm = Get-Frontmatter $file
    if ($null -eq $fm) { $errors.Add("skill $($s.Name): missing frontmatter"); continue }
    if ($fm['name'] -ne $s.Name) { $errors.Add("skill $($s.Name): name '$($fm['name'])' != folder") }
    if (-not $fm['description']) { $errors.Add("skill $($s.Name): empty description") }
    elseif ($fm['description'].Length -gt 1024) { $errors.Add("skill $($s.Name): description > 1024 chars") }
    $descChars += $fm['description'].Length
    $lines = (Get-Content $file).Count
    if ($lines -gt 500) { $errors.Add("skill $($s.Name): SKILL.md has $lines lines (> 500)") }
}

# 2. Agents
$agents = Get-ChildItem -Path (Join-Path $Root '.agents\agents') -Filter '*.md' -File
foreach ($a in $agents) {
    $fm = Get-Frontmatter $a.FullName
    if ($null -eq $fm -or $fm['name'] -ne $a.BaseName -or -not $fm['description']) {
        $errors.Add("agent $($a.Name): frontmatter needs name (= file name) and description")
    }
    else { $descChars += $fm['description'].Length }
}

# 2b. Workflows (Antigravity /name, Claude Code commands) — names must not shadow skills
$skillNames = $skills | ForEach-Object { $_.Name }
$workflows = @(Get-ChildItem -Path (Join-Path $Root '.agents\workflows') -Filter '*.md' -File -ErrorAction SilentlyContinue)
foreach ($w in $workflows) {
    $fm = Get-Frontmatter $w.FullName
    if ($null -eq $fm -or -not $fm['description']) { $errors.Add("workflow $($w.Name): frontmatter needs description") }
    else { $descChars += $fm['description'].Length }
    if ($skillNames -contains $w.BaseName) { $errors.Add("workflow $($w.Name): same name as a skill") }
}

# 3. Relative markdown links and backticked skill-relative paths
$mdFiles = @(Get-ChildItem -Path (Join-Path $Root '.agents') -Recurse -Filter '*.md' -File |
    Where-Object { $_.FullName -notmatch '\\uiux\\' })
$mdFiles += Get-Item (Join-Path $Root 'AGENTS.md')
foreach ($md in $mdFiles) {
    $text = [IO.File]::ReadAllText($md.FullName)
    foreach ($m in [regex]::Matches($text, '\]\(([^)#\s]+)\)')) {
        $link = $m.Groups[1].Value
        if ($link -match '^(https?|mailto|file):') { continue }
        $resolved = Join-Path $md.DirectoryName $link
        if (-not (Test-Path $resolved)) { $errors.Add("$($md.FullName): broken link $link") }
    }
    foreach ($m in [regex]::Matches($text, '`((?:\.\./)*(?:references|uiux|scripts|review|frontend|implement)/[\w./-]+\.(?:md|py))`')) {
        $rel = $m.Groups[1].Value
        $fromSkill = Join-Path $md.DirectoryName $rel
        $fromSkills = Join-Path (Join-Path $Root '.agents\skills') $rel
        if (-not ((Test-Path $fromSkill) -or (Test-Path $fromSkills))) { $errors.Add("$($md.Name): missing referenced file $rel") }
    }
}

# 4. Always-loaded cost (AGENTS.md + every skill/agent description), ~4 chars per token
$agentsMd = [IO.File]::ReadAllText((Join-Path $Root 'AGENTS.md')).Length
$tokens = [math]::Round(($agentsMd + $descChars) / 4)
Write-Host ("Workflows: $($workflows.Count)  Skills: {0}  Agents: {1}  Always-loaded: ~{2} tokens (AGENTS.md {3} chars + descriptions {4} chars)" -f $skills.Count, $agents.Count, $tokens, $agentsMd, $descChars)

# 5. Script tests
$py = (Get-Command python -ErrorAction SilentlyContinue)
if ($py) {
    # Native tools write progress to stderr; in Windows PowerShell 5.1 that must not be fatal.
    $ErrorActionPreference = 'Continue'
    $suites = @(@('.agents/skills/architecture/scripts', 'deps.py'), @('.agents/skills/session/scripts', 'memory.py'))
    if (Test-Path (Join-Path $Root '.agents/scripts/test_upstream.py')) { $suites += , @('.agents/scripts', 'upstream.py') }  # kit source only
    foreach ($pair in $suites) {
        $testDir = Join-Path $Root $pair[0]
        & python -B -m unittest discover -s $testDir -p 'test_*.py' 2>&1 | Select-Object -Last 1 | ForEach-Object { Write-Host "$($pair[1]) tests: $_" }
        if ($LASTEXITCODE -ne 0) { $errors.Add("$($pair[1]) unit tests failed") }
    }
    $search = Join-Path $Root '.agents\skills\frontend\uiux\scripts\search.py'
    $out = & python -I -B $search 'form validation error' --domain ux --max-results 1 2>&1
    if ($LASTEXITCODE -ne 0 -or -not ($out -match 'Result 1')) { $errors.Add('ui/ux search smoke test failed') }
    else { Write-Host 'ui/ux search: OK' }
}
else { Write-Warning 'python not found: script tests skipped' }

# 6. Claude Code mirror must match the source (a stale copy is silently used by Claude Code)
$claudeDir = Join-Path $Root '.claude'
if (Test-Path (Join-Path $claudeDir 'skills')) {
    . (Join-Path $PSScriptRoot 'kit-common.ps1')
    $pairs = @()
    $pairs += $skills | ForEach-Object { , @($_.FullName, (Join-Path $claudeDir "skills\$($_.Name)")) }
    $pairs += $agents | ForEach-Object { , @($_.FullName, (Join-Path $claudeDir "agents\$($_.Name)")) }
    $pairs += $workflows | ForEach-Object { , @($_.FullName, (Join-Path $claudeDir "commands\$($_.Name)")) }
    $stale = @($pairs | Where-Object { (Get-TreeHash $_[0]) -ne (Get-TreeHash $_[1]) } | ForEach-Object { Split-Path $_[1] -Leaf })
    if ($stale.Count -gt 0) { $errors.Add(".claude copy out of date: $($stale -join ', ') -> run .agents/scripts/sync-claude.ps1") }
    else { Write-Host '.claude mirror: in sync' }
}

if ($errors.Count -gt 0) {
    Write-Host "`nFAILED ($($errors.Count)):" -ForegroundColor Red
    $errors | ForEach-Object { Write-Host "  - $_" -ForegroundColor Red }
    exit 1
}
Write-Host "`nKit OK" -ForegroundColor Green
