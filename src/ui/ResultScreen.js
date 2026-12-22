/**
 * ResultScreen — mengisi dan menampilkan overlay DOM #result-overlay
 * (Bagian 25: FINAL SCORE, ACCURACY, MAX COMBO, breakdown judgement, RANK).
 * Batch 9: tambah badge "REKOR BARU!" saat skor akhir memecahkan rekor
 * sebelumnya untuk kombinasi lagu+kesulitan itu (lihat SaveManager).
 */
export class ResultScreen {
  constructor(rootElement) {
    this.root = rootElement;
    this.fields = {
      outcome: rootElement.querySelector("#result-outcome"),
      score: rootElement.querySelector("#result-score"),
      accuracy: rootElement.querySelector("#result-accuracy"),
      maxCombo: rootElement.querySelector("#result-maxcombo"),
      perfect: rootElement.querySelector("#result-perfect"),
      great: rootElement.querySelector("#result-great"),
      good: rootElement.querySelector("#result-good"),
      bad: rootElement.querySelector("#result-bad"),
      miss: rootElement.querySelector("#result-miss"),
      rank: rootElement.querySelector("#result-rank"),
      newBest: rootElement.querySelector("#result-new-best"),
    };
  }

  static calculateRank(accuracy) {
    if (accuracy >= 95) return "S";
    if (accuracy >= 85) return "A";
    if (accuracy >= 70) return "B";
    if (accuracy >= 50) return "C";
    return "D";
  }

  show({ outcome, score, accuracy, maxCombo, counts, isNewBest = false }) {
    const rank = ResultScreen.calculateRank(accuracy);

    this.fields.outcome.textContent = outcome;
    this.fields.score.textContent = String(score);
    this.fields.accuracy.textContent = `${accuracy.toFixed(2)}%`;
    this.fields.maxCombo.textContent = String(maxCombo);
    this.fields.perfect.textContent = String(counts.PERFECT);
    this.fields.great.textContent = String(counts.GREAT);
    this.fields.good.textContent = String(counts.GOOD);
    this.fields.bad.textContent = String(counts.BAD);
    this.fields.miss.textContent = String(counts.MISS);
    this.fields.rank.textContent = rank;
    this.fields.newBest.classList.toggle("hidden", !isNewBest);

    this.root.classList.remove("hidden");
  }

  hide() {
    this.root.classList.add("hidden");
  }
}
