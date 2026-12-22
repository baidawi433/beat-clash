export const PlayerState = Object.freeze({
  IDLE: "idle",
  LEFT: "left",
  DOWN: "down",
  UP: "up",
  RIGHT: "right",
  MISS: "miss",
  HURT: "hurt",
  VICTORY: "victory",
  DEFEAT: "defeat",
});

// Batch 7: "advanced character animation" -- rig prosedural (bukan sprite
// statis lagi). Sudut dalam derajat, konvensi 0 = lurus ke bawah, positif
// berputar searah jarum jam (90 = ke kanan, -90 = ke kiri, 180 = ke atas).
// Ini yang membuat setiap arah hit (LEFT/DOWN/UP/RIGHT) punya pose berbeda.
const POSES = {
  idle: { armL: -20, armR: 20, legL: -10, legR: 10, torsoLean: 0 },
  left: { armL: -95, armR: 15, legL: -10, legR: 10, torsoLean: -10 },
  down: { armL: 55, armR: -55, legL: -22, legR: 22, torsoLean: 8 },
  up: { armL: -150, armR: 150, legL: -8, legR: 8, torsoLean: -6 },
  right: { armL: -15, armR: 95, legL: -10, legR: 10, torsoLean: 10 },
  miss: { armL: 15, armR: -15, legL: 0, legR: 0, torsoLean: 6 },
  hurt: { armL: -55, armR: 55, legL: -6, legR: 6, torsoLean: 18 },
  victory: { armL: -170, armR: 170, legL: -14, legR: 14, torsoLean: -8 },
  defeat: { armL: 70, armR: -70, legL: 14, legR: -14, torsoLean: 28 },
};

/**
 * Player — rig prosedural sederhana (torso + kepala + 2 lengan + 2 kaki
 * digambar sebagai garis), pose ditransisikan halus (lerp) antar state
 * lewat update(dt). Tidak butuh sprite sheet, tapi arsitekturnya (setState
 * -> pose target -> lerp) siap diganti sprite asli kapan saja tanpa ubah
 * pemanggilnya di main.js.
 */
export class Player {
  constructor(x, y, color = "#33f2c7") {
    this.x = x;
    this.y = y;
    this.baseColor = color;
    this.state = PlayerState.IDLE;
    this._stateTimer = 0;
    this.animTime = 0;
    this._pose = { ...POSES.idle };
    this.comboGlow = 0; // Batch 8: 0-3, makin tinggi combo makin terang cahayanya
  }

  /** Batch 8: "combo effects" -- cahaya makin kuat seiring tier combo naik. */
  setComboGlow(tier) {
    this.comboGlow = tier;
  }

  setState(state, holdSeconds = 0.25) {
    this.state = state;
    this._stateTimer = holdSeconds;
  }

  update(dt) {
    this.animTime += dt;
    if (this._stateTimer > 0) {
      this._stateTimer -= dt;
      if (this._stateTimer <= 0 && this.state !== PlayerState.DEFEAT && this.state !== PlayerState.VICTORY) {
        this.state = PlayerState.IDLE;
      }
    }

    const target = POSES[this.state] || POSES.idle;
    const lerpSpeed = Math.min(1, dt * 12); // makin cepat lerp = makin "snappy"
    for (const key of Object.keys(target)) {
      this._pose[key] += (target[key] - this._pose[key]) * lerpSpeed;
    }
  }

  draw(ctx) {
    let color = this.baseColor;
    if (this.state === PlayerState.HURT) color = "#ff2f7e";
    else if (this.state === PlayerState.MISS) color = "#6a6780";
    else if (this.state === PlayerState.DEFEAT) color = "#3a3848";

    const idleBob = this.state === PlayerState.IDLE ? Math.sin(this.animTime * 4) * 4 : 0;
    const pose = this._pose;

    ctx.save();
    ctx.translate(this.x, this.y + idleBob);

    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.shadowColor = color;
    ctx.shadowBlur = 8 + this.comboGlow * 6;

    // Kaki -- SENGAJA di luar rotasi torso, biar kaki tetap "napak".
    this._limb(ctx, 0, 0, pose.legL, 40);
    this._limb(ctx, 0, 0, pose.legR, 40);

    // Torso + lengan + kepala, dirotasi tipis sesuai torsoLean.
    ctx.save();
    ctx.rotate((pose.torsoLean * Math.PI) / 180);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -50);
    ctx.stroke();
    this._limb(ctx, 0, -40, pose.armL, 34);
    this._limb(ctx, 0, -40, pose.armR, 34);
    ctx.beginPath();
    ctx.arc(0, -64, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore();

    ctx.fillStyle = "#8d89a8";
    ctx.font = "12px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("PLAYER", this.x, this.y + 70);
  }

  /** Gambar satu "tulang" dari origin sepanjang length, arah angleDeg (0 = ke bawah). */
  _limb(ctx, originX, originY, angleDeg, length) {
    const rad = (angleDeg * Math.PI) / 180;
    const endX = originX + length * Math.sin(rad);
    const endY = originY + length * Math.cos(rad);
    ctx.beginPath();
    ctx.moveTo(originX, originY);
    ctx.lineTo(endX, endY);
    ctx.stroke();
  }
}
