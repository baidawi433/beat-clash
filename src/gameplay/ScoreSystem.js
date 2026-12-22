export const SCORE_VALUES = Object.freeze({
  PERFECT: 1000,
  GREAT: 750,
  GOOD: 500,
  BAD: 250,
  MISS: 0,
});

/**
 * ScoreSystem — akumulasi skor. Batch 8 ("advanced scoring"): registerJudgement
 * menerima multiplier opsional (dari ScoreMultiplier.js: tier combo + bonus
 * Fever), dan addBonus() untuk skor flat di luar judgement biasa (mis. Perfect
 * Chain bonus pada mekanik spesial).
 */
export class ScoreSystem {
  constructor(values = SCORE_VALUES) {
    this.values = values;
    this.score = 0;
  }

  registerJudgement(judgement, multiplier = 1) {
    const base = this.values[judgement] ?? 0;
    this.score += Math.round(base * multiplier);
  }

  /** Skor bonus flat, tidak melalui tabel judgement (mis. mekanik spesial). */
  addBonus(amount) {
    this.score += Math.round(amount);
  }

  getScore() {
    return this.score;
  }

  reset() {
    this.score = 0;
  }
}
