/**
 * LaneConfig — satu tempat konfigurasi lane supaya InputManager, NoteManager,
 * dan renderer semua memakai definisi lane yang sama persis.
 *
 * Lane index:
 *   0 = LEFT   1 = DOWN   2 = UP   3 = RIGHT
 */
export const LANE_COUNT = 4;

export const LANE_NAMES = ["LEFT", "DOWN", "UP", "RIGHT"];

// key event.key (huruf kecil) -> index lane
export const LANE_KEYS = {
  a: 0,
  arrowleft: 0,
  s: 1,
  arrowdown: 1,
  w: 2,
  arrowup: 2,
  d: 3,
  arrowright: 3,
};

// Warna khas tiap lane, dipakai NoteRenderer & LaneRenderer.
export const LANE_COLORS = ["#ff2f7e", "#33f2c7", "#ffcf4d", "#5da8ff"];

// Batch 10 (accessibility): huruf tombol utama tiap lane, digambar di atas
// note-nya sendiri -- supaya pemain tidak bergantung pada warna saja untuk
// tahu tombol mana yang harus ditekan (ramah untuk buta warna & pemula).
export const LANE_KEY_LABELS = ["A", "S", "W", "D"];

// Posisi Y receptor di canvas (logical resolution 1280x720).
export const RECEPTOR_Y = 620;

// Berapa detik sebelum targetTime sebuah note mulai terlihat/muncul.
export const SPAWN_LEAD_TIME = 2.0;
