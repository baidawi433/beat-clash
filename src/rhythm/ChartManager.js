/**
 * ChartManager — memuat chart (peta note) dari file JSON, memvalidasinya
 * (Batch 5: "chart system yang lebih baik"), dan menyediakan data mentah
 * (bpm, offset, daftar note terurut waktu) untuk NoteManager.
 *
 * ChartManager TIDAK menghitung timing gameplay — hanya loader + validator.
 */
const VALID_NOTE_TYPES = ["tap", "hold", "mine"];

export class ChartManager {
  constructor() {
    this.song = null;
    this.bpm = 120;
    this.offset = 0;
    this.notes = [];
  }

  async loadChart(url) {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Gagal memuat chart: ${url} (HTTP ${response.status})`);
    }
    const data = await response.json();
    this._validate(data, url);

    this.song = data.song;
    this.bpm = data.bpm;
    this.offset = data.offset || 0;

    // Beri id unik per note dan urutkan berdasarkan waktu — NoteManager/
    // JudgementManager mengandalkan urutan ini. `duration` hanya relevan
    // untuk note bertipe "hold" (lihat Bagian Batch 5).
    this.notes = data.notes
      .map((n, index) => ({
        id: index,
        time: n.time,
        lane: n.lane,
        type: n.type || "tap",
        duration: n.duration,
      }))
      .sort((a, b) => a.time - b.time);

    return this.notes;
  }

  /** Validasi chart supaya error authoring ketahuan sedini mungkin, dengan pesan jelas. */
  _validate(data, sourceUrl) {
    if (!Array.isArray(data.notes)) {
      throw new Error(`Chart '${sourceUrl}' tidak valid: 'notes' harus berupa array.`);
    }
    if (typeof data.bpm !== "number" || data.bpm <= 0) {
      throw new Error(`Chart '${sourceUrl}' tidak valid: 'bpm' harus angka > 0.`);
    }

    data.notes.forEach((n, i) => {
      if (typeof n.time !== "number" || n.time < 0) {
        throw new Error(`Chart '${sourceUrl}', note #${i}: 'time' harus angka >= 0.`);
      }
      if (![0, 1, 2, 3].includes(n.lane)) {
        throw new Error(`Chart '${sourceUrl}', note #${i}: 'lane' harus salah satu dari 0-3.`);
      }

      const type = n.type || "tap";
      if (!VALID_NOTE_TYPES.includes(type)) {
        throw new Error(
          `Chart '${sourceUrl}', note #${i}: type '${type}' tidak dikenal (harus tap/hold/mine).`
        );
      }
      if (type === "hold" && (typeof n.duration !== "number" || n.duration <= 0)) {
        throw new Error(
          `Chart '${sourceUrl}', note #${i}: note bertipe 'hold' wajib punya 'duration' > 0 (detik).`
        );
      }
    });
  }

  getNotes() { return this.notes; }
  getBPM() { return this.bpm; }
  getOffset() { return this.offset; }
  getSongName() { return this.song; }
}
