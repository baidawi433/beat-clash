export const FEVER_CONFIG = Object.freeze({
  max: 100,
  // Seberapa besar meter berubah per judgement -- HANYA berlaku saat Fever
  // TIDAK aktif (meter dibekukan selama Fever berlangsung, mulai dari 0
  // lagi setelah Fever berakhir).
  fillOnJudgement: { PERFECT: 8, GREAT: 5, GOOD: 2, BAD: 0, MISS: -15 },
  duration: 8.0, // detik Fever Mode aktif sekali terpicu
});

/**
 * FeverSystem — meter yang terisi dari judgement bagus (Bagian 38 Batch 8:
 * "Fever system"). Begitu penuh, Fever Mode aktif otomatis selama
 * `duration` detik: skor dapat bonus multiplier (lihat ScoreMultiplier.js)
 * dan panggung "bersinar" (lihat BackgroundRenderer/CameraController).
 *
 * update(dt) di sini HANYA menghitung mundur durasi aktif -- bukan sumber
 * timing gameplay, jadi aman dipanggil dengan dt render biasa.
 */
export class FeverSystem {
  constructor(config = FEVER_CONFIG) {
    this.config = config;
    this.meter = 0;
    this.active = false;
    this.timeRemaining = 0;
    this.onActivate = null; // callback()
    this.onDeactivate = null; // callback()
  }

  registerJudgement(judgement) {
    if (this.active) return; // meter beku selama Fever berjalan

    const delta = this.config.fillOnJudgement[judgement] ?? 0;
    this.meter = Math.max(0, Math.min(this.config.max, this.meter + delta));

    if (this.meter >= this.config.max) {
      this._activate();
    }
  }

  _activate() {
    this.active = true;
    this.timeRemaining = this.config.duration;
    this.meter = 0;
    if (this.onActivate) this.onActivate();
  }

  update(dt) {
    if (!this.active) return;
    this.timeRemaining -= dt;
    if (this.timeRemaining <= 0) {
      this.active = false;
      this.timeRemaining = 0;
      if (this.onDeactivate) this.onDeactivate();
    }
  }

  getMeterPercent() {
    return (this.meter / this.config.max) * 100;
  }

  reset() {
    this.meter = 0;
    this.active = false;
    this.timeRemaining = 0;
  }
}
