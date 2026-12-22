/**
 * HUD — menggambar SCORE, COMBO, ACCURACY, HP bar player/rival (Bagian 25).
 * Batch 8: tambah gauge FEVER dan indikator multiplier skor aktif.
 * Data di-push tiap frame lewat update(), HUD sendiri tidak menyimpan
 * logika gameplay apa pun.
 */
export class HUD {
  constructor(canvasWidth) {
    this.canvasWidth = canvasWidth;
    this.data = {
      score: 0, combo: 0, accuracy: 100, playerHP: 100, rivalHP: 100,
      feverPercent: 0, feverActive: false, multiplier: 1,
    };
  }

  update(data) {
    Object.assign(this.data, data);
  }

  draw(ctx) {
    const { score, combo, accuracy, playerHP, rivalHP, feverPercent, feverActive, multiplier } = this.data;

    ctx.save();
    ctx.textBaseline = "top";
    ctx.font = "bold 22px sans-serif";
    ctx.fillStyle = "#f3f1fb";
    ctx.textAlign = "left";
    const multiplierText = multiplier > 1 ? `  x${multiplier.toFixed(1)}` : "";
    ctx.fillText(`SCORE: ${score}`, 24, 20);
    ctx.fillStyle = "#ffcf4d";
    ctx.font = "bold 16px sans-serif";
    ctx.fillText(multiplierText, 24 + ctx.measureText(`SCORE: ${score}`).width, 24);

    ctx.font = "bold 22px sans-serif";
    ctx.fillStyle = "#ffcf4d";
    ctx.fillText(`COMBO: ${combo}`, 24, 50);

    ctx.fillStyle = "#f3f1fb";
    ctx.textAlign = "right";
    ctx.fillText(`ACCURACY: ${accuracy.toFixed(2)}%`, this.canvasWidth - 24, 20);
    ctx.restore();

    this._drawHealthBar(ctx, 24, 88, 300, 16, playerHP, "#33f2c7", "PLAYER");
    this._drawHealthBar(ctx, this.canvasWidth - 324, 88, 300, 16, rivalHP, "#ff2f7e", "RIVAL");
    this._drawFeverGauge(ctx, this.canvasWidth / 2 - 130, 88, 260, 14, feverPercent, feverActive);
  }

  _drawHealthBar(ctx, x, y, w, h, hp, color, label) {
    ctx.save();
    ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
    ctx.fillRect(x, y, w, h);

    const pct = Math.max(0, Math.min(1, hp / 100));
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w * pct, h);

    ctx.strokeStyle = "rgba(255, 255, 255, 0.3)";
    ctx.strokeRect(x, y, w, h);

    ctx.fillStyle = "#f3f1fb";
    ctx.font = "11px sans-serif";
    ctx.textAlign = label === "PLAYER" ? "left" : "right";
    ctx.fillText(label, label === "PLAYER" ? x : x + w, y - 14);
    ctx.restore();
  }

  /** Batch 8: gauge Fever di tengah HUD -- penuh keemasan saat aktif. */
  _drawFeverGauge(ctx, x, y, w, h, percent, active) {
    ctx.save();
    ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
    ctx.fillRect(x, y, w, h);

    const pct = active ? 1 : Math.max(0, Math.min(1, percent / 100));
    ctx.fillStyle = active ? "#ffcf4d" : "#5da8ff";
    ctx.fillRect(x, y, w * pct, h);

    ctx.strokeStyle = "rgba(255, 255, 255, 0.3)";
    ctx.strokeRect(x, y, w, h);

    ctx.fillStyle = active ? "#ffcf4d" : "#8d89a8";
    ctx.font = active ? "bold 12px sans-serif" : "11px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(active ? "FEVER!" : "FEVER", x + w / 2, y - 15);
    ctx.restore();
  }
}
