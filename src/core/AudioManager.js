import { SongClock } from "./SongClock.js";

// Jeda kecil sebelum sebuah source dijadwalkan main, supaya browser
// punya waktu menyiapkan scheduling secara presisi (menghindari klik/telat).
const SCHEDULE_LOOKAHEAD = 0.05;

/**
 * AudioManager — memegang AudioContext, bus mixing (master/music/sfx/ui),
 * loading & playback musik, serta playback SFX.
 *
 * AudioManager TIDAK menyimpan waktu lagu sendiri — itu tanggung jawab
 * SongClock. AudioManager hanya menjadwalkan AudioBufferSourceNode supaya
 * persis sinkron dengan SongClock.
 */
export class AudioManager {
  constructor() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    this.audioContext = new AudioContextClass();

    // Audio bus: Master -> Music / SFX / UI
    this.masterGain = this.audioContext.createGain();
    this.musicGain = this.audioContext.createGain();
    this.sfxGain = this.audioContext.createGain();
    this.uiGain = this.audioContext.createGain();

    this.musicGain.connect(this.masterGain);
    this.sfxGain.connect(this.masterGain);
    this.uiGain.connect(this.masterGain);
    this.masterGain.connect(this.audioContext.destination);

    this.songClock = new SongClock(this.audioContext);

    this.musicBuffer = null;
    this.musicDuration = 0;
    this._musicSource = null;

    this.sfxBuffers = new Map();

    // audioOffset dipakai untuk mengoreksi songTime yang dipakai gameplay,
    // untuk kompensasi latensi output audio device (lihat SettingsManager).
    this.audioOffsetSeconds = 0;
  }

  /** Wajib dipanggil setelah user melakukan interaksi (klik/keypress) pertama. */
  async unlock() {
    if (this.audioContext.state === "suspended") {
      await this.audioContext.resume();
    }
  }

  getAudioContext() {
    return this.audioContext;
  }

  getContextState() {
    return this.audioContext.state;
  }

  // ---------------- LOADING ----------------

  /** Load musik dari URL dan decode ke AudioBuffer. */
  async loadMusic(url) {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Gagal memuat musik: ${url} (HTTP ${response.status})`);
    }
    const arrayBuffer = await response.arrayBuffer();
    this.musicBuffer = await this.audioContext.decodeAudioData(arrayBuffer);
    this.musicDuration = this.musicBuffer.duration;
    return this.musicBuffer;
  }

  /**
   * Fallback ketika belum ada file musik asli: buat buffer nada sintetis
   * yang berbunyi "tick" tepat di tiap beat sesuai BPM. Berguna untuk
   * mengetes SongClock/sinkronisasi (Task 10) tanpa asset audio.
   */
  createTestTone(bpm = 120, durationSeconds = 30) {
    const sampleRate = this.audioContext.sampleRate;
    const totalSamples = Math.floor(durationSeconds * sampleRate);
    const buffer = this.audioContext.createBuffer(1, totalSamples, sampleRate);
    const data = buffer.getChannelData(0);

    const beatDuration = 60 / bpm;
    const tickLengthSamples = Math.floor(0.03 * sampleRate); // klik pendek 30ms

    for (let beatTime = 0; beatTime < durationSeconds; beatTime += beatDuration) {
      const startSample = Math.floor(beatTime * sampleRate);
      for (let i = 0; i < tickLengthSamples; i++) {
        const idx = startSample + i;
        if (idx >= totalSamples) break;
        // envelope decay sederhana supaya tidak klik kasar
        const envelope = 1 - i / tickLengthSamples;
        data[idx] = Math.sin(2 * Math.PI * 880 * (i / sampleRate)) * envelope * 0.5;
      }
    }

    this.musicBuffer = buffer;
    this.musicDuration = durationSeconds;
    return buffer;
  }

  async loadSFX(name, url) {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Gagal memuat SFX '${name}': ${url} (HTTP ${response.status})`);
    }
    const arrayBuffer = await response.arrayBuffer();
    const buffer = await this.audioContext.decodeAudioData(arrayBuffer);
    this.sfxBuffers.set(name, buffer);
    return buffer;
  }

  // ---------------- PLAYBACK MUSIK ----------------

  playMusic() {
    if (!this.musicBuffer) {
      throw new Error("Belum ada musik yang di-load. Panggil loadMusic() atau createTestTone() dulu.");
    }
    this._stopCurrentSource();

    const startAt = this.audioContext.currentTime + SCHEDULE_LOOKAHEAD;
    const source = this.audioContext.createBufferSource();
    source.buffer = this.musicBuffer;
    source.connect(this.musicGain);
    source.start(startAt, 0);

    this._musicSource = source;
    this.songClock.startAt(startAt, 0);
  }

  pauseMusic() {
    if (!this.songClock.isRunning()) return;
    const pausedSongTime = this.songClock.getCurrentTime();
    this._stopCurrentSource();
    this.songClock.pause();
    this._pausedOffset = pausedSongTime;
  }

  resumeMusic() {
    if (this.songClock.isRunning() || !this.musicBuffer) return;
    const offset = this._pausedOffset || 0;
    const startAt = this.audioContext.currentTime + SCHEDULE_LOOKAHEAD;

    const source = this.audioContext.createBufferSource();
    source.buffer = this.musicBuffer;
    source.connect(this.musicGain);
    source.start(startAt, offset);

    this._musicSource = source;
    this.songClock.startAt(startAt, offset);
  }

  stopMusic() {
    this._stopCurrentSource();
    this.songClock.restart();
    this._pausedOffset = 0;
  }

  seekMusic(timeSeconds) {
    if (!this.musicBuffer) return;
    this._stopCurrentSource();

    const clamped = Math.max(0, Math.min(timeSeconds, this.musicDuration));
    const startAt = this.audioContext.currentTime + SCHEDULE_LOOKAHEAD;

    const source = this.audioContext.createBufferSource();
    source.buffer = this.musicBuffer;
    source.connect(this.musicGain);
    source.start(startAt, clamped);

    this._musicSource = source;
    this.songClock.startAt(startAt, clamped);
  }

  _stopCurrentSource() {
    if (this._musicSource) {
      try {
        this._musicSource.stop();
      } catch (e) {
        // sudah berhenti sebelumnya, aman diabaikan
      }
      this._musicSource.disconnect();
      this._musicSource = null;
    }
  }

  /** songTime yang sudah dikoreksi audioOffset — inilah yang dipakai gameplay/judgement. */
  getSongTime() {
    return this.songClock.getCurrentTime() + this.audioOffsetSeconds;
  }

  getDuration() {
    return this.musicDuration;
  }

  setAudioOffset(seconds) {
    this.audioOffsetSeconds = seconds;
  }

  // ---------------- SFX ----------------

  playSFX(name) {
    const buffer = this.sfxBuffers.get(name);
    if (!buffer) {
      console.warn(`SFX '${name}' belum di-load.`);
      return;
    }
    const source = this.audioContext.createBufferSource();
    source.buffer = buffer;
    source.connect(this.sfxGain);
    source.start(this.audioContext.currentTime);
  }

  // ---------------- VOLUME ----------------

  setMasterVolume(value) {
    this.masterGain.gain.value = value;
  }

  setMusicVolume(value) {
    this.musicGain.gain.value = value;
  }

  setSFXVolume(value) {
    this.sfxGain.gain.value = value;
  }

  setUIVolume(value) {
    this.uiGain.gain.value = value;
  }
}
