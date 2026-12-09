# Cozy Pastel Pegboard — Interactive Windows Desktop

Wallpaper interaktif **Cozy Pastel / Lo-Fi Pegboard** untuk Windows yang berjalan **100% lokal** lewat [Lively Wallpaper](https://www.rocksdanister.com/lively/), lengkap dengan **6 ikon folder pastel seragam (`.ico`)**, skrip perapihan Desktop otomatis dengan *undo*, serta layanan penyimpanan lokal ringan agar To-Do List dan Sticky Notes tetap tersimpan walaupun laptop dinyalakan ulang.

![Cozy Pastel Pegboard Preview](assets/preview-wallpaper.png)

## Fitur Utama

- **Zona Folder Kiri (Dark Cocoa Dock)** — kolom kontras lembut agar teks label ikon Desktop Windows tetap nyaman dibaca.
- **Jam, Tanggal & Sapaan Real-Time** — tampilan jam dengan `tabular-nums` dan sapaan otomatis mengikuti waktu.
- **Progress Harian & Streak** — progress bar otomatis berdasarkan tugas selesai hari ini plus penghitung *streak* harian.
- **To-Do List Interaktif** — tambah tugas (`Enter`), centang selesai, filter (`Semua / Aktif / Beres`), hapus tugas, dan indikator status simpan langsung ke disk.
- **Sticky Notes Draggable (5 Warna Pastel)** — Peach, Sage, Butter, Lavender, dan Blush; bisa diketik langsung, diganti warna, dan digeser bebas lewat selotip (*washi tape*).
- **Lively WebView2 Input Guard** — menyaring duplikasi ketikan karakter ganda yang sering terjadi pada *keyboard hook* Lively Wallpaper sambil tetap menjaga huruf kembar normal, *paste*, dan tahan *Backspace*.
- **Penyimpanan Permanen Lintas Restart** — layanan Python ringan (`127.0.0.1:47821`, tanpa jendela terminal, auto-start via Windows Scheduled Task) yang menyimpan state secara atomik ke `C:\Users\<user>\RetroDesk\data.json` + backup otomatis.

### Ikon Folder Cozy Pastel Seragam

![Cozy Pastel Folder Icons](assets/icons/preview-icons.png)

Secara bawaan, `1-Rapikan-Desktop.bat` membuat **6 folder yang disarankan** beserta ikon `.ico` multi-resolusi (16px–256px):

| Folder | Warna | Kegunaan |
| :--- | :--- | :--- |
| **Proyek** | Peach pastel | Kode, arsip proyek, skrip |
| **Materi & Catatan** | Sage pastel | Catatan, presentasi, e-book |
| **Dokumen** | Buttercream | PDF, Word, Excel, CSV |
| **Kreatif & Aset** | Lavender pastel | Gambar, desain, audio, video |
| **Arsip** | Dusty blue | Installer, backup, ISO |
| **Cek Dulu** | Blush pink | File lain yang perlu disortir |

---

## Prasyarat

- **Windows 10 / 11**
- **[Lively Wallpaper](https://apps.microsoft.com/detail/9ntm2qc6qws7)** (gratis di Microsoft Store, atau `winget install rocksdanister.LivelyWallpaper`)
- **Python 3.10+** (untuk layanan penyimpanan permanen `storage-server.pyw`; Pillow opsional hanya jika ingin mengedit ulang ikon lewat `scripts/generate_icons.py`)

---

## Cara Pasang (3 Langkah)

### 1. Clone Repository
```powershell
git clone https://github.com/RizalShidiq/cozy-pastel-pegboard.git
cd cozy-pastel-pegboard
```

### 2. Rapikan Desktop + Pasang Ikon Cozy Pastel
Double-click **`1-Rapikan-Desktop.bat`**
- Membuat 6 folder yang disarankan di Desktop beserta ikon pastel seragam dan otomatis mengelompokkan file lepas di Desktop.
- Setiap perpindahan file dicatat di `RetroDesk\undo-log.json`, sehingga bisa dibatalkan kapan saja dengan double-click **`Undo-Rapikan.bat`**.

> **Ingin memakai shortcut folder kustom sendiri (mis. ke drive `D:\`)?**
> Salin [`shortcuts.example.json`](shortcuts.example.json) menjadi `shortcuts.local.json` (otomatis diabaikan oleh `.gitignore`), sesuaikan nama & path tujuannya, lalu jalankan `1-Rapikan-Desktop.bat`.

### 3. Pasang Wallpaper & Penyimpanan Permanen di Lively
Double-click **`2-Pasang-Wallpaper.bat`**
- Menyalin file wallpaper ke `C:\Users\<nama>\RetroDesk\wallpaper`.
- Memasang & menyalakan layanan penyimpanan lokal (`CozyDeskStorage` pada `127.0.0.1:47821`) yang otomatis berjalan setiap Windows menyala.
- Otomatis menyalin URL wallpaper ke clipboard.

Lalu di **Lively Wallpaper**:
1. Klik **`+`** → pilih **Enter URL** → tekan `Ctrl+V` (`file:///C:/Users/<nama>/RetroDesk/wallpaper/index.html`) → klik panah → beri nama → **OK**.
   *(Gunakan **Enter URL**, bukan pilih file, agar setiap pembaruan lokal otomatis tampil.)*
2. Buka **Settings → Wallpaper → Input → Keyboard** agar To-Do List dan Sticky Notes bisa diketik langsung dari Desktop.
3. Klik kanan Desktop → **View** → centang **Auto arrange icons** dan **Align icons to grid**.

---

## Struktur Proyek

```text
cozy-pastel-pegboard/
├── 1-Rapikan-Desktop.bat       # Membuat 6 folder bertema + ikon pastel (atau shortcut kustom)
├── 2-Pasang-Wallpaper.bat      # Deploy wallpaper & aktifkan auto-save permanen
├── Undo-Rapikan.bat            # Mengembalikan perubahan Desktop dari undo-log.json
├── shortcuts.example.json      # Template opsional untuk shortcut folder kustom
├── assets/
│   ├── preview-wallpaper.png
│   └── icons/                  # 6 ikon .ico multi-resolusi + preview
├── scripts/
│   ├── generate_icons.py       # Generator ikon .ico via Python + Pillow
│   ├── rapikan-desktop.ps1     # Logika perapihan folder & ikon Windows Shell
│   ├── undo-rapikan.ps1        # Logika rollback aman
│   ├── pasang-wallpaper.ps1    # Deploy wallpaper + registrasi Scheduled Task auto-start
│   └── storage-server.pyw      # Server lokal loopback (127.0.0.1:47821) untuk data.json
└── wallpaper/
    ├── index.html
    ├── styles.css
    └── app.js
```

---

## Troubleshooting

| Kendala | Solusi |
| :--- | :--- |
| Ikon folder masih kuning bawaan | Klik Desktop lalu tekan `F5`, atau restart *Windows Explorer* di Task Manager |
| Tidak bisa mengetik di To-Do / Sticky Notes | Aktifkan **Lively → Settings → Wallpaper → Input → Keyboard** |
| Perubahan wallpaper belum tampil | Muat ulang lewat **Enter URL**, lalu *Exit* Lively dari system tray dan buka lagi |
| Indikator bawah tertulis *disk offline* | Jalankan ulang `2-Pasang-Wallpaper.bat` dan pastikan Python sudah terpasang |

## Lisensi

Proyek ini dirilis di bawah lisensi [MIT](LICENSE).
