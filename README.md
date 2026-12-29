# System Awakening

Tracker latihan, nutrisi, dan pemulihan bergaya HUD manhwa aksi Korea — dengan Rank, XP, Daily Quests, Program Arc, dan Comeback Arc. Semua data tersimpan lokal di browser (`localStorage`), tanpa backend dan tanpa API berbayar.

## Menjalankan

```bash
cd "D:\Project with AI\system-awakening"
npm install
npm run dev
```

Buka `http://localhost:3000`. Jika port dipakai, jalankan `npx next dev --port 3100`.

| Script | Fungsi |
| --- | --- |
| `npm run dev` | Server development |
| `npm run build` | Build produksi |
| `npm run start` | Jalankan hasil build |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript |
| `npm test` | Unit test (Vitest, 4 file) |

## Layar

- **Onboarding** (dirender AppShell selama profil belum selesai onboarding; `/` diarahkan ke `/status`) — kalibrasi nama, berat/tinggi, mode (`CALISTHENICS | GYM | HYBRID`), lingkungan (`HOME | INDOOR_GYM | OUTDOOR_GYM`), checklist alat, preview split, serta opsi isi data demo 14 hari. Setelah selesai langsung diarahkan ke `/status`.
- **Status** (`/status`) — System Status Window: rank & XP, debuff aktif, breakdown Readiness, Daily Quests (Normal/Lite Mode), streak dengan grace 2 hari, Comeback Arc, 4 atribut turunan (STR/END/VIT/DIS), Program Arc.
- **Gym Logger** (`/gym`) — pilih sesi (Upper A / Lower A / Upper B / Lower B), ganti mode untuk sesi ini saja, catat set (kg/reps/hold, RPE, tambah/hapus set), tukar latihan, terapkan saran progresi, rest timer, After-Action Log, lalu selesaikan sesi (+40 XP). Riwayat 5 sesi terakhir bisa dihapus satu per satu dengan konfirmasi; XP, streak, dan quest dihitung ulang dari data yang tersisa.
- **Nutrition** (`/nutrition`) — ringkasan kalori/makro, quick-log preset, hidrasi, fase diet (CUT/MAINTAIN/BULK/REFEED), tren 7 hari.
- **Recovery** (`/recovery`) — log tidur & skor subjektif, skor Readiness + breakdown, konsistensi 7 malam, aktifkan Lite Mode untuk hari ini.
- **Pengaturan** (`/settings`) — identitas, mode & lingkungan, alat, target harian, Program Arc, ekspor/impor backup JSON, muat ulang data demo, reset semua data.

## Aturan gamifikasi

- **Rank:** E (0) → D (1.000) → C (2.500) → B (4.500) → A (7.000) → S (10.000). Naik rank memicu modal yang diklaim lewat tombol; status tersimpan di `lastSeenRank`.
- **XP:** diturunkan deterministik dari log + override quest manual (tanpa hitung ganda). Quest gym/macro/sleep = 25 XP (Normal) atau 10 XP (Lite Mode); sesi selesai = +40 XP.
- **Lite Mode:** protein 80% target, tidur target −60 menit, tantangan lebih ringan.
- **Streak:** hari kosong hingga 2 hari dijembatani (grace); hari ini yang belum selesai tidak memutus streak.
- **Readiness:** tidur 40%, konsistensi jam tidur 15%, pegal 15%, energi 15%, stres 15%. `<65` → `STRAINED` (−5%), `<50` → `FATIGUED` (penyesuaian −10%). Di sesi: mode gym menurunkan beban kerja, mode calisthenics mengurangi 1 set pending per gerakan (pada HYBRID keduanya diterapkan per jenis gerakan). Teks saran di System Status, Gym Logger, dan Recovery dihitung dari jenis gerakan aktual sesi (termasuk split hasil fallback alat).
- **Riwayat sesi:** sesi di riwayat Gym Logger dapat dihapus dengan konfirmasi; XP sesi (+40), quest gym otomatis, streak, dan stat turunan langsung dihitung ulang (override quest manual tetap dipertahankan).
- **Backup & pemulihan:** Pengaturan → Ekspor Backup menghasilkan file `system-awakening-backup-YYYY-MM-DD.json` berisi profil, sesi, tidur, nutrisi, override quest, Lite Mode, draft aktif, dan `lastSeenRank`. Impor memvalidasi amplop (`app`, `version`) lalu menampilkan ringkasan sebelum konfirmasi; data yang tidak valid ditolak dengan pesan jelas, sedangkan nilai di dalam file yang rusak sebagian dibersihkan/di-clamp agar aplikasi tidak error. Impor selalu mengganti seluruh data lokal dan menandai profil sudah onboarding.
- **Comeback Arc "REDEMPTION":** aktif setelah ≥2 hari kosong; 7 hari untuk menyalakan kembali streak lewat Lite Quest atau target kecil.
- **Program Arc:** milestone boss 4 minggu (default 16 sesi).
- **Saran progresi:** gym +2,5 kg / +5 kg atau +1 rep; calisthenics naik tangga level setelah 3×12 rep di RPE ≤ 8.
- **Fallback alat:** jika alat tidak cukup untuk suatu mode (mis. mode Gym di Outdoor Gym), split otomatis memakai gerakan yang bisa dilakukan dengan alat yang dimiliki dan menampilkan catatan `AUTO-ADAPT`.

## Struktur

```
src/
  app/                 # layout + halaman (app)/status, gym, nutrition, recovery, settings
  components/          # shell, ui, hud, gym, nutrition, recovery
  lib/
    engine/            # rank, xp, quests, readiness, arcs, stats, progression
    store/             # zustand persist + timer
    exercise-library.ts, templates.ts, seed.ts, presets.ts, nutrition.ts, backup.ts, date.ts, types.ts
tests/                 # engine.test.ts, templates.test.ts, store.test.ts, backup.test.ts
```

## Catatan

- Data dan progres hanya tersimpan di browser/perangkat ini (key `system-awakening-v1`). Reset atau muat ulang data demo tersedia di Pengaturan.
- Backup JSON bersifat lokal dan portabel antar-perangkat; tidak berisi kredensial apa pun. Ukuran maksimal file impor 2 MB.
- Tidak membutuhkan koneksi ke server setelah aplikasi dimuat.
