import { LANE_COLORS, LANE_KEY_LABELS, RECEPTOR_Y, SPAWN_LEAD_TIME } from "../rhythm/LaneConfig.js";

/**
 * NoteRenderer — menggambar note berdasarkan targetTime - songTime.
 *
 * PENTING: posisi note TIDAK PERNAH dihitung dengan `position += speed * delta`.
 * Kalau FPS turun, note tetap ada di posisi yang benar karena posisinya selalu
 * dihitung ulang dari songTime (yang berasal dari SongClock/AudioContext).
 *
 * Batch 5 menambah 2 visual note baru:
 * - "hold": digambar sebagai balok/beam dari kepala sampai ekor, ditambah
 *   kotak kepala seperti tap biasa.
 * - "mine": bentuk bintang berputar warna magenta — sengaja beda jauh dari
 *   tap supaya jelas ini note yang harus DIHINDARI, bukan ditekan.
 */
export class NoteRenderer {
  constructor(laneRenderer, spawnLeadTime = SPAWN_LEAD_TIME) {
    this.laneRenderer = laneRenderer;
    this.spawnLeadTime = spawnLeadTime;
  }

  draw(ctx, visibleNotes, songTime) {
    for (const note of visibleNotes) {
      if (note.type === "hold") this._drawHold(ctx, note, songTime);
      else if (note.type === "mine") this._drawMine(ctx, note, songTime);
      else this._drawTap(ctx, note, songTime);
    }
  }

  _yFor(time, songTime) {
    const timeUntilHit = time - songTime;
    const progress = 1 - timeUntilHit / this.spawnLeadTime; // 0 di spawn, 1 di receptor
    return progress * RECEPTOR_Y;
  }

  _drawTap(ctx, note, songTime) {
    const y = this._yFor(note.time, songTime);
    const x = this.laneRenderer.getLaneCenterX(note.lane);
    const color = LANE_COLORS[note.lane];

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 12;
    ctx.fillRect(-18, -18, 36, 36);
    ctx.restore();

    // Batch 10 (accessibility): huruf tombol digambar TIDAK ikut berputar,
    // supaya tetap terbaca jelas -- bukan cuma mengandalkan warna lane.
    ctx.save();
    ctx.fillStyle = "#0a0a12";
    ctx.font = "bold 14px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(LANE_KEY_LABELS[note.lane] ?? "", x, y);
    ctx.restore();
  }

  _drawHold(ctx, note, songTime) {
    const x = this.laneRenderer.getLaneCenterX(note.lane);
    const color = LANE_COLORS[note.lane];
    const headY = this._yFor(note.time, songTime);
    const tailY = this._yFor(note.time + note.duration, songTime);

    ctx.save();
    ctx.globalAlpha = note.holding ? 1 : 0.85;
    ctx.fillStyle = this._withAlpha(color, 0.35);
    ctx.fillRect(x - 14, Math.min(headY, tailY), 28, Math.abs(tailY - headY));
    ctx.restore();

    this._drawTap(ctx, note, songTime); // kepala hold pakai visual sama seperti tap
  }

  _drawMine(ctx, note, songTime) {
    const x = this.laneRenderer.getLaneCenterX(note.lane);
    const y = this._yFor(note.time, songTime);

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(performance.now() / 300); // berputar terus, jelas beda dari tap yang diam
    ctx.strokeStyle = "#ff2f7e";
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const angle = (Math.PI * 2 * i) / 8;
      const r = i % 2 === 0 ? 20 : 10;
      const px = Math.cos(angle) * r;
      const py = Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }

  _withAlpha(hexColor, alpha) {
    const r = parseInt(hexColor.slice(1, 3), 16);
    const g = parseInt(hexColor.slice(3, 5), 16);
    const b = parseInt(hexColor.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
}
