/**
 * ComboFlash — teks besar yang muncul sebentar lalu memudar. Dipakai untuk
 * milestone combo ("COMBO x10!") dan, sejak Batch 8, juga untuk pesan
 * mekanik spesial lain (mis. "PERFECT CHAIN x15!") lewat showCustom().
 */
export class ComboFlash {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.text = "";
    this.color = "#ffcf4d";
    this.alpha = 0;
    this.scale = 1;
  }

  show(combo) {
    this.text = `COMBO x${combo}!`;
    this.color = "#ffcf4d";
    this.alpha = 1;
    this.scale = 1.7;
  }

  /** Batch 8: pesan custom (warna & teks bebas) untuk mekanik spesial lain. */
  showCustom(text, color = "#ffcf4d") {
    this.text = text;
    this.color = color;
    this.alpha = 1;
    this.scale = 1.7;
  }

  update(dt) {
    if (this.alpha > 0) {
      this.alpha = Math.max(0, this.alpha - dt * 1.2);
      this.scale += (1 - this.scale) * Math.min(1, dt * 8);
    }
  }

  draw(ctx) {
    if (this.alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = this.alpha;
    ctx.translate(this.x, this.y);
    ctx.scale(this.scale, this.scale);
    ctx.fillStyle = this.color;
    ctx.shadowColor = this.color;
    ctx.shadowBlur = 18;
    ctx.font = "bold 32px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(this.text, 0, 0);
    ctx.restore();
  }
}
