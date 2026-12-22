/**
 * SongClock — sumber waktu utama rhythm engine.
 *
 * Tidak pernah memakai setInterval / setTimeout / requestAnimationFrame /
 * Date.now() sebagai sumber waktu. Semua waktu dibaca langsung dari
 * AudioContext.currentTime, yang merupakan clock berbasis hardware audio
 * dan tidak terpengaruh oleh drop frame rendering.
 */
export class SongClock {
  constructor(audioContext) {
    this.audioContext = audioContext;

    // songTime = elapsedBeforeRun + (context.currentTime - runStartedAtContextTime)
    this._runStartedAtContextTime = 0;
    this._elapsedBeforeRun = 0;
    this._running = false;
  }

  /**
   * Mulai/lanjutkan clock, disinkronkan ke titik waktu context tertentu.
   * Dipakai AudioManager supaya SongClock start TEPAT bersamaan dengan
   * AudioBufferSourceNode.start(contextStartTime).
   *
   * @param {number} contextStartTime - audioContext.currentTime saat playback mulai/lanjut
   * @param {number} songOffsetSeconds - posisi lagu (detik) di titik itu (0 = dari awal)
   */
  startAt(contextStartTime, songOffsetSeconds = 0) {
    this._runStartedAtContextTime = contextStartTime;
    this._elapsedBeforeRun = songOffsetSeconds;
    this._running = true;
  }

  /** Hentikan clock sementara. songTime berhenti di posisi terakhir. */
  pause() {
    if (!this._running) return;
    this._elapsedBeforeRun = this.getCurrentTime();
    this._running = false;
  }

  /** Reset clock total ke 0 dan berhenti. */
  restart() {
    this._elapsedBeforeRun = 0;
    this._runStartedAtContextTime = this.audioContext.currentTime;
    this._running = false;
  }

  /** Loncat ke posisi waktu tertentu tanpa mengubah status running. */
  seek(songTimeSeconds) {
    this._elapsedBeforeRun = songTimeSeconds;
    this._runStartedAtContextTime = this.audioContext.currentTime;
  }

  /** Posisi lagu saat ini, dalam detik. Sumber kebenaran untuk semua timing. */
  getCurrentTime() {
    if (!this._running) return this._elapsedBeforeRun;
    return this._elapsedBeforeRun + (this.audioContext.currentTime - this._runStartedAtContextTime);
  }

  isRunning() {
    return this._running;
  }
}
