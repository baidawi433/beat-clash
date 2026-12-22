const STORAGE_KEY = "beatclash_save_v1";

function calculateRank(accuracy) {
  if (accuracy >= 95) return "S";
  if (accuracy >= 85) return "A";
  if (accuracy >= 70) return "B";
  if (accuracy >= 50) return "C";
  return "D";
}

const RANK_ORDER = ["D", "C", "B", "A", "S"];

/**
 * SaveManager — persist rekor per (lagu, kesulitan) ke localStorage, dan
 * menentukan apa yang sudah/belum terbuka (Bagian 38 Batch 9: "save system",
 * "progression", "unlocks").
 *
 * Desain sengaja TIDAK menyimpan flag "unlocked" terpisah -- status terbuka
 * selalu DIHITUNG dari rekor "cleared" yang sudah ada, supaya tidak pernah
 * ada dua sumber kebenaran yang bisa tidak sinkron satu sama lain.
 */
export class SaveManager {
  constructor() {
    this.data = this._load();
  }

  _load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      return parsed && parsed.songs ? parsed : { songs: {} };
    } catch (e) {
      console.warn("Gagal membaca save data, mulai dari kosong.", e);
      return { songs: {} };
    }
  }

  _save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch (e) {
      console.warn("Gagal menyimpan save data.", e);
    }
  }

  _getEntry(songId, difficultyKey) {
    if (!this.data.songs[songId]) this.data.songs[songId] = {};
    if (!this.data.songs[songId][difficultyKey]) {
      this.data.songs[songId][difficultyKey] = {
        bestScore: 0,
        bestAccuracy: 0,
        bestRank: null,
        cleared: false,
        plays: 0,
      };
    }
    return this.data.songs[songId][difficultyKey];
  }

  /** Dipanggil sekali tiap satu ronde selesai (lihat Task 87 di main.js). */
  recordResult(songId, difficultyKey, { score, accuracy, outcome }) {
    const entry = this._getEntry(songId, difficultyKey);
    entry.plays++;

    if (score > entry.bestScore) entry.bestScore = score;
    if (accuracy > entry.bestAccuracy) entry.bestAccuracy = accuracy;

    const rank = calculateRank(accuracy);
    if (!entry.bestRank || RANK_ORDER.indexOf(rank) > RANK_ORDER.indexOf(entry.bestRank)) {
      entry.bestRank = rank;
    }
    if (outcome === "PLAYER VICTORY") entry.cleared = true;

    this._save();
    return entry;
  }

  getBest(songId, difficultyKey) {
    return this.data.songs[songId]?.[difficultyKey] || null;
  }

  isCleared(songId, difficultyKey) {
    return this.data.songs[songId]?.[difficultyKey]?.cleared === true;
  }

  /**
   * Progresi lagu: lagu pertama di SONG_LIBRARY selalu terbuka; lagu
   * berikutnya terbuka setelah lagu SEBELUMNYA di-clear (VICTORY) minimal
   * di kesulitan NORMAL.
   */
  isSongUnlocked(songId, songLibrary) {
    const index = songLibrary.findIndex((s) => s.id === songId);
    if (index <= 0) return true;
    const previousSong = songLibrary[index - 1];
    return this.isCleared(previousSong.id, "NORMAL");
  }

  /** Progresi kesulitan: EASY/NORMAL selalu terbuka; HARD terbuka setelah NORMAL lagu itu sendiri di-clear. */
  isDifficultyUnlocked(songId, difficultyKey) {
    if (difficultyKey !== "HARD") return true;
    return this.isCleared(songId, "NORMAL");
  }

  resetAll() {
    this.data = { songs: {} };
    this._save();
  }
}
