export const GameState = Object.freeze({
  LOADING: "LOADING",
  READY: "READY",
  PLAYING: "PLAYING",
  PAUSED: "PAUSED",
  FINISHED: "FINISHED",
  RESULT: "RESULT",
});

/**
 * GameManager — mengatur state game secara keseluruhan (bukan timing musik,
 * itu tanggung jawab SongClock). GameManager memanggil AudioManager untuk
 * mulai/pause/resume/stop musik mengikuti perubahan state.
 */
export class GameManager {
  constructor(audioManager) {
    this.audioManager = audioManager;
    this.state = GameState.LOADING;
    this._listeners = [];
  }

  onStateChange(callback) {
    this._listeners.push(callback);
  }

  _setState(newState) {
    const previous = this.state;
    this.state = newState;
    this._listeners.forEach((cb) => cb(newState, previous));
  }

  /** Dipanggil setelah musik/chart selesai di-load dan siap dimainkan. */
  markReady() {
    if (this.state !== GameState.LOADING) return;
    this._setState(GameState.READY);
  }

  start() {
    if (this.state !== GameState.READY) {
      console.warn(`GameManager.start() diabaikan, state saat ini: ${this.state}`);
      return;
    }
    this.audioManager.playMusic();
    this._setState(GameState.PLAYING);
  }

  pause() {
    if (this.state !== GameState.PLAYING) return;
    this.audioManager.pauseMusic();
    this._setState(GameState.PAUSED);
  }

  resume() {
    if (this.state !== GameState.PAUSED) return;
    this.audioManager.resumeMusic();
    this._setState(GameState.PLAYING);
  }

  restart() {
    this.audioManager.stopMusic();
    this._setState(GameState.READY);
  }

  /** Dipanggil ketika lagu mencapai akhir (dicek oleh main loop lewat songTime >= duration). */
  finishSong() {
    if (this.state !== GameState.PLAYING) return;
    this.audioManager.stopMusic();
    this._setState(GameState.FINISHED);
  }

  showResult() {
    if (this.state !== GameState.FINISHED) return;
    this._setState(GameState.RESULT);
  }

  isPlaying() {
    return this.state === GameState.PLAYING;
  }
}
