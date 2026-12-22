export const HEALTH_CONFIG = Object.freeze({
  max: 100,
  // Hit bagus -> rival kehilangan HP (player advantage)
  damageToRival: { PERFECT: 8, GREAT: 6, GOOD: 4, BAD: 2, MISS: 0 },
  // Timing jelek/miss -> player kehilangan HP (rival advantage)
  damageToPlayer: { PERFECT: 0, GREAT: 0, GOOD: 0, BAD: 2, MISS: 10 },
});

// Batch 6: pengganda kerusakan ke player per tingkat kesulitan. HARD tidak
// mengubah judgement window (tetap adil timing-nya) -- yang berubah cuma
// seberapa mahal harga sebuah kesalahan, plus chart-nya sendiri lebih padat.
export const DIFFICULTY_DAMAGE_MULTIPLIER = Object.freeze({
  EASY: 0.5,
  NORMAL: 1.0,
  HARD: 1.75,
});

/**
 * HealthSystem — HP sederhana untuk MVP. Judgement bagus melukai rival,
 * judgement jelek/MISS melukai player. HP <= 0 memicu onDefeat.
 */
export class HealthSystem {
  constructor(config = HEALTH_CONFIG) {
    this.config = config;
    this.playerHP = config.max;
    this.rivalHP = config.max;
    this.onDefeat = null; // callback("PLAYER" | "RIVAL")
    this._defeatTriggered = false;
    this.damageMultiplier = 1.0;
  }

  /** Batch 6: dipanggil saat memilih kesulitan (EASY/NORMAL/HARD). */
  setDamageMultiplier(multiplier) {
    this.damageMultiplier = multiplier;
  }

  registerJudgement(judgement) {
    if (this._defeatTriggered) return;

    const dmgToRival = this.config.damageToRival[judgement] ?? 0;
    const dmgToPlayer = Math.round((this.config.damageToPlayer[judgement] ?? 0) * this.damageMultiplier);

    this.rivalHP = Math.max(0, this.rivalHP - dmgToRival);
    this.playerHP = Math.max(0, this.playerHP - dmgToPlayer);

    if (this.playerHP <= 0) {
      this._defeatTriggered = true;
      if (this.onDefeat) this.onDefeat("PLAYER");
    } else if (this.rivalHP <= 0) {
      this._defeatTriggered = true;
      if (this.onDefeat) this.onDefeat("RIVAL");
    }
  }

  reset() {
    this.playerHP = this.config.max;
    this.rivalHP = this.config.max;
    this._defeatTriggered = false;
    // damageMultiplier SENGAJA tidak direset di sini -- itu milik kesulitan
    // yang sedang aktif, bukan bagian dari "match state" yang dibersihkan
    // tiap restart lagu yang sama.
  }

  /** Batch 8: mekanik spesial (Perfect Chain) memulihkan sedikit HP player. */
  heal(amount) {
    this.playerHP = Math.min(this.config.max, this.playerHP + amount);
  }
}
