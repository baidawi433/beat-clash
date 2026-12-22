/**
 * NoteManager — memegang seluruh note dari chart yang sedang aktif, dan
 * menentukan note mana yang sedang "terlihat" berdasarkan waktu (bukan
 * posisi/kecepatan). Ini murni logic data — tidak tahu apa-apa soal Canvas.
 *
 * Bentuk note (Batch 5, mendukung 3 tipe: tap / hold / mine):
 *   {
 *     id, time, lane, type, duration (hanya "hold"),
 *     hit, missed, judgement,
 *     headHit, holding, headJudgementCandidate, headDiffMs  (khusus "hold")
 *   }
 */
export class NoteManager {
  constructor(spawnLeadTimeSeconds = 2.0) {
    this.spawnLeadTime = spawnLeadTimeSeconds;
    this.notes = [];
  }

  /** Muat note dari ChartManager.getNotes(), reset semua status. */
  loadNotes(chartNotes) {
    this.notes = chartNotes.map((n) => ({
      ...n,
      hit: false,
      missed: false,
      judgement: null,
      // Khusus note "hold": headHit=true berarti kepala sudah ditekan dan
      // sedang ditahan (holding=true) menunggu dilepas di waktu yang tepat.
      headHit: false,
      holding: false,
      headJudgementCandidate: null,
      headDiffMs: null,
    }));
  }

  /**
   * Note yang sedang perlu dirender. Untuk "hold", jendela terlihatnya
   * diperpanjang sampai akhir durasi hold, bukan cuma titik awal.
   */
  getVisibleNotes(songTime) {
    const RENDER_TAIL_SECONDS = 0.3;
    return this.notes.filter((n) => {
      if (n.hit) return false;
      const endTime = n.type === "hold" ? n.time + n.duration : n.time;
      const timeUntilStart = n.time - songTime;
      const timeSinceEnd = songTime - endTime;
      return timeUntilStart <= this.spawnLeadTime && timeSinceEnd <= RENDER_TAIL_SECONDS;
    });
  }

  /**
   * Cari note terdekat (belum hit/missed/sedang di-hold) di lane tertentu,
   * dalam radius maxWindowSeconds dari inputTime. Dipakai untuk KEPALA note
   * (tap biasa, mine, atau awal dari hold) — bukan untuk release hold.
   */
  findNearestNote(lane, inputTime, maxWindowSeconds) {
    let best = null;
    let bestDiff = Infinity;

    for (const note of this.notes) {
      if (note.hit || note.missed || note.headHit || note.lane !== lane) continue;
      const diff = Math.abs(inputTime - note.time);
      if (diff <= maxWindowSeconds && diff < bestDiff) {
        best = note;
        bestDiff = diff;
      }
    }
    return best;
  }

  /** Cari note "hold" yang sedang ditahan di lane tertentu (untuk saat tombol dilepas). */
  findHeldNote(lane) {
    return this.notes.find((n) => n.type === "hold" && n.holding && !n.hit && n.lane === lane) || null;
  }

  /**
   * Selesaikan note yang lewat waktu tanpa penyelesaian normal:
   * - tap yang tidak pernah ditekan -> MISS
   * - hold yang kepalanya tidak pernah ditekan -> MISS
   * - hold yang sedang ditahan tapi sudah jauh melewati waktu selesainya
   *   (pemain lupa lepas, atau lag) -> difinalisasi otomatis dengan
   *   judgement dari kepala (menahan sampai lewat tidak dihukum)
   * - mine yang TIDAK disentuh sampai lewat waktunya -> berhasil dihindari
   *   (tidak dihukum, tidak diberi skor — netral)
   */
  checkMisses(songTime, badWindowSeconds, callbacks = {}) {
    const { onMiss, onHoldResolved, onMineAvoided } = callbacks;

    for (const note of this.notes) {
      if (note.hit || note.missed) continue;

      if (note.type === "mine") {
        if (songTime - note.time > badWindowSeconds) {
          note.missed = true;
          if (onMineAvoided) onMineAvoided(note);
        }
        continue;
      }

      if (note.type === "hold") {
        if (!note.headHit) {
          if (songTime - note.time > badWindowSeconds) {
            note.missed = true;
            note.judgement = "MISS";
            if (onMiss) onMiss(note);
          }
          continue;
        }
        const holdEndTime = note.time + note.duration;
        if (note.holding && songTime - holdEndTime > badWindowSeconds) {
          note.hit = true;
          note.holding = false;
          note.judgement = note.headJudgementCandidate;
          if (onHoldResolved) onHoldResolved(note.judgement, note.headDiffMs, note);
        }
        continue;
      }

      // tap biasa
      if (songTime - note.time > badWindowSeconds) {
        note.missed = true;
        note.judgement = "MISS";
        if (onMiss) onMiss(note);
      }
    }
  }

  allResolved() {
    return this.notes.every((n) => n.hit || n.missed);
  }

  getTotalCount() { return this.notes.length; }
  getHitCount() { return this.notes.filter((n) => n.hit).length; }
  getMissCount() { return this.notes.filter((n) => n.missed).length; }
}
