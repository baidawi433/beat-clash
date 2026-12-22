/**
 * ComboSystem — PERFECT/GREAT/GOOD/BAD menambah combo, MISS mereset ke 0.
 * Menyimpan currentCombo dan maxCombo (Bagian 18 master prompt).
 */
export class ComboSystem {
  constructor() {
    this.currentCombo = 0;
    this.maxCombo = 0;
  }

  registerJudgement(judgement) {
    if (judgement === "MISS") {
      this.currentCombo = 0;
      return;
    }
    this.currentCombo++;
    if (this.currentCombo > this.maxCombo) {
      this.maxCombo = this.currentCombo;
    }
  }

  reset() {
    this.currentCombo = 0;
    this.maxCombo = 0;
  }
}
