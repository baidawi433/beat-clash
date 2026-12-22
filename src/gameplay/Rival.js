export const RivalState = Object.freeze({
  IDLE: "idle",
  HURT: "hurt",
  TAUNT: "taunt",
  VICTORY: "victory",
  DEFEAT: "defeat",
});

// Batch 7: rig prosedural yang sama seperti Player (lihat komentar di
// Player.js untuk konvensi sudut). Rival digambar dengan ctx.scale(-1,1)
// supaya "menghadap" ke arena -- sudut yang sama otomatis ter-mirror.
const POSES = {
  idle: { armL: -20, armR: 20, legL: -10, legR: 10, torsoLean: 0 },
  hurt: { armL: -60, armR: 60, legL: -6, legR: 6, torsoLean: -16 },
  taunt: { armL: -100, armR: 100, legL: -16, legR: 16, torsoLean: 10 },
  victory: { armL: -170, armR: 170, legL: -14, legR: 14, torsoLean: -8 },
  defeat: { armL: 70, armR: -70, legL: 14, legR: -14, torsoLean: 28 },
};

/**
 * Rival — MVP tidak butuh AI kompleks, tapi visualnya sekarang pakai rig
 * prosedural yang sama dengan Player supaya konsisten (lihat Bagian 21/27).
 * State hanya bereaksi terhadap hasil judgement pemain, diatur dari main.js.
 */
export class Rival {
  constructor(x, y, color = "#ff2f7e") {
    this.x = x;
    this.y = y;
    this.baseColor = color;
    this.state = RivalState.IDLE;
    this._stateTimer = 0;
    this.animTime = 0;
    this._pose = { ...POSES.idle };
  }

  setState(state, holdSeconds = 0.25) {
    this.state = state;
    this._stateTimer = holdSeconds;
  }

  update(dt) {
    this.animTime += dt;
    if (this._stateTimer > 0) {
      this._stateTimer -= dt;
      if (this._stateTimer <= 0 && this.state !== RivalState.DEFEAT && this.state !== RivalState.VICTORY) {
        this.state = RivalState.IDLE;
      }
    }

    const target = POSES[this.state] || POSES.idle;
    const lerpSpeed = Math.min(1, dt * 12);
    for (const key of Object.keys(target)) {
      this._pose[key] += (target[key] - this._pose[key]) * lerpSpeed;
    }
  }

  draw(ctx) {
    let color = this.baseColor;
    if (this.state === RivalState.HURT) color = "#33f2c7";
    else if (this.state === RivalState.DEFEAT) color = "#3a3848";

    const idleBob = this.state === RivalState.IDLE ? Math.sin(this.animTime * 4 + 1) * 4 : 0;
    const pose = this._pose;

    ctx.save();
    ctx.translate(this.x, this.y + idleBob);
    ctx.scale(-1, 1); // "menghadap" ke arena

    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.shadowColor = color;
    ctx.shadowBlur = 8;

    this._limb(ctx, 0, 0, pose.legL, 40);
    this._limb(ctx, 0, 0, pose.legR, 40);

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
    ctx.fillText("RIVAL", this.x, this.y + 70);
  }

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
