const JUDGEMENT_COLORS = {
  PERFECT: "#33f2c7",
  GREAT: "#5da8ff",
  GOOD: "#ffcf4d",
  BAD: "#ff9f43",
  MISS: "#ff2f7e",
};

export function getJudgementColor(judgement) {
  return JUDGEMENT_COLORS[judgement] || "#f3f1fb";
}

/**
 * JudgementUI — menampilkan teks judgement di canvas dan meredup (fade)
 * seiring waktu. Fade timer di sini murni kosmetik (pakai dt render),
 * BUKAN sumber timing gameplay — tidak memengaruhi judgement itu sendiri.
 */
export class JudgementUI {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.text = "";
    this.color = "#f3f1fb";
    this.alpha = 0;
    this.scale = 1;
  }

  show(judgement) {
    this.text = judgement;
    this.color = getJudgementColor(judgement);
    this.alpha = 1;
    this.scale = 1.5; // mulai besar, mengecil ke ukuran normal (Task 32: judgement animation)
  }

  update(dt) {
    if (this.alpha > 0) {
      this.alpha = Math.max(0, this.alpha - dt * 1.5);
    }
    // ease scale kembali ke 1 — efek "pop" singkat tiap judgement muncul
    this.scale += (1 - this.scale) * Math.min(1, dt * 12);
  }

  draw(ctx) {
    if (this.alpha <= 0) return;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.scale(this.scale, this.scale);
    ctx.globalAlpha = this.alpha;
    ctx.fillStyle = this.color;
    ctx.font = "bold 40px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(this.text, 0, 0);
    ctx.restore();
  }
}
