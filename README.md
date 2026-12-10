# Cozy Pastel Pegboard — Interactive Windows Desktop

**English** | [Bahasa Indonesia](README.id.md)

A local-first **Cozy Pastel / Lo-Fi Pegboard** interactive desktop wallpaper for Windows powered by [Lively Wallpaper](https://www.rocksdanister.com/lively/). Includes **6 uniform pastel folder icons (`.ico`)**, one-click Desktop organization scripts with safe rollback, and a silent local persistence service so your To-Do List, Sticky Notes, and Daily Progress survive restarts and day changes.

![Cozy Pastel Pegboard Preview](assets/preview-wallpaper.png)

## Features

- **Dark Cocoa Icon Dock** — high-contrast left column tailored for crisp Windows Desktop icon labels.
- **Live Clock, Date & Greeting** — real-time clock with `tabular-nums` alignment and time-of-day greetings.
- **Daily Progress & Streak Tracker** — automatic progress bar, daily completion counter, and streak persistence across midnight rollovers and completed-task cleanups.
- **Interactive To-Do List** — quick add (`Enter`), check off, filter (`All / Active / Done`), clear completed, and a live disk-sync indicator.
- **Draggable Sticky Notes (5 Pastel Themes)** — Peach, Sage, Butter, Lavender, and Blush; click to type, cycle colors, and drag freely by the top washi tape.
- **Lively WebView2 Input & Paste Guard** — filters synthetic duplicate keystrokes and double pastes (`Ctrl+V`) caused by Lively's keyboard hook while preserving normal double letters, intentional repeated pastes, and held key repeat.
- **Reboot-Proof Local Persistence** — lightweight loopback-only Python service (`127.0.0.1:47821`, zero console window, auto-started via Windows Scheduled Task) that atomically saves state to `C:\Users\<user>\RetroDesk\data.json` with rolling backups and 14-day daily snapshots.

### Uniform Cozy Pastel Folder Icons

![Cozy Pastel Folder Icons](assets/icons/preview-icons.png)

Out of the box, `1-Rapikan-Desktop.bat` sets up **6 recommended starter folders** with multi-resolution `.ico` icons (16px–256px):

| Folder | Pastel Palette | Purpose |
| :--- | :--- | :--- |
| **Proyek** | Peach | Code, project archives, scripts |
| **Materi & Catatan** | Sage | Notes, decks, e-books |
| **Dokumen** | Buttercream | PDFs, Word, Excel, CSV |
| **Kreatif & Aset** | Lavender | Images, design files, audio, video |
| **Arsip** | Dusty Blue | Installers, backups, ISOs |
| **Cek Dulu** | Blush Pink | Unsorted inbox items |

---

## Requirements

- **Windows 10 / 11**
- **[Lively Wallpaper](https://apps.microsoft.com/detail/9ntm2qc6qws7)** (free on Microsoft Store, or run `winget install rocksdanister.LivelyWallpaper`)
- **Python 3.10+** (for the silent local storage service `storage-server.pyw`; `Pillow` is optional and only needed if regenerating icons with `scripts/generate_icons.py`)

---

## Quick Setup (3 Steps)

### 1. Clone the Repository
```powershell
git clone https://github.com/RizalShidiq/cozy-pastel-pegboard.git
cd cozy-pastel-pegboard
```

### 2. Organize Desktop & Apply Cozy Pastel Icons
Double-click **`1-Rapikan-Desktop.bat`**
- Creates the 6 recommended folders on your Desktop with matching pastel icons and sorts loose Desktop files into them.
- Records every action in `RetroDesk\undo-log.json` so you can safely revert anytime via **`Undo-Rapikan.bat`**.

> **Prefer custom folder shortcuts (e.g. pointing to drive `D:\`)?**
> Copy [`shortcuts.example.json`](shortcuts.example.json) to `shortcuts.local.json` (git-ignored automatically), customize your names and target paths, and run `1-Rapikan-Desktop.bat`.

### 3. Deploy Wallpaper & Persistent Storage
Double-click **`2-Pasang-Wallpaper.bat`**
- Copies the wallpaper bundle to `C:\Users\<user>\RetroDesk\wallpaper`.
- Installs and starts the background storage task (`CozyDeskStorage` on `127.0.0.1:47821`) with auto-start at Windows logon.
- Automatically copies the wallpaper URL to your clipboard.

Then in **Lively Wallpaper**:
1. Click **`+`** → **Enter URL** → press `Ctrl+V` (`file:///C:/Users/<user>/RetroDesk/wallpaper/index.html`) → click the arrow → name it → **OK**.
   *(Use **Enter URL** rather than picking the file directly so future local updates load automatically.)*
2. Go to **Settings → Wallpaper → Input → Keyboard** so you can type directly in the To-Do List and Sticky Notes.
3. Right-click your Desktop → **View** → enable **Auto arrange icons** and **Align icons to grid**.

---

## Project Structure

```text
cozy-pastel-pegboard/
├── 1-Rapikan-Desktop.bat       # Creates 6 themed folders + icons (or custom shortcuts)
├── 2-Pasang-Wallpaper.bat      # Deploys wallpaper & registers persistent auto-save task
├── Undo-Rapikan.bat            # Safely reverts Desktop changes via undo-log.json
├── shortcuts.example.json      # Optional template for custom folder shortcuts
├── assets/
│   ├── preview-wallpaper.png
│   └── icons/                  # 6 multi-resolution .ico files + preview sheet
├── scripts/
│   ├── generate_icons.py       # Multi-size .ico generator (Python + Pillow)
│   ├── rapikan-desktop.ps1     # Windows folder organization & shell icon refresh
│   ├── undo-rapikan.ps1        # Safe rollback handler
│   ├── pasang-wallpaper.ps1    # Wallpaper deployer & Scheduled Task installer
│   └── storage-server.pyw      # Loopback-only JSON storage server (127.0.0.1:47821)
└── wallpaper/
    ├── index.html
    ├── styles.css
    └── app.js
```

---

## Troubleshooting

| Issue | Fix |
| :--- | :--- |
| Folder icons still show default yellow | Click the Desktop and press `F5`, or restart *Windows Explorer* in Task Manager |
| Cannot type in To-Do List or Sticky Notes | Enable **Lively → Settings → Wallpaper → Input → Keyboard** |
| Wallpaper updates do not appear | Re-add via **Enter URL**, then right-click Lively in the system tray → **Exit** and reopen |
| Bottom status shows *disk offline* | Re-run `2-Pasang-Wallpaper.bat` and verify Python is installed |

## License

Released under the [MIT License](LICENSE).
