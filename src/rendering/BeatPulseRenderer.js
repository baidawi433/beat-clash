import { getBeatPhase } from "../core/BPMUtils.js";

/**
 * BeatPulseRenderer — vignette warna di tepi arena yang berdenyut tepat di
 * setiap beat. Ini adalah versi "polish" dari lingkaran test-sync Batch 1,
 * dan sengaja dihitung dari getBeatPhase(songTime, ...) — bukan timer render
 * terpisah — supaya tetap presisi walau FPS naik-turun.
 */
export class BeatPulseRenderer {
  constructor(canvasWidth, canvasHeight) {
    this.w = canvasWidth;
    this.h = canvasHeight;
  }

  draw(ctx, songTime, bpm, offsetSeconds) {
    if (bpm <= 0) return;

    const phase = getBeatPhase(songTime, bpm, offsetSeconds); // 0 tepat di beat, naik ke 1
    const intensity = 1 - phase; // paling kuat tepat di beat, meluruh sebelum beat berikutnya
    if (intensity <= 0) return;

    ctx.save();
    ctx.globalAlpha = 0.25 * intensity;
    const gradient = ctx.createRadialGradient(
      this.w / 2, this.h / 2, this.h * 0.35,
      this.w / 2, this.h / 2, this.h * 0.75
    );
    gradient.addColorStop(0, "rgba(51, 242, 199, 0)");
    gradient.addColorStop(1, "rgba(255, 47, 126, 0.55)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, this.w, this.h);
    ctx.restore();
  }
}
