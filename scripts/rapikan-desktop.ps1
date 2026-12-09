param(
    [switch]$DryRun
)

$ErrorActionPreference = "Stop"

# Win32 shell refresh helper so Windows Explorer shows custom icons immediately
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class ShellNotify {
    [DllImport("shell32.dll", CharSet = CharSet.Auto, SetLastError = true)]
    public static extern void SHChangeNotify(uint wEventId, uint uFlags, IntPtr dwItem1, IntPtr dwItem2);
}
"@

$ProjectRoot = Split-Path -Parent $PSScriptRoot
$SourceIconsDir = Join-Path $ProjectRoot "assets\icons"
$CustomShortcutsConfig = Join-Path $ProjectRoot "shortcuts.local.json"
$RuntimeRoot = Join-Path $env:USERPROFILE "RetroDesk"
$TargetIconsDir = Join-Path $RuntimeRoot "icons"
$UndoLogPath = Join-Path $RuntimeRoot "undo-log.json"
$DesktopPath = [Environment]::GetFolderPath("Desktop")

Write-Host ""
Write-Host "===============================================" -ForegroundColor Yellow
Write-Host "  COZY PASTEL PEGBOARD - RAPIKAN DESKTOP" -ForegroundColor Yellow
Write-Host "===============================================" -ForegroundColor Yellow
Write-Host "Lokasi Desktop : $DesktopPath"
Write-Host "Folder Runtime : $RuntimeRoot"
Write-Host ""

if (-not (Test-Path $DesktopPath)) {
    throw "Folder Desktop tidak ditemukan di: $DesktopPath"
}

if (-not $DryRun) {
    New-Item -ItemType Directory -Path $TargetIconsDir -Force | Out-Null
    Copy-Item -Path (Join-Path $SourceIconsDir "*.ico") -Destination $TargetIconsDir -Force
}

$CreatedShortcuts = @()
$CreatedFolders = @()
$MovedFiles = @()

