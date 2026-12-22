export const ACCURACY_WEIGHTS = Object.freeze({
  PERFECT: 1.0,
  GREAT: 0.75,
  GOOD: 0.5,
  BAD: 0.25,
  MISS: 0,
});

/**
 * AccuracySystem — akurasi dihitung dari bobot tiap judgement (Bagian 19),
 * bukan cuma "jumlah note benar / total note". Timing yang lebih presisi
 * (PERFECT) bernilai lebih tinggi daripada timing longgar (BAD).
 */
export class AccuracySystem {
  constructor(weights = ACCURACY_WEIGHTS) {
    this.weights = weights;
    this.totalWeight = 0;
    this.totalJudged = 0;
  }

  registerJudgement(judgement) {
    this.totalWeight += this.weights[judgement] ?? 0;
    this.totalJudged++;
  }

  /** Persentase 0..100. Sebelum ada judgement, dianggap 100% (belum ada kesalahan). */
  getAccuracy() {
    if (this.totalJudged === 0) return 100;
    return (this.totalWeight / this.totalJudged) * 100;
  }

  reset() {
    this.totalWeight = 0;
    this.totalJudged = 0;
  }
}
