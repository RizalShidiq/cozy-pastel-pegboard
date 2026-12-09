$ErrorActionPreference = "Stop"

$RuntimeRoot = Join-Path $env:USERPROFILE "RetroDesk"
$UndoLogPath = Join-Path $RuntimeRoot "undo-log.json"

Write-Host ""
Write-Host "===============================================" -ForegroundColor Yellow
Write-Host "  COZY PASTEL PEGBOARD - UNDO RAPIKAN DESKTOP" -ForegroundColor Yellow
Write-Host "===============================================" -ForegroundColor Yellow

if (-not (Test-Path $UndoLogPath)) {
    Write-Host "Tidak ditemukan log undo di: $UndoLogPath" -ForegroundColor Red
    exit 0
}

$log = Get-Content -LiteralPath $UndoLogPath -Raw | ConvertFrom-Json

# 1. Remove created Desktop shortcuts
$removedShortcuts = 0
if ($log.CreatedShortcuts) {
    foreach ($lnk in @($log.CreatedShortcuts)) {
        if ($lnk -and (Test-Path -LiteralPath $lnk)) {
            Remove-Item -LiteralPath $lnk -Force
            Write-Host "[-] Shortcut dihapus: $(Split-Path -Leaf $lnk)" -ForegroundColor Cyan
            $removedShortcuts++
        }
    }
}

# 2. Restore moved files (if any)
$restoredCount = 0
if ($log.MovedFiles) {
    $moves = @($log.MovedFiles)
    [Array]::Reverse($moves)
    foreach ($m in $moves) {
        if ($m.To -and (Test-Path -LiteralPath $m.To)) {
            $dest = $m.From
            if (Test-Path -LiteralPath $dest) {
                Write-Host "[!] Dilewati (file tujuan sudah ada): $dest" -ForegroundColor Yellow
                continue
            }
            Move-Item -LiteralPath $m.To -Destination $dest
            Write-Host "[<-] Dikembalikan: $(Split-Path -Leaf $dest)" -ForegroundColor Green
            $restoredCount++
        }
    }
}

# 3. Remove created starter folders ONLY if empty (ignoring desktop.ini)
$removedFolders = 0
if ($log.CreatedFolders) {
    foreach ($folder in @($log.CreatedFolders)) {
        if ($folder -and (Test-Path -LiteralPath $folder)) {
            $realContents = Get-ChildItem -LiteralPath $folder -Force | Where-Object { $_.Name -ne "desktop.ini" }
            if ($realContents.Count -eq 0) {
                $ini = Join-Path $folder "desktop.ini"
                if (Test-Path -LiteralPath $ini) {
                    attrib -h -s $ini | Out-Null
                    Remove-Item -LiteralPath $ini -Force
                }
                attrib -r $folder | Out-Null
                Remove-Item -LiteralPath $folder -Force
                Write-Host "[-] Folder kosong dihapus: $(Split-Path -Leaf $folder)" -ForegroundColor Cyan
                $removedFolders++
            } else {
                Write-Host "[=] Folder dipertahankan (masih berisi file): $(Split-Path -Leaf $folder)" -ForegroundColor Yellow
            }
        }
    }
}

Remove-Item -LiteralPath $UndoLogPath -Force
Write-Host ""
Write-Host "Undo selesai! Shortcut dihapus: $removedShortcuts | File dikembalikan: $restoredCount | Folder kosong dihapus: $removedFolders" -ForegroundColor Green