# Optional mode: if user creates a personal shortcuts.local.json (ignored by Git), create those folder shortcuts
if (Test-Path -LiteralPath $CustomShortcutsConfig) {
    Write-Host "[i] Menggunakan konfigurasi shortcut pribadi: shortcuts.local.json" -ForegroundColor Cyan
    $customList = Get-Content -LiteralPath $CustomShortcutsConfig -Raw | ConvertFrom-Json
    $wsh = New-Object -ComObject WScript.Shell

    foreach ($s in @($customList)) {
        $lnkPath = Join-Path $DesktopPath ("{0}.lnk" -f $s.Name)
        $iconPath = Join-Path $TargetIconsDir $s.Icon

        if (-not (Test-Path -LiteralPath $s.Target)) {
            Write-Host "[!] Peringatan: folder tujuan belum ada -> $($s.Target)" -ForegroundColor Yellow
        }
        Write-Host "[+] Shortcut: $($s.Name) -> $($s.Target)" -ForegroundColor Green

        if (-not $DryRun) {
            $shortcut = $wsh.CreateShortcut($lnkPath)
            $shortcut.TargetPath = $s.Target
            $shortcut.WorkingDirectory = $s.Target
            if (Test-Path -LiteralPath $iconPath) {
                $shortcut.IconLocation = "$iconPath,0"
            }
            $shortcut.Description = if ($s.Desc) { $s.Desc } else { $s.Name }
            $shortcut.Save()
        }
        $CreatedShortcuts += $lnkPath
    }
} else {
    # Default recommended mode: 6 Cozy Pastel themed folders + automatic file categorization
    $Folders = @(
        @{ Name = "Proyek";           Icon = "proyek.ico";   Exts = @(".py",".js",".ts",".tsx",".jsx",".html",".css",".json",".sql",".ps1",".bat",".sh",".ipynb",".zip",".7z",".rar") }
        @{ Name = "Materi & Catatan"; Icon = "materi.ico";   Exts = @(".md",".txt",".epub",".pptx",".ppt",".key") }
        @{ Name = "Dokumen";          Icon = "dokumen.ico";  Exts = @(".pdf",".doc",".docx",".xls",".xlsx",".csv",".rtf",".odt") }
        @{ Name = "Kreatif & Aset";   Icon = "kreatif.ico";  Exts = @(".png",".jpg",".jpeg",".webp",".gif",".svg",".psd",".ai",".fig",".mp4",".mov",".mp3",".wav",".ico") }
        @{ Name = "Arsip";            Icon = "arsip.ico";    Exts = @(".iso",".msi",".exe",".bak") }
        @{ Name = "Cek Dulu";         Icon = "cek-dulu.ico"; Exts = @() }
    )

    foreach ($f in $Folders) {
        $folderPath = Join-Path $DesktopPath $f.Name
        $iconPath = Join-Path $TargetIconsDir $f.Icon

        if (-not (Test-Path $folderPath)) {
            Write-Host "[+] Membuat folder: $($f.Name)" -ForegroundColor Green
            if (-not $DryRun) {
                New-Item -ItemType Directory -Path $folderPath -Force | Out-Null
            }
            $CreatedFolders += $folderPath
        } else {
            Write-Host "[=] Folder sudah ada: $($f.Name) (memperbarui ikon)" -ForegroundColor Cyan
        }

        if (-not $DryRun) {
            $iniPath = Join-Path $folderPath "desktop.ini"
            if (Test-Path $iniPath) {
                attrib -h -s $iniPath | Out-Null
            }
            $iniContent = "[.ShellClassInfo]`r`nIconResource=$iconPath,0`r`n[ViewState]`r`nMode=`r`nVid=`r`nFolderType=Generic`r`n"
            [System.IO.File]::WriteAllText($iniPath, $iniContent, [System.Text.Encoding]::ASCII)
            attrib +h +s $iniPath | Out-Null
            attrib +r $folderPath | Out-Null
        }
    }

    # Categorize loose files on Desktop (skip shortcuts & system files)
    $DesktopItems = Get-ChildItem -LiteralPath $DesktopPath -File -Force | Where-Object {
        $_.Name -ne "desktop.ini" -and
        $_.Extension.ToLower() -notin @(".lnk", ".url", ".ini") -and
        -not $_.Attributes.HasFlag([System.IO.FileAttributes]::System) -and
        -not $_.Attributes.HasFlag([System.IO.FileAttributes]::Hidden)
    }

    foreach ($file in $DesktopItems) {
        $ext = $file.Extension.ToLower()
        $targetFolderName = "Cek Dulu"
        foreach ($f in $Folders) {
            if ($f.Exts -contains $ext) {
                $targetFolderName = $f.Name
                break
            }
        }

        $destDir = Join-Path $DesktopPath $targetFolderName
        $destPath = Join-Path $destDir $file.Name

        if (Test-Path $destPath) {
            $base = [System.IO.Path]::GetFileNameWithoutExtension($file.Name)
            $idx = 1
            do {
                $destPath = Join-Path $destDir ("{0} ({1}){2}" -f $base, $idx, $file.Extension)
                $idx++
            } while (Test-Path $destPath)
        }

        Write-Host "[->] Memindahkan $($file.Name) -> $targetFolderName" -ForegroundColor Gray
        if (-not $DryRun) {
            Move-Item -LiteralPath $file.FullName -Destination $destPath
            $MovedFiles += @{
                From = $file.FullName
                To   = $destPath
            }
        }
    }
}

# Save undo log (preserving previous history if run multiple times)
if (-not $DryRun) {
    $existingLog = $null
    if (Test-Path $UndoLogPath) {
        try {
            $existingLog = Get-Content -LiteralPath $UndoLogPath -Raw | ConvertFrom-Json
        } catch {
            $existingLog = $null
        }
    }

    $allShortcuts = @()
    $allCreated = @()
    $allMoved = @()
    if ($existingLog) {
        if ($existingLog.CreatedShortcuts) { $allShortcuts += @($existingLog.CreatedShortcuts) }
        if ($existingLog.CreatedFolders)   { $allCreated   += @($existingLog.CreatedFolders) }
        if ($existingLog.MovedFiles)       { $allMoved     += @($existingLog.MovedFiles) }
    }
    $allShortcuts = @($allShortcuts + $CreatedShortcuts | Select-Object -Unique)
    $allCreated   = @($allCreated + $CreatedFolders | Select-Object -Unique)
    $allMoved     = @($allMoved + $MovedFiles)

    $logObj = @{
        Timestamp        = (Get-Date).ToString("o")
        DesktopPath      = $DesktopPath
        CreatedShortcuts = $allShortcuts
        CreatedFolders   = $allCreated
        MovedFiles       = $allMoved
    }
    $logObj | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath $UndoLogPath -Encoding UTF8

    # Notify Windows Explorer to refresh icons immediately
    [ShellNotify]::SHChangeNotify(0x08000000, 0x0000, [IntPtr]::Zero, [IntPtr]::Zero)
}

Write-Host ""
Write-Host "Selesai! Desktop Cozy Pastel Anda siap." -ForegroundColor Green
Write-Host "Log Undo : $UndoLogPath"
Write-Host ""
Write-Host "Tips: Jika ikon belum berubah, klik Desktop lalu tekan F5." -ForegroundColor Yellow
