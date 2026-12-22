import { LANE_COUNT, LANE_COLORS, LANE_NAMES, RECEPTOR_Y } from "../rhythm/LaneConfig.js";

/**
 * LaneRenderer — menggambar 4 lane vertikal beserta receptor (target
 * lingkaran tempat note harus ditekan) dan efek glow singkat saat lane
 * ditekan pemain.
 */
export class LaneRenderer {
  constructor(canvasWidth) {
    this.canvasWidth = canvasWidth;
    this.laneWidth = 140;
    this.gap = 20;

    const totalWidth = LANE_COUNT * this.laneWidth + (LANE_COUNT - 1) * this.gap;
    this.startX = (canvasWidth - totalWidth) / 2;

    // Timer glow per lane (1 = baru ditekan, meluruh ke 0)
    this._laneGlow = new Array(LANE_COUNT).fill(0);
  }

  getLaneCenterX(lane) {
    return this.startX + lane * (this.laneWidth + this.gap) + this.laneWidth / 2;
  }

  flashLane(lane) {
    this._laneGlow[lane] = 1;
  }

  /** @param {number} dt - delta waktu render (detik), HANYA untuk animasi glow, bukan timing gameplay */
  update(dt) {
    for (let i = 0; i < LANE_COUNT; i++) {
      this._laneGlow[i] = Math.max(0, this._laneGlow[i] - dt * 4);
    }
  }

  draw(ctx, canvasHeight) {
    for (let lane = 0; lane < LANE_COUNT; lane++) {
      const cx = this.getLaneCenterX(lane);
      const color = LANE_COLORS[lane];

      // Track lane (samar)
      ctx.fillStyle = "rgba(255, 255, 255, 0.03)";
      ctx.fillRect(cx - this.laneWidth / 2, 0, this.laneWidth, canvasHeight);

      // Glow saat lane baru saja ditekan
      if (this._laneGlow[lane] > 0) {
        ctx.fillStyle = this._withAlpha(color, 0.15 * this._laneGlow[lane]);
        ctx.fillRect(cx - this.laneWidth / 2, 0, this.laneWidth, canvasHeight);
      }

      // Receptor
      ctx.beginPath();
      ctx.arc(cx, RECEPTOR_Y, 32, 0, Math.PI * 2);
      ctx.strokeStyle = color;
      ctx.lineWidth = 4;
      ctx.stroke();

      // Label nama lane
      ctx.fillStyle = color;
      ctx.font = "12px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(LANE_NAMES[lane], cx, RECEPTOR_Y + 55);
    }
  }

  _withAlpha(hexColor, alpha) {
    const r = parseInt(hexColor.slice(1, 3), 16);
    const g = parseInt(hexColor.slice(3, 5), 16);
    const b = parseInt(hexColor.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
}
