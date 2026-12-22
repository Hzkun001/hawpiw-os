# Hawpiw OS ⚡

[![CI](https://github.com/Hzkun001/hawpiw-os/actions/workflows/ci.yml/badge.svg)](https://github.com/Hzkun001/hawpiw-os/actions/workflows/ci.yml)
[![Rilis terbaru](https://img.shields.io/github/v/release/Hzkun001/hawpiw-os?label=versi)](https://github.com/Hzkun001/hawpiw-os/releases/latest)

[Coba di browser](https://hawpiw-os.pages.dev) · [Unduh rilis terbaru](https://github.com/Hzkun001/hawpiw-os/releases/latest) · [Riwayat versi](https://github.com/Hzkun001/hawpiw-os/releases)

Sistem operasi web **satu file HTML**: ringan, jalan offline, tanpa server. Desktop, kernel, filesystem,
dan empat aplikasi bawaan dikemas dalam satu file.

Untuk penggunaan offline, unduh ZIP `hawpiw-os-vX.Y.Z.zip` dari bagian **Assets**,
ekstrak, lalu buka `index.html`. Untuk melihat versi yang sedang berjalan, buka
**Terminal** dan ketik `info`.

## Pengembangan

```bash
npm ci
npm run dev          # pengembangan
npm run build        # hasil: dist/index.html (satu file, bisa dibuka langsung dari disk)
npm run preview -- --host 127.0.0.1 --port 4173 --strictPort
# Di terminal lain
node tests/e2e.mjs http://127.0.0.1:4173/ chromium   # atau firefox / webkit
```

## v0.1.1 · Perlindungan data

- **Berkas** menolak nama yang sudah dipakai saat menekan **+ File**, termasuk jika dua jendela membuat file bersamaan. Perintah tulis di Terminal dan tombol **Simpan** tetap bisa memperbarui isi.
- **Catatan** menawarkan **Simpan**, **Buang**, atau **Batal** ketika jendela ditutup dengan perubahan yang belum disimpan. Jika penulisan gagal atau ada edit baru selama penyimpanan, editor tetap terbuka. Kesalahan baca ditampilkan agar berkas tidak tertimpa dokumen kosong.
- Saat ada draf, Hawpiw meminta browser memperingatkan pengguna sebelum memuat ulang atau menutup tab. Simpan pekerjaan secara berkala karena browser tidak selalu menampilkan peringatan ini.

## Deploy (Cloudflare Pages)

CI menjalankan deploy untuk push ke `main` setelah build dan tes E2E di ketiga browser lulus
(secret `CLOUDFLARE_API_TOKEN` berizin Pages saja + `CLOUDFLARE_ACCOUNT_ID`). Manual:

```bash
npx wrangler login     # sekali saja
npm run deploy         # build + upload ke https://hawpiw-os.pages.dev
```

Catatan: wrangler 4.165 mengalihkan perintah `pages` ke sistem baru yang gagal untuk
project statis ini; flag `--force` memakai jalur Pages langsung. Upload kadang gagal
dengan `ECONNRESET` di jaringan yang tidak stabil. Aman diulang (upload berbasis hash).

## Performa

Hawpiw OS menargetkan perangkat murah. Setiap build memeriksa ukuran HTML akhir
dengan gzip level 9 sesuai `perf-budget.json` dan gagal jika melebihi 25 KiB.
Skrip aplikasi dan SDK diperkecil sebelum hash CSP dihitung. Ikon SVG WinBox
disematkan sebagai teks, dan modul Cadangan tetap dimuat saat diperlukan.

`tests/perf.mjs` mengukur median di Chromium dengan CPU diperlambat 4×. Perintah
ini gagal jika anggaran terlampaui. CI melaporkan hasil waktu dan RAM sebagai
peringatan karena kecepatan runner bisa berubah.

```bash
# Jalankan sekali jika browser belum tersedia
npx playwright-core install chromium firefox webkit
# Saat server preview di atas sudah berjalan
npm run perf -- http://127.0.0.1:4173/ --json hasil.json
for browser in chromium firefox webkit; do
  node tests/e2e.mjs http://127.0.0.1:4173/ "$browser" || exit 1
  node tests/e2e.mjs "file://$PWD/dist/index.html" "$browser" || exit 1
done
```

Metodenya meniru [google/tachometer](https://github.com/google/tachometer) (kini diarsipkan):
browser baru per sampel, sampel pemanasan dibuang, dilaporkan median, IQR, dan interval
kepercayaan 95% median (bootstrap). Waktu diambil dari `performance.measure` milik OS
(`hawpiw:boot`, `hawpiw:launch:<app>`); RAM dari PSS proses renderer di `/proc` (Linux).

Pengukuran v0.1.1 di Linux ARM64 lokal (Node 24.22.3, Chromium Playwright 1.66.0,
15 sampel setelah dua pemanasan, CPU diperlambat 4×, wallpaper bawaan).
Hasil waktu dan RAM bergantung pada mesin.

| Metrik | Median | Anggaran |
|---|---:|---:|
| Boot sampai shell siap | 73,2 ms | 300 ms |
| Konten pertama tampil | 96 ms | 300 ms |
| Buka aplikasi pertama | 33,9 ms | 100 ms |
| Buka aplikasi berikutnya | 17,7–19,3 ms | 60 ms |
| RAM desktop (PSS) | 72,4 MiB | 95 MiB |
| RAM tambahan per aplikasi | 6,9 MiB | 18 MiB |
| Ukuran HTML (gzip level 9) | 24,6 KiB | 25 KiB |

Setelah 25 siklus pemanasan dan 40 siklus buka-tutup Catatan, heap JS bertambah
4,7 KiB dari batas 16 KiB. Jumlah dokumen, node DOM, listener, dan proses
renderer kembali ke angka awal. Jumlah proses diukur lewat Chrome DevTools Protocol,
termasuk di macOS. Pengukuran PSS tetap khusus Linux.

## Wallpaper desktop

Klik kanan area kosong desktop atau tekan tombol 🖼️ di samping jam. Pilih **Bawaan**,
**Aurora**, **Senja**, atau **Pilih gambar** (JPG, PNG, WebP hingga 10 MB).
Pratinjau langsung muncul di desktop. Tekan **Terapkan** untuk menyimpan atau
**Batal** / Esc untuk mengembalikan tampilan sebelumnya.

Wallpaper disimpan di IndexedDB browser untuk alamat situs tersebut. Gambar tetap
tersedia saat offline, tidak dikirim ke server, dan tidak masuk ZIP Cadangan.
Menerapkan pilihan lain mengganti gambar tersimpan.

## Cadangan (ekspor/impor)

Penyimpanan browser bisa hilang, jadi app **Cadangan** menyimpan seluruh berkas ke satu
`.zip` (`hawpiw-backup.json` + `files/…`) dan memulihkannya (gabungkan atau ganti semua).

- Seluruh zip divalidasi **sebelum** apa pun diubah: manifest, format, ukuran tiap berkas,
  path (`..` ditolak), batas 100 MB zip / 200 MB isi / 10.000 entri.
- Mode "ganti semua" membuat salinan pengaman di memori; bila penulisan gagal di tengah
  jalan, data lama dikembalikan.
- Saat ini filesystem hanya menyimpan teks, jadi cadangan juga berisi teks (UTF-8).

## Arsitektur

```
index.html ─ shell (desktop + taskbar)              src/shell/
             kernel: proses, jendela, syscall        src/kernel/kernel.js
             filesystem: OPFS → fallback IndexedDB   src/kernel/fs.js
  └─ setiap app = <iframe sandbox="allow-scripts">  src/apps/*.html
       └─ SDK `hawpiw.*` → postMessage → kernel cek izin → jawab
```

- **Isolasi**: app tidak punya `allow-same-origin`, jadi tidak bisa menyentuh DOM shell,
  storage, atau cookie. Satu-satunya jalan keluar adalah syscall (lihat bagian Keamanan).
- **Izin per app** (di `src/apps/registry.js`): `fs` (berkas), `launch` (membuka app lain), `backup` (ekspor/impor seluruh filesystem, hanya app Cadangan).
- **Filesystem**: OPFS bila ada; selain itu IndexedDB (Safari, atau file dibuka dari `file://`).

## Keamanan

Setiap app berjalan di `<iframe sandbox="allow-scripts allow-modals" srcdoc>` (origin
opaque: tidak bisa menyentuh DOM shell, storage, atau cookie) dan hanya bisa berbuat sesuatu
lewat syscall yang izinnya dicek kernel. Lapisan perlindungannya:

| Ancaman | Perlindungan | Diuji di `tests/e2e.mjs` |
|---|---|---|
| App mengirim data ke internet (`fetch`, gambar suar, form) | CSP per dokumen app (`default-src 'none'`), ditambah CSP halaman utama yang diwarisi dokumen app | server uji tidak menerima apa pun |
| Halaman lain memakai izin app (app berpindah halaman) | **Token instans** per proses di setiap syscall (pola `appInstanceID` Puter); app yang berpindah halaman diblokir CSP `frame-src` (Firefox) atau prosesnya ditutup kernel (Chromium) | halaman asing tidak mendapat data |
| Pesan palsu ke kernel | Pengirim harus iframe pemilik proses **dan** membawa token-nya | syscall tanpa token diabaikan |
| Skrip asing di halaman utama (XSS) | CSP halaman utama: hanya skrip & style yang hash-nya dihitung saat build yang boleh jalan | build gagal bila ada blok inline tak ter-hash |
| Cadangan berbahaya (zip slip, zip bomb, manipulasi) | Validasi penuh sebelum menulis apa pun; lihat bagian Cadangan | 6 jenis zip berbahaya ditolak |

**Sisa risiko yang diketahui** (tidak bisa ditutup dari dalam halaman web):
- **WebRTC** tidak diatur CSP, jadi app bisa membuka koneksi WebRTC. Belum ada mitigasi.
- **Data di URL saat berpindah halaman**: di Chromium, permintaan navigasi sudah terkirim
  sebelum kernel menutup prosesnya.
- **App macet membekukan app lain**: semua app berbagi satu proses browser. Menutup app yang
  macet tidak menolong. Solusi jangka panjang: app pihak ketiga di-hosting di *site* terpisah.

Karena itu, saat ini Hawpiw OS hanya menjalankan app bawaan. Sebelum app pihak ketiga bisa
dipasang, dua risiko pertama perlu izin `network` yang eksplisit dan isolasi per *site*.

## Riset: proyek open-source yang dipelajari

| Proyek | ★ | Lisensi | Pendekatan | Yang diambil |
|---|---|---|---|---|
| [HeyPuter/puter](https://github.com/HeyPuter/puter) | 44k | AGPL-3.0 | Cloud OS, butuh backend; app memakai SDK `puter.js` | Pola **SDK di app + broker di shell** (tanpa kode, karena AGPL & butuh server) |
| [DustinBrett/daedalOS](https://github.com/DustinBrett/daedalOS) | 13k | MIT | Next.js + React, BrowserFS, banyak WASM | Ide app WASM nanti; terlalu berat untuk target "ringan" |
| [runnova/NovaOS](https://github.com/runnova/NovaOS) | 50 | GPL-3.0 | Vanilla JS, tanpa backend, PWA, sistem izin | Validasi visi "tanpa framework, local-first" + **izin per app** |
| [TiddlyWiki5](https://github.com/TiddlyWiki/TiddlyWiki5) | 8.7k | BSD | Satu file HTML yang bisa menyimpan dirinya sendiri | Model distribusi **satu file** |
| [incyashraj/krate](https://github.com/incyashraj/krate) | 27 | MIT/Apache | App = satu file WASM ber-sandbox (Wasmtime), jalan di browser & native | Arah format app fase 3 |
| [OS.js](https://github.com/os-js/OS.js) | 7k | BSD | Web desktop klasik | Tidak aktif sejak 2022, dilewati |
| [copy/v86](https://github.com/copy/v86), [leaningtech/webvm](https://github.com/leaningtech/webvm) | 24k / 17k | BSD / Apache | Emulasi x86/Linux di browser | Kandidat **app opsional**, bukan pondasi (lambat & besar) |
| [cage-kiosk/cage](https://github.com/cage-kiosk/cage), [Igalia/cog](https://github.com/Igalia/cog) | 2.1k / 354 | MIT | Kompositor kiosk Wayland / peluncur WPE WebKit | Fase 2: boot di hardware |

### Library yang dipakai (bukan ditulis ulang)
- [WinBox.js](https://github.com/nextapps-de/winbox) (Apache-2.0): window manager (drag, resize, minimize, maximize).
- [idb-keyval](https://github.com/jakearchibald/idb-keyval) (Apache-2.0): backend IndexedDB.
- [fflate](https://github.com/101arrowz/fflate) (MIT): zip untuk cadangan (dimuat saat dipakai).
- [vite-plugin-singlefile](https://github.com/richardtallent/vite-plugin-singlefile) (MIT): build menjadi satu file.

Sengaja **tidak** dipakai: ZenFS (108 KB gzip & LGPL, lebih besar dari seluruh OS ini;
dipertimbangkan lagi bila app WASI butuh API POSIX).

## Roadmap

1. **Fase 1: web (sekarang)**
   - [x] Shell, kernel syscall, sandbox, izin, filesystem, Berkas/Catatan/Terminal
   - [x] Pengukuran performa stabil + anggaran performa
   - [ ] PWA + Service Worker ([vite-plugin-pwa](https://github.com/vite-pwa/vite-plugin-pwa)) untuk versi hosted
   - [x] Ekspor/impor seluruh data (app Cadangan)
   - [ ] Sinkron P2P antar perangkat: [Yjs](https://github.com/yjs/yjs) + [y-webrtc](https://github.com/yjs/y-webrtc) + y-indexeddb
   - [ ] App WASI: [@bjorn3/browser_wasi_shim](https://github.com/bjorn3/browser_wasi_shim)
2. **Fase 2: boot di laptop bekas.** Linux minimal + Cage (kiosk) + browser, membuka Hawpiw OS lokal.
   *Masukan, bukan kewajiban:* Alpine Linux punya paket `cage` (edge) dan ukurannya kecil;
   tetapi `cog`/WPE WebKit tidak tersedia di Alpine, jadi pilihannya Alpine + Chromium/Firefox,
   atau Debian + Cog (WPE, lebih hemat RAM). Contoh pendekatan Debian:
   [onurbaydas/karakulak](https://github.com/onurbaydas/karakulak).
3. **Fase 3: format app setara komponen WASI.** App yang sama jalan di browser, ISO, dan server.

## Lisensi

Hawpiw OS berlisensi **GNU General Public License v3.0 atau yang lebih baru**
(`GPL-3.0-or-later`); lihat [LICENSE](LICENSE). Anda bebas memakai, mengubah, dan
mendistribusikan ulang, asalkan versi turunannya juga dirilis dengan lisensi yang sama
beserta kode sumbernya.

Komponen pihak ketiga (WinBox.js, idb-keyval) berlisensi Apache-2.0, yang kompatibel
dengan GPLv3. Setiap build menyertakan `THIRD-PARTY-LICENSES.txt`.
