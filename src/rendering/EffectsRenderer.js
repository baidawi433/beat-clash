/**
 * EffectsRenderer — hit effects (Bagian 24 / Batch 7: shockwave + partikel
 * aditif berintensitas sesuai judgement).
 *
 * Batch 10 ("optimization"): partikel & ring TIDAK lagi di-push/filter ke
 * array tiap frame (itu bikin garbage collector kerja keras saat combo
 * tinggi -> bisa nge-drop FPS). Sekarang pakai OBJECT POOL berukuran tetap:
 * slot yang "mati" cuma ditandai `active = false` dan dipakai ulang oleh
 * hit effect berikutnya -- tidak ada alokasi objek baru saat gameplay jalan.
 *
 * Batch 10 ("accessibility"/"optimization" gabungan): setReducedEffects(true)
 * mengecilkan jumlah partikel & mematikan blending "lighter" -- dipakai baik
 * oleh toggle "Reduce Motion" manual maupun oleh PerformanceMonitor kalau
 * FPS jatuh terus-menerus.
 */
const INTENSITY_BY_JUDGEMENT = {
  PERFECT: 1.6,
  GREAT: 1.2,
  GOOD: 0.9,
  BAD: 0.7,
  MISS: 0.5,
};

const PARTICLE_POOL_SIZE = 200;
const RING_POOL_SIZE = 16;

function makeParticle() {
  return { active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 0, color: "#fff", r: 0 };
}
function makeRing() {
  return { active: false, x: 0, y: 0, color: "#fff", radius: 0, maxRadius: 0, life: 0, maxLife: 0 };
}

export class EffectsRenderer {
  constructor() {
    this.particles = Array.from({ length: PARTICLE_POOL_SIZE }, makeParticle);
    this.rings = Array.from({ length: RING_POOL_SIZE }, makeRing);
    this.reducedEffects = false;
  }

  /** Batch 10: dipanggil dari toggle "Reduce Motion" atau PerformanceMonitor. */
  setReducedEffects(reduced) {
    this.reducedEffects = reduced;
  }

  _findInactive(pool) {
    return pool.find((item) => !item.active) || null;
  }

  spawnHitEffect(x, y, color, judgement = "GOOD") {
    const intensity = INTENSITY_BY_JUDGEMENT[judgement] ?? 1.0;
    const countMultiplier = this.reducedEffects ? 0.4 : 1.0;
    const count = Math.round(10 * intensity * countMultiplier);

    for (let i = 0; i < count; i++) {
      const p = this._findInactive(this.particles);
      if (!p) break; // pool penuh -- lebih baik lewati daripada bikin alokasi baru
      const angle = Math.random() * Math.PI * 2;
      const speed = (80 + Math.random() * 160) * intensity;
      const life = 0.3 + Math.random() * 0.25;

      p.active = true;
      p.x = x; p.y = y;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed;
      p.life = life; p.maxLife = life;
      p.color = color;
      p.r = (2 + Math.random() * 3) * intensity;
    }

    const ring = this._findInactive(this.rings);
    if (ring) {
      ring.active = true;
      ring.x = x; ring.y = y; ring.color = color;
      ring.radius = 6;
      ring.maxRadius = 46 * intensity * (this.reducedEffects ? 0.7 : 1);
      ring.life = 0.28; ring.maxLife = 0.28;
    }
  }

  update(dt) {
    for (const p of this.particles) {
      if (!p.active) continue;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.9;
      p.vy *= 0.9;
      p.life -= dt;
      if (p.life <= 0) p.active = false;
    }

    for (const r of this.rings) {
      if (!r.active) continue;
      r.life -= dt;
      if (r.life <= 0) { r.active = false; continue; }
      const progress = 1 - r.life / r.maxLife;
      r.radius = 6 + (r.maxRadius - 6) * progress;
    }
  }

  draw(ctx) {
    ctx.save();
    // "lighter" (aditif) dimatikan saat reduced-effects -- selain lebih murah,
    // efek menyala berlebih juga yang paling mengganggu untuk mata sensitif.
    ctx.globalCompositeOperation = this.reducedEffects ? "source-over" : "lighter";

    for (const r of this.rings) {
      if (!r.active) continue;
      ctx.globalAlpha = Math.max(0, r.life / r.maxLife) * 0.6;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.stroke();
    }

    for (const p of this.particles) {
      if (!p.active) continue;
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}
