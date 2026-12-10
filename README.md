# Cozy Pastel Pegboard — Desktop Windows Interaktif

[English](README.en.md) | **Bahasa Indonesia**

Wallpaper desktop interaktif **Cozy Pastel / Lo-Fi Pegboard** yang berjalan **100% lokal** di Windows melalui [Lively Wallpaper](https://www.rocksdanister.com/lively/). Dilengkapi **6 ikon folder pastel seragam (`.ico`)**, skrip perapihan Desktop satu klik lengkap dengan fitur *undo*, serta layanan penyimpanan lokal otomatis agar To-Do List, Sticky Notes, dan Progress Harian tetap aman walau laptop dinyalakan ulang atau berganti hari.

![Pratinjau Cozy Pastel Pegboard](assets/preview-wallpaper.png)

## Fitur Utama

- **Zona Folder Kiri (Dark Cocoa Dock)** — kolom kontras lembut agar teks label ikon Desktop Windows tetap nyaman dibaca.
- **Jam, Tanggal & Sapaan Real-Time** — tampilan jam dengan `tabular-nums` dan sapaan otomatis mengikuti waktu hari.
- **Pelacak Progress Harian & Streak** — progress bar otomatis, hitungan tugas selesai hari ini, serta *streak* yang tetap terjaga saat melewati tengah malam maupun setelah membersihkan tugas selesai.
- **To-Do List Interaktif** — tambah tugas cepat (`Enter`), centang selesai, filter (`Semua / Aktif / Beres`), bersihkan tugas beres, dan indikator status sinkronisasi disk.
- **Sticky Notes Bisa Digeser (5 Warna Pastel)** — Peach, Sage, Butter, Lavender, dan Blush; klik langsung untuk mengetik, ganti warna per catatan, dan geser bebas lewat selotip (*washi tape*) di bagian atas.
- **Lively WebView2 Input & Paste Guard** — menyaring duplikasi ketikan karakter ganda dan *double paste* (`Ctrl+V`) dari *keyboard hook* Lively Wallpaper sambil tetap menjaga huruf kembar normal, *paste* berulang yang disengaja, dan menahan tombol *Backspace*.
- **Penyimpanan Lokal Tahan Restart** — layanan Python ringan khusus loopback (`127.0.0.1:47821`, tanpa jendela terminal, auto-start melalui Windows Scheduled Task) yang menyimpan data secara atomik ke `C:\Users\<user>\RetroDesk\data.json` lengkap dengan backup bergulir dan arsip harian 14 hari terakhir.

### Ikon Folder Cozy Pastel Seragam

![Ikon Folder Cozy Pastel](assets/icons/preview-icons.png)

Secara bawaan, `1-Rapikan-Desktop.bat` membuat **6 folder yang disarankan** beserta ikon `.ico` multi-resolusi (16px–256px):

| Folder | Warna Pastel | Kegunaan |
| :--- | :--- | :--- |
| **Proyek** | Peach | Kode, arsip proyek, skrip |
| **Materi & Catatan** | Sage | Catatan, presentasi, e-book |
| **Dokumen** | Buttercream | PDF, Word, Excel, CSV |
| **Kreatif & Aset** | Lavender | Gambar, desain, audio, video |
| **Arsip** | Dusty Blue | Installer, backup, ISO |
| **Cek Dulu** | Blush Pink | File lain yang perlu disortir |

---

## Prasyarat

- **Windows 10 / 11**
- **[Lively Wallpaper](https://apps.microsoft.com/detail/9ntm2qc6qws7)** (gratis di Microsoft Store, atau jalankan `winget install rocksdanister.LivelyWallpaper`)
- **Python 3.10+** (untuk layanan penyimpanan lokal `storage-server.pyw`; `Pillow` bersifat opsional dan hanya diperlukan jika ingin membuat ulang ikon lewat `scripts/generate_icons.py`)

---

## Cara Pasang (3 Langkah)

### 1. Clone Repositori
```powershell
git clone https://github.com/RizalShidiq/cozy-pastel-pegboard.git
cd cozy-pastel-pegboard
```

### 2. Rapikan Desktop & Pasang Ikon Cozy Pastel
Double-click **`1-Rapikan-Desktop.bat`**
- Membuat 6 folder yang disarankan di Desktop dengan ikon pastel seragam dan otomatis mengelompokkan file lepas di Desktop.
- Setiap perpindahan dicatat di `RetroDesk\undo-log.json` sehingga bisa dibatalkan kapan saja lewat **`Undo-Rapikan.bat`**.

> **Ingin memakai shortcut folder kustom (misalnya mengarah ke drive `D:\`)?**
> Salin [`shortcuts.example.json`](shortcuts.example.json) menjadi `shortcuts.local.json` (otomatis diabaikan oleh `.gitignore`), sesuaikan nama & path tujuannya, lalu jalankan `1-Rapikan-Desktop.bat`.

### 3. Pasang Wallpaper & Penyimpanan Permanen
Double-click **`2-Pasang-Wallpaper.bat`**
- Menyalin file wallpaper ke `C:\Users\<user>\RetroDesk\wallpaper`.
- Memasang dan menjalankan tugas penyimpanan latar belakang (`CozyDeskStorage` di `127.0.0.1:47821`) yang otomatis aktif saat Windows menyala.
- Otomatis menyalin URL wallpaper ke clipboard.

Lalu di **Lively Wallpaper**:
1. Klik **`+`** → pilih **Enter URL** → tekan `Ctrl+V` (`file:///C:/Users/<user>/RetroDesk/wallpaper/index.html`) → klik panah → beri nama → **OK**.
   *(Gunakan **Enter URL**, bukan pilih file langsung, agar pembaruan lokal berikutnya otomatis tampil.)*
2. Buka **Settings → Wallpaper → Input → Keyboard** agar To-Do List dan Sticky Notes bisa diketik langsung dari Desktop.
3. Klik kanan Desktop → **View** → centang **Auto arrange icons** dan **Align icons to grid**.

---

## Struktur Proyek

```text
cozy-pastel-pegboard/
├── 1-Rapikan-Desktop.bat       # Membuat 6 folder bertema + ikon (atau shortcut kustom)
├── 2-Pasang-Wallpaper.bat      # Deploy wallpaper & aktifkan auto-save permanen
├── Undo-Rapikan.bat            # Mengembalikan perubahan Desktop lewat undo-log.json
├── shortcuts.example.json      # Template opsional untuk shortcut folder kustom
├── assets/
│   ├── preview-wallpaper.png
│   └── icons/                  # 6 file .ico multi-resolusi + pratinjau
├── scripts/
│   ├── generate_icons.py       # Generator .ico multi-ukuran (Python + Pillow)
│   ├── rapikan-desktop.ps1     # Logika perapihan folder & refresh ikon Windows Shell
│   ├── undo-rapikan.ps1        # Logika rollback aman
│   ├── pasang-wallpaper.ps1    # Deployer wallpaper & installer Scheduled Task
│   └── storage-server.pyw      # Server JSON lokal loopback (127.0.0.1:47821)
└── wallpaper/
    ├── index.html
    ├── styles.css
    └── app.js
```

---

## Pemecahan Masalah

| Kendala | Solusi |
| :--- | :--- |
| Ikon folder masih kuning bawaan | Klik Desktop lalu tekan `F5`, atau restart *Windows Explorer* lewat Task Manager |
| Tidak bisa mengetik di To-Do List atau Sticky Notes | Aktifkan **Lively → Settings → Wallpaper → Input → Keyboard** |
| Perubahan wallpaper tidak muncul | Tambahkan ulang lewat **Enter URL**, lalu klik kanan ikon Lively di system tray → **Exit** dan buka lagi |
| Status bawah menampilkan *disk offline* | Jalankan ulang `2-Pasang-Wallpaper.bat` dan pastikan Python sudah terpasang |

## Lisensi

Dirilis di bawah [Lisensi MIT](LICENSE).
