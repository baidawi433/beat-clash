/**
 * ScoreMultiplier — "advanced scoring" (Bagian 38 Batch 8): skor tidak lagi
 * flat per judgement, tapi dikalikan tier combo saat ini, ditambah bonus
 * kalau Fever Mode sedang aktif.
 */
export const COMBO_MULTIPLIER_TIERS = Object.freeze([
  { minCombo: 200, multiplier: 2.0 },
  { minCombo: 100, multiplier: 1.5 },
  { minCombo: 50, multiplier: 1.2 },
  { minCombo: 0, multiplier: 1.0 },
]);

export const FEVER_BONUS_MULTIPLIER = 1.0;

export function getComboMultiplier(combo) {
  for (const tier of COMBO_MULTIPLIER_TIERS) {
    if (combo >= tier.minCombo) return tier.multiplier;
  }
  return 1.0;
}

export function getTotalMultiplier(combo, feverActive) {
  const base = getComboMultiplier(combo);
  return feverActive ? base + FEVER_BONUS_MULTIPLIER : base;
}
