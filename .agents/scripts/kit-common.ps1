# Shared helpers for install.ps1 and sync-claude.ps1 (dot-source this file).

function Get-NormalizedPath([string]$path) {
    return [IO.Path]::GetFullPath($path).TrimEnd('\', '/')
}

function Get-TreeHash([string]$path) {
    # Content fingerprint of a file or folder (relative path + SHA256 of every file), ignoring __pycache__.
    if (-not (Test-Path -LiteralPath $path)) { return '' }
    $root = Get-NormalizedPath $path
    $files = if ((Get-Item -LiteralPath $path).PSIsContainer) {
        Get-ChildItem -LiteralPath $path -Recurse -File | Where-Object { $_.FullName -notmatch '\\__pycache__\\' } | Sort-Object FullName
    } else { @(Get-Item -LiteralPath $path) }
    $sb = New-Object Text.StringBuilder
    foreach ($f in $files) {
        $rel = $f.FullName.Substring([Math]::Min($root.Length, $f.FullName.Length))
        [void]$sb.Append($rel).Append('|').Append((Get-FileHash -LiteralPath $f.FullName -Algorithm SHA256).Hash).Append(';')
    }
    return $sb.ToString()
}

function Get-Digest([string]$text) {
    $sha = [Security.Cryptography.SHA256]::Create()
    return ([BitConverter]::ToString($sha.ComputeHash([Text.Encoding]::UTF8.GetBytes($text)))).Replace('-', '')
}

function Install-KitItem {
    <#
      Copy $Source to $Destination without ever losing user content. An existing $Destination is
      removed silently only if it is identical to $Source, or identical to what the kit wrote last time
      (digest recorded in $Manifest). Anything else (user-made, or a kit copy the user edited) is moved
      to $BackupRoot first. Returns the backup path or $null. Records the new digest in $Manifest.
    #>
    param([string]$Source, [string]$Destination, [string]$RelName, [hashtable]$Manifest, [string]$BackupRoot)
    $backup = $null
    $srcHash = Get-TreeHash $Source
    if (Test-Path -LiteralPath $Destination) {
        if ((Get-NormalizedPath $Source) -ieq (Get-NormalizedPath $Destination)) { throw "Refusing to overwrite the source itself: $Source" }
        $dstHash = Get-TreeHash $Destination
        $unchangedKitCopy = $Manifest.ContainsKey($RelName) -and $Manifest[$RelName] -eq (Get-Digest $dstHash)
        if ($dstHash -ne $srcHash -and -not $unchangedKitCopy) {
            $backup = Join-Path $BackupRoot $RelName
            New-Item -ItemType Directory -Force -Path (Split-Path $backup -Parent) | Out-Null
            Move-Item -LiteralPath $Destination -Destination $backup
        }
        else { Remove-Item -Recurse -Force -LiteralPath $Destination }
    }
    Copy-Item -Recurse -Force -LiteralPath $Source -Destination $Destination
    # Only for folders: on Windows PowerShell 5.1, Get-ChildItem -LiteralPath <file> -Recurse -Directory
    # returns the file itself, and piping that to Remove-Item deletes the fresh copy.
    if ((Get-Item -LiteralPath $Destination).PSIsContainer) {
        Get-ChildItem -LiteralPath $Destination -Recurse -Directory -Filter '__pycache__' | Remove-Item -Recurse -Force
    }
    $Manifest[$RelName] = Get-Digest (Get-TreeHash $Destination)
    return $backup
}

function Read-KitManifest([string]$path) {
    # Lines: <relative name><TAB><digest of what the kit wrote>. Old lines without a digest never match (safe: backup).
    $m = @{}
    if (Test-Path -LiteralPath $path) {
        foreach ($line in Get-Content -LiteralPath $path) {
            if (-not $line) { continue }
            $parts = $line -split "`t", 2
            $m[$parts[0]] = if ($parts.Count -gt 1) { $parts[1] } else { '' }
        }
    }
    return $m
}

function Write-KitManifest([string]$path, [hashtable]$manifest) {
    $lines = ($manifest.Keys | Sort-Object | ForEach-Object { "$_`t$($manifest[$_])" }) -join "`n"
    [IO.File]::WriteAllText($path, $lines + "`n", (New-Object Text.UTF8Encoding($false)))
}
