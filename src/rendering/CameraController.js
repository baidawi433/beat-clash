import { getBeatPhase } from "../core/BPMUtils.js";

/**
 * CameraController — "koreografi kamera ringan" (Bagian 38 Batch 7).
 * Transformasi diterapkan pada seluruh adegan gameplay (background, lane,
 * note, karakter, efek) lewat begin()/end() — TIDAK memengaruhi HUD, yang
 * sengaja digambar setelah end() supaya angka SCORE/HP tetap stabil dibaca.
 *
 * Semua gerakan di sini kosmetik murni, memakai dt render biasa — bukan
 * bagian dari SongClock/timing gameplay.
 */
export class CameraController {
  constructor(canvasWidth, canvasHeight) {
    this.w = canvasWidth;
    this.h = canvasHeight;
    this.shakeTime = 0;
    this.shakeMagnitude = 0;
    this.punchTime = 0;
    this.punchDuration = 0.12;
    this.punchMagnitude = 0;
    this._time = 0; // akumulasi dt render, khusus animasi dekoratif (Fever pulse)
    this.feverActive = false;
    this.reducedMotion = false; // Batch 10: accessibility -- matikan shake/punch/napas Fever
  }

  /** Batch 10: pemain mengaktifkan "Reduce Motion", atau PerformanceMonitor mendeteksi FPS rendah. */
  setReducedMotion(reduced) {
    this.reducedMotion = reduced;
  }

  /** Batch 8: Fever Mode aktif -> kamera "bernapas" pelan terus-menerus. */
  setFeverActive(active) {
    this.feverActive = active;
  }

  /** Getar singkat -- dipakai saat MISS. */
  shake(magnitude = 6, duration = 0.18) {
    if (this.reducedMotion) return;
    this.shakeTime = duration;
    this.shakeDuration = duration;
    this.shakeMagnitude = magnitude;
  }

  /** "Zoom punch" singkat -- dipakai saat PERFECT / combo milestone. */
  punch(magnitude = 0.025, duration = 0.12) {
    if (this.reducedMotion) return;
    this.punchTime = duration;
    this.punchDuration = duration;
    this.punchMagnitude = magnitude;
  }

  update(dt) {
    this._time += dt;
    if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - dt);
    if (this.punchTime > 0) this.punchTime = Math.max(0, this.punchTime - dt);
  }

  begin(ctx, songTime, bpm, offsetSeconds) {
    ctx.save();

    // Reduce Motion: panggung digambar statis penuh, tanpa transform apa pun.
    if (this.reducedMotion) return;

    const cx = this.w / 2;
    const cy = this.h / 2;

    // Sway horizontal sangat halus mengikuti beat -- panggung terasa "hidup".
    let swayX = 0;
    if (bpm > 0) {
      const phase = getBeatPhase(songTime, bpm, offsetSeconds);
      swayX = Math.sin(phase * Math.PI * 2) * 1.5;
    }

    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeTime > 0) {
      const wane = this.shakeTime / this.shakeDuration;
      shakeX = (Math.random() * 2 - 1) * this.shakeMagnitude * wane;
      shakeY = (Math.random() * 2 - 1) * this.shakeMagnitude * wane;
    }

    let scale = 1;
    if (this.punchTime > 0) {
      const wane = this.punchTime / this.punchDuration;
      scale = 1 + this.punchMagnitude * wane;
    }
    if (this.feverActive) {
      // "Napas" pelan terus-menerus selama Fever, murni dekoratif.
      scale *= 1 + Math.sin(this._time * 6) * 0.01;
    }

    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.translate(-cx + swayX + shakeX, -cy + shakeY);
  }

  end(ctx) {
    ctx.restore();
  }
}
