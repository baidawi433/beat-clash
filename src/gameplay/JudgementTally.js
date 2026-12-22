/**
 * JudgementTally — menghitung berapa kali tiap jenis judgement terjadi.
 * Dipakai ResultScreen untuk menampilkan breakdown PERFECT/GREAT/GOOD/BAD/MISS.
 */
export class JudgementTally {
  constructor() {
    this.counts = { PERFECT: 0, GREAT: 0, GOOD: 0, BAD: 0, MISS: 0 };
  }

  register(judgement) {
    if (this.counts[judgement] !== undefined) {
      this.counts[judgement]++;
    }
  }

  reset() {
    for (const key of Object.keys(this.counts)) {
      this.counts[key] = 0;
    }
  }
}
