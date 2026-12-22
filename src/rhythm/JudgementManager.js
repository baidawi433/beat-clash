/**
 * JudgementManager — inti "note matching" (Bagian 15 master prompt):
 * ambil lane + waktu dari input, cari note terdekat di lane itu, hitung
 * selisih waktu, tentukan judgement.
 *
 * Batch 5 menambah 2 tipe note TANPA menambah kosakata judgement baru:
 * - "mine": kalau tersentuh, langsung dihukum sebagai MISS (harus dihindari).
 * - "hold": kepala dinilai sama seperti tap (kandidat judgement), tapi baru
 *   FINAL saat tombol dilepas (handleRelease) — dicek apakah dilepas cukup
 *   dekat waktu selesainya. Dilepas terlalu cepat -> di-downgrade jadi BAD.
 */
export const JUDGEMENT_WINDOWS_MS = Object.freeze({
  PERFECT: 45,
  GREAT: 90,
  GOOD: 135,
  BAD: 180,
});

export class JudgementManager {
  constructor(noteManager, windows = JUDGEMENT_WINDOWS_MS) {
    this.noteManager = noteManager;
    this.windows = windows;
    this.onJudgement = null; // callback({ judgement, diffMs, note }) -- hasil FINAL
    this.onHoldStart = null; // callback({ lane, note }) -- kepala hold baru ditekan (belum final)
  }

  _classify(diffMs) {
    const w = this.windows;
    if (diffMs <= w.PERFECT) return "PERFECT";
    if (diffMs <= w.GREAT) return "GREAT";
    if (diffMs <= w.GOOD) return "GOOD";
    if (diffMs <= w.BAD) return "BAD";
    return "MISS";
  }

  /**
   * Proses satu keydown. Ghost tap (tidak ada note yang cocok) tidak dihukum.
   */
  handleInput(lane, inputTime) {
    const maxWindowSeconds = this.windows.BAD / 1000;
    const note = this.noteManager.findNearestNote(lane, inputTime, maxWindowSeconds);
    if (!note) return null;

    if (note.type === "mine") {
      note.hit = true;
      note.judgement = "MISS"; // menyentuh mine = penalti, disamakan dengan MISS
      const result = { judgement: "MISS", diffMs: null, note };
      if (this.onJudgement) this.onJudgement(result);
      return result;
    }

    const diffMs = (inputTime - note.time) * 1000; // signed: negatif = kecepetan, positif = kelambatan
    const judgement = this._classify(Math.abs(diffMs));

    if (note.type === "hold") {
      // Kepala hold saja — BELUM final. Final ditentukan di handleRelease().
      note.headHit = true;
      note.holding = true;
      note.headJudgementCandidate = judgement;
      note.headDiffMs = diffMs;
      if (this.onHoldStart) this.onHoldStart({ lane, note });
      return { judgement: "HOLD_START", diffMs, note };
    }

    // tap biasa
    note.hit = true;
    note.judgement = judgement;
    const result = { judgement, diffMs, note };
    if (this.onJudgement) this.onJudgement(result);
    return result;
  }

  /**
   * Proses keyup untuk note "hold" yang sedang ditahan di lane tersebut.
   * Dilepas terlalu cepat (lebih dari BAD window sebelum holdEndTime) ->
   * di-downgrade jadi BAD. Dilepas cukup dekat waktu selesainya -> pakai
   * judgement kepala (reward timing awal yang bagus + hold berhasil).
   */
  handleRelease(lane, releaseTime) {
    const note = this.noteManager.findHeldNote(lane);
    if (!note) return null;

    const holdEndTime = note.time + note.duration;
    const releaseToleranceSeconds = this.windows.BAD / 1000;
    const releasedTooEarly = holdEndTime - releaseTime > releaseToleranceSeconds;

    note.hit = true;
    note.holding = false;
    note.judgement = releasedTooEarly ? "BAD" : note.headJudgementCandidate;

    const result = { judgement: note.judgement, diffMs: note.headDiffMs, note };
    if (this.onJudgement) this.onJudgement(result);
    return result;
  }
}
