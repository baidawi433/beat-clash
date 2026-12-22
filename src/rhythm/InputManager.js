import { LANE_KEYS } from "./LaneConfig.js";

/**
 * InputManager — menangani tombol A/S/W/D dan Arrow Keys, mengubahnya jadi
 * event { lane, time }. `time` SELALU berasal dari SongClock (lewat
 * getSongTimeFn yang di-inject), bukan Date.now(), dan sudah dikoreksi
 * dengan inputOffset dari SettingsManager.
 *
 * Batch 5: ditambah `onRelease` (keyup) untuk mendukung HOLD NOTES — pemain
 * harus menahan tombol sampai note selesai, jadi kita perlu tahu kapan
 * tombol dilepas, bukan cuma kapan ditekan.
 */
export class InputManager {
  constructor(getSongTimeFn, getInputOffsetSecondsFn = () => 0) {
    this.getSongTime = getSongTimeFn;
    this.getInputOffsetSeconds = getInputOffsetSecondsFn;
    this.onInput = null; // callback({ lane, time }) -- keydown
    this.onRelease = null; // callback({ lane, time }) -- keyup (Batch 5)

    this._handleKeyDown = this._handleKeyDown.bind(this);
    this._handleKeyUp = this._handleKeyUp.bind(this);
  }

  attach() {
    window.addEventListener("keydown", this._handleKeyDown);
    window.addEventListener("keyup", this._handleKeyUp);
  }

  detach() {
    window.removeEventListener("keydown", this._handleKeyDown);
    window.removeEventListener("keyup", this._handleKeyUp);
  }

  _handleKeyDown(event) {
    if (event.repeat) return; // abaikan auto-repeat saat tombol ditahan

    const lane = LANE_KEYS[event.key.toLowerCase()];
    if (lane === undefined) return;

    const time = this.getSongTime() + this.getInputOffsetSeconds();
    if (this.onInput) this.onInput({ lane, time });
  }

  _handleKeyUp(event) {
    const lane = LANE_KEYS[event.key.toLowerCase()];
    if (lane === undefined) return;

    const time = this.getSongTime() + this.getInputOffsetSeconds();
    if (this.onRelease) this.onRelease({ lane, time });
  }
}
