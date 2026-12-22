const STORAGE_KEY = "beatclash_settings_v1";

const DEFAULT_SETTINGS = {
  audioOffsetMs: 0, // kompensasi latensi output audio (speaker/headphone/bluetooth)
  inputOffsetMs: 0, // kompensasi latensi keyboard/input device
  musicVolume: 0.8,
  sfxVolume: 1.0,
  reducedMotion: false, // Batch 10: matikan/kurangi shake, punch, dan efek berat lain
};

/**
 * SettingsManager — menyimpan pengaturan kalibrasi, volume, dan aksesibilitas.
 * audioOffset dan inputOffset SENGAJA dipisah: yang pertama mengoreksi
 * kapan bunyi sampai ke telinga, yang kedua mengoreksi kapan input
 * pemain terdeteksi. Keduanya tidak boleh dicampur jadi satu angka.
 */
export class SettingsManager {
  constructor() {
    const saved = this._load();
    this.settings = { ...DEFAULT_SETTINGS, ...saved };

    // Batch 10 (accessibility): kalau pemain belum pernah mengatur sendiri,
    // hormati preferensi OS/browser "prefers-reduced-motion" sebagai default.
    if (!("reducedMotion" in saved)) {
      try {
        if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          this.settings.reducedMotion = true;
        }
      } catch (e) {
        // matchMedia tidak tersedia di lingkungan ini -- abaikan, pakai default.
      }
    }
  }

  _load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (e) {
      console.warn("Gagal membaca settings dari localStorage, pakai default.", e);
      return {};
    }
  }

  _save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.settings));
    } catch (e) {
      console.warn("Gagal menyimpan settings ke localStorage.", e);
    }
  }

  getAudioOffsetSeconds() {
    return this.settings.audioOffsetMs / 1000;
  }

  getInputOffsetSeconds() {
    return this.settings.inputOffsetMs / 1000;
  }

  setAudioOffsetMs(ms) {
    this.settings.audioOffsetMs = ms;
    this._save();
  }

  setInputOffsetMs(ms) {
    this.settings.inputOffsetMs = ms;
    this._save();
  }

  getMusicVolume() {
    return this.settings.musicVolume;
  }

  setMusicVolume(value) {
    this.settings.musicVolume = Math.max(0, Math.min(1, value));
    this._save();
  }

  getSFXVolume() {
    return this.settings.sfxVolume;
  }

  setSFXVolume(value) {
    this.settings.sfxVolume = Math.max(0, Math.min(1, value));
    this._save();
  }

  getReducedMotion() {
    return this.settings.reducedMotion;
  }

  setReducedMotion(value) {
    this.settings.reducedMotion = !!value;
    this._save();
  }

  resetToDefault() {
    this.settings = { ...DEFAULT_SETTINGS };
    this._save();
  }
}
