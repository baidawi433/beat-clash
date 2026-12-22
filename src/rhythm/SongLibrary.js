/**
 * SongLibrary — daftar lagu yang tersedia (Batch 6: multiple songs).
 * Tiap lagu punya musik + 3 chart berbeda kepadatan (EASY/NORMAL/HARD).
 * Kalau file musik tidak ada, AudioManager otomatis pakai test tone
 * (lihat main.js) — jadi menambah lagu baru cukup menambah entri di sini
 * dan chart JSON-nya, tidak perlu file musik asli untuk mulai authoring.
 */
export const SONG_LIBRARY = [
  {
    id: "first_pulse",
    title: "First Pulse",
    musicUrl: "assets/audio/music/first_pulse.mp3",
    difficulties: {
      EASY: { label: "EASY", chartUrl: "assets/charts/first_pulse_easy.json" },
      NORMAL: { label: "NORMAL", chartUrl: "assets/charts/first_pulse_normal.json" },
      HARD: { label: "HARD", chartUrl: "assets/charts/first_pulse_hard.json" },
    },
  },
  {
    id: "second_pulse",
    title: "Second Pulse",
    musicUrl: "assets/audio/music/second_pulse.mp3",
    difficulties: {
      EASY: { label: "EASY", chartUrl: "assets/charts/second_pulse_easy.json" },
      NORMAL: { label: "NORMAL", chartUrl: "assets/charts/second_pulse_normal.json" },
      HARD: { label: "HARD", chartUrl: "assets/charts/second_pulse_hard.json" },
    },
  },
];

export function getSong(songId) {
  return SONG_LIBRARY.find((s) => s.id === songId) || null;
}
