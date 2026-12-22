/**
 * BPMUtils — kumpulan fungsi murni untuk perhitungan beat berdasarkan BPM.
 *
 * PENTING: BPM di sini HANYA dipakai untuk visual beat-pulse, authoring
 * chart, dan debug. Timing hit note yang sebenarnya SELALU memakai
 * targetTime absolut dari chart JSON + songTime dari SongClock — bukan
 * dihitung ulang dari BPM saat runtime.
 */

/** Durasi 1 beat dalam detik, untuk BPM tertentu. */
export function getBeatDuration(bpm) {
  if (bpm <= 0) return 0;
  return 60 / bpm;
}

/** Konversi nomor beat -> waktu lagu (detik), dengan offset chart opsional. */
export function beatToTime(beat, bpm, offsetSeconds = 0) {
  return offsetSeconds + beat * getBeatDuration(bpm);
}

/** Konversi waktu lagu (detik) -> posisi beat (bisa pecahan, mis. 4.5). */
export function timeToBeat(songTime, bpm, offsetSeconds = 0) {
  const beatDuration = getBeatDuration(bpm);
  if (beatDuration === 0) return 0;
  return (songTime - offsetSeconds) / beatDuration;
}

/** Nilai 0..1 yang naik dari 0 ke 1 di antara dua beat — dipakai untuk animasi beat-pulse. */
export function getBeatPhase(songTime, bpm, offsetSeconds = 0) {
  const beat = timeToBeat(songTime, bpm, offsetSeconds);
  return beat - Math.floor(beat);
}
