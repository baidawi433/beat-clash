# BEAT CLASH

Rhythm Music Battle Game — dibangun murni dengan JavaScript ES6+, HTML5 Canvas, dan Web Audio API. Tanpa game engine, tanpa library rhythm pihak ketiga.

## Cara Menjalankan (Development)

Project ini pakai ES Modules (`import` / `export`), jadi **tidak bisa** dibuka langsung lewat `file://`. Wajib pakai local server.

1. Install Node.js (versi 18+ direkomendasikan).
2. Buka terminal di folder project ini, jalankan:

   ```
   npm install
   npm run dev
   ```

3. Browser akan otomatis terbuka ke `http://localhost:8080`.
4. Pilih lagu, lalu pilih kesulitan — klik tombol kesulitan sekaligus membuka audio engine (browser mewajibkan interaksi user sebelum audio bisa main).

## Kontrol

| Aksi | Tombol |
|---|---|
| LEFT / DOWN / UP / RIGHT | `A` `S` `W` `D` atau tombol panah |
| Pause / Resume | `P` |
| Debug panel | `F1` atau `` ` `` |

## Fitur

- 4 lane, 3 tipe note: **tap**, **hold** (tahan sampai selesai), **mine** (harus dihindari)
- 2 lagu × 3 kesulitan (EASY/NORMAL/HARD) — lihat `src/rhythm/SongLibrary.js`
- Combo, skor berbobot judgement + multiplier, akurasi, HP player vs rival
- **Fever Mode** (meter dari hit bagus) dan mekanik spesial **Perfect Chain** (15 PERFECT beruntun)
- Progresi & rekor per lagu+kesulitan tersimpan otomatis (`localStorage`) — lagu/kesulitan berikutnya terbuka setelah menyelesaikan yang sebelumnya
- Pause menu, panel Settings (volume, audio/input offset, Reduce Motion, reset progress)
- **Aksesibilitas**: toggle "Reduce Motion" (mematikan kamera shake/punch & sebagian efek), otomatis mengurangi efek kalau FPS jatuh terus-menerus, pengumuman event penting untuk pembaca layar, kontras fokus keyboard yang jelas
- Debug panel lengkap (`F1`): song time, beat, target/input/diff, judgement, FPS, dll — untuk verifikasi sinkronisasi

## Struktur Folder

```
src/
  core/      GameManager, AudioManager, SongClock, SettingsManager, SaveManager, PerformanceMonitor, BPMUtils
  rhythm/    ChartManager, NoteManager, InputManager, JudgementManager, LaneConfig, SongLibrary
  rendering/ Renderer, LaneRenderer, NoteRenderer, BackgroundRenderer, BeatPulseRenderer, EffectsRenderer, CameraController
  gameplay/  Player, Rival, ComboSystem, ScoreSystem, AccuracySystem, HealthSystem, FeverSystem, ScoreMultiplier, JudgementTally
  ui/        HUD, JudgementUI, ComboFlash, ResultScreen
assets/
  audio/music/   file musik (opsional — fallback ke test tone kalau tidak ada)
  charts/        chart JSON per lagu+kesulitan
styles/main.css
```

## Menambahkan Lagu Baru

1. Taruh file musik (`.mp3`/`.ogg`/`.wav`) di `assets/audio/music/`.
2. Buat 1-3 chart JSON di `assets/charts/` (format lihat chart yang sudah ada; `ChartManager` akan memvalidasi otomatis).
3. Tambahkan entrinya ke `SONG_LIBRARY` di `src/rhythm/SongLibrary.js`.

Kalau file musik belum ada, game otomatis memakai **test tone** (nada sintetis di BPM chart) supaya tetap bisa ditest tanpa asset asli.

## Status

Roadmap penuh (Batch 1–10, Task 1–90+) selesai — lihat riwayat chat untuk detail tiap Task dan MVP Checkpoint.
