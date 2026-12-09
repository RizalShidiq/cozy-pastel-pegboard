$ErrorActionPreference = "Stop"

$ProjectRoot = Split-Path -Parent $PSScriptRoot
$SourceWallpaper = Join-Path $ProjectRoot "wallpaper"
$SourceStorageServer = Join-Path $ProjectRoot "scripts\storage-server.pyw"

$RuntimeRoot = Join-Path $env:USERPROFILE "RetroDesk"
$TargetWallpaper = Join-Path $RuntimeRoot "wallpaper"
$TargetStorageServer = Join-Path $RuntimeRoot "storage-server.pyw"
$StartupDir = [Environment]::GetFolderPath("Startup")
$StartupShortcut = Join-Path $StartupDir "CozyDeskStorage.lnk"

Write-Host ""
Write-Host "===============================================" -ForegroundColor Yellow
Write-Host "  COZY PASTEL PEGBOARD - PASANG WALLPAPER" -ForegroundColor Yellow
Write-Host "===============================================" -ForegroundColor Yellow

# 1. Copy wallpaper files
New-Item -ItemType Directory -Path $TargetWallpaper -Force | Out-Null
Copy-Item -Path (Join-Path $SourceWallpaper "*") -Destination $TargetWallpaper -Recurse -Force

# Remove stray LivelyInfo.json if present so Lively Enter URL works cleanly
$livelyInfo = Join-Path $TargetWallpaper "LivelyInfo.json"
if (Test-Path -LiteralPath $livelyInfo) {
    Remove-Item -LiteralPath $livelyInfo -Force
}

# 2. Install & start silent local JSON storage service (persists To-Do & Sticky Notes across reboots)
$pythonw = (Get-Command pythonw -ErrorAction SilentlyContinue).Source
if (-not $pythonw) {
    $pythonExe = (Get-Command python -ErrorAction SilentlyContinue).Source
    if ($pythonExe) {
        $candidate = Join-Path (Split-Path -Parent $pythonExe) "pythonw.exe"
        if (Test-Path -LiteralPath $candidate) { $pythonw = $candidate }
    }
}

if ((Test-Path -LiteralPath $SourceStorageServer) -and $pythonw) {
    Copy-Item -LiteralPath $SourceStorageServer -Destination $TargetStorageServer -Force

    # Stop any previous instance running from RetroDesk\storage-server.pyw so updated script loads cleanly
    Get-CimInstance Win32_Process -Filter "Name = 'pythonw.exe' OR Name = 'python.exe'" -ErrorAction SilentlyContinue |
        Where-Object { $_.CommandLine -like "*storage-server.pyw*" } |
        ForEach-Object {
            Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue
        }

    # Register Windows Scheduled Task (AtLogOn, battery-friendly, no timeout) + Startup shortcut fallback
    try {
        $taskName = "CozyDeskStorage"
        $action = New-ScheduledTaskAction -Execute $pythonw -Argument "`"$TargetStorageServer`"" -WorkingDirectory $RuntimeRoot
        $trigger = New-ScheduledTaskTrigger -AtLogOn -User $env:USERNAME
        $settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit (New-TimeSpan -Seconds 0) -MultipleInstances IgnoreNew
        Register-ScheduledTask -TaskName $taskName -Action $action -Trigger $trigger -Settings $settings -Force | Out-Null
        Start-ScheduledTask -TaskName $taskName
    } catch {
        # Fallback to Startup shortcut if ScheduledTask is restricted
        $wsh = New-Object -ComObject WScript.Shell
        $sc = $wsh.CreateShortcut($StartupShortcut)
        $sc.TargetPath = $pythonw
        $sc.Arguments = "`"$TargetStorageServer`""
        $sc.WorkingDirectory = $RuntimeRoot
        $sc.WindowStyle = 7
        $sc.Description = "Cozy Pastel Pegboard Local Storage Service (127.0.0.1:47821)"
        $sc.Save()
        Start-Process -FilePath $pythonw -ArgumentList "`"$TargetStorageServer`"" -WorkingDirectory $RuntimeRoot -WindowStyle Hidden
    }

    # Verify health endpoint
    $healthy = $false
    for ($i = 0; $i -lt 10; $i++) {
        Start-Sleep -Milliseconds 250
        try {
            $resp = Invoke-RestMethod -Uri "http://127.0.0.1:47821/api/health" -TimeoutSec 2
            if ($resp.ok) { $healthy = $true; break }
        } catch {
            # Wait for server startup
        }
    }

    if ($healthy) {
        Write-Host "[OK] Layanan penyimpanan lokal aktif (127.0.0.1:47821)" -ForegroundColor Green
        Write-Host "     Data tersimpan di : $RuntimeRoot\data.json" -ForegroundColor Gray
        Write-Host "     Auto-start boot   : $StartupShortcut" -ForegroundColor Gray
    } else {
        Write-Host "[!] Layanan penyimpanan belum merespons di port 47821." -ForegroundColor Yellow
    }
} else {
    Write-Host "[!] pythonw.exe tidak ditemukan; layanan penyimpanan disk dilewati." -ForegroundColor Yellow
}

$indexPath = Join-Path $TargetWallpaper "index.html"
$fileUrl = "file:///" + ($indexPath -replace "\\", "/")

try {
    Set-Clipboard -Value $fileUrl
    $clipMsg = "(URL sudah otomatis disalin ke Clipboard - tinggal Ctrl+V di Lively!)"
} catch {
    $clipMsg = ""
}

Write-Host ""
Write-Host "Wallpaper berhasil disalin ke:" -ForegroundColor Green
Write-Host "  $TargetWallpaper"
Write-Host ""
Write-Host "URL untuk Lively Wallpaper (Enter URL):" -ForegroundColor Cyan
Write-Host "  $fileUrl" -ForegroundColor White
if ($clipMsg) {
    Write-Host "  $clipMsg" -ForegroundColor Green
}
Write-Host ""
Write-Host "Langkah singkat di Lively Wallpaper:" -ForegroundColor Yellow
Write-Host "  1. Buka Lively Wallpaper -> klik tombol '+' -> pilih 'Enter URL'"
Write-Host "  2. Paste URL di atas (Ctrl+V) -> klik panah -> beri nama -> OK"
Write-Host "  3. Settings -> Wallpaper -> Input -> pilih 'Keyboard'"
Write-Host "  4. Klik kanan Desktop -> View -> centang 'Auto arrange icons' & 'Align icons to grid'"
Write-Host ""
