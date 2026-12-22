/**
 * BackgroundRenderer — latar "dark music stage" dengan 2 layer parallax
 * (Batch 7: "advanced background"):
 *   1. Skyline siluet jauh, bergeser sangat pelan (kedalaman/depth)
 *   2. Partikel melayang (layer dekat, kecepatan lebih terasa)
 * Animasi ini murni dekoratif (dt render biasa), tidak terikat SongClock.
 */
export class BackgroundRenderer {
  constructor(canvasWidth, canvasHeight) {
    this.w = canvasWidth;
    this.h = canvasHeight;
    this.particles = Array.from({ length: 40 }, () => this._spawnParticle());
    this.skylineOffset = 0;
    this.skyline = this._buildSkyline();
    this.time = 0; // Batch 8: dipakai untuk denyut tint Fever
    this.feverActive = false;
    this.reducedMotion = false; // Batch 10: accessibility -- bekukan parallax & pulsa Fever
  }

  /** Batch 8: Fever Mode aktif -> panggung "bersinar" emas berdenyut pelan. */
  setFeverActive(active) {
    this.feverActive = active;
  }

  /** Batch 10: pemain mengaktifkan "Reduce Motion", atau PerformanceMonitor mendeteksi FPS rendah. */
  setReducedMotion(reduced) {
    this.reducedMotion = reduced;
  }

  _spawnParticle() {
    return {
      x: Math.random() * this.w,
      y: Math.random() * this.h,
      r: 0.6 + Math.random() * 1.8,
      speed: 6 + Math.random() * 14,
      alpha: 0.15 + Math.random() * 0.35,
    };
  }

  _buildSkyline() {
    const bars = [];
    let x = 0;
    while (x < this.w * 2) {
      // *2 lebar supaya bisa di-loop mulus saat digeser (wrap-around)
      const width = 40 + Math.random() * 70;
      const height = 60 + Math.random() * 180;
      bars.push({ x, width, height });
      x += width + 6;
    }
    return bars;
  }

  update(dt) {
    this.time += dt;
    if (this.reducedMotion) return; // parallax & partikel dibekukan total

    for (const p of this.particles) {
      p.y -= p.speed * dt;
      if (p.y < -10) {
        p.y = this.h + 10;
        p.x = Math.random() * this.w;
      }
    }

    // Skyline bergeser sangat pelan ke kiri, wrap-around supaya terlihat tanpa batas.
    this.skylineOffset -= dt * 4;
    const loopWidth = this.w * 2;
    if (this.skylineOffset <= -loopWidth) this.skylineOffset += loopWidth;
  }

  draw(ctx) {
    const gradient = ctx.createLinearGradient(0, 0, 0, this.h);
    gradient.addColorStop(0, "#14101f");
    gradient.addColorStop(1, "#05040a");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, this.w, this.h);

    // Layer 1: skyline siluet (jauh, gelap, kontras rendah)
    ctx.save();
    ctx.fillStyle = "rgba(93, 168, 255, 0.06)";
    for (const bar of this.skyline) {
      const x = bar.x + this.skylineOffset;
      if (x + bar.width < 0 || x > this.w) continue;
      ctx.fillRect(x, this.h - bar.height, bar.width, bar.height);
    }
    ctx.restore();

    // Layer 2: partikel melayang (dekat, lebih terang & cepat)
    ctx.save();
    ctx.fillStyle = "#c9c6e8";
    for (const p of this.particles) {
      ctx.globalAlpha = p.alpha;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Batch 8: tint emas berdenyut pelan selama Fever Mode aktif.
    // Batch 10: saat Reduce Motion, tint tetap tampil (info Fever penting)
    // tapi TANPA denyut sinusoidal -- statis di opasitas tetap.
    if (this.feverActive) {
      const pulse = this.reducedMotion ? 0.14 : 0.12 + Math.sin(this.time * 6) * 0.04;
      const glow = ctx.createRadialGradient(this.w / 2, this.h / 2, 0, this.w / 2, this.h / 2, this.w * 0.7);
      glow.addColorStop(0, `rgba(255, 207, 77, ${pulse})`);
      glow.addColorStop(1, "rgba(255, 207, 77, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, this.w, this.h);
    }
  }
}
