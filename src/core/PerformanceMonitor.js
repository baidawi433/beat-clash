/**
 * PerformanceMonitor — mengamati FPS dari waktu ke waktu dan memberi sinyal
 * saat performa terus-menerus rendah, supaya game bisa otomatis menurunkan
 * kualitas efek (Batch 10: "optimization") TANPA pemain perlu tahu atau
 * mengatur apa pun secara manual.
 *
 * Pakai histeresis (ambang turun & ambang pulih beda lama) supaya status
 * tidak "kedip-kedip" bolak-balik saat FPS pas-pasan di sekitar ambang.
 */
export class PerformanceMonitor {
  constructor(lowFpsThreshold = 45, dropSustainSeconds = 3, recoverSustainSeconds = 6) {
    this.lowFpsThreshold = lowFpsThreshold;
    this.dropSustainSeconds = dropSustainSeconds;
    this.recoverSustainSeconds = recoverSustainSeconds;
    this._lowTimer = 0;
    this._highTimer = 0;
    this.reduced = false;
    this.onChange = null; // callback(reducedBoolean)
  }

  /** @param {number} dt - delta render (detik) @param {number} currentFps - sampel FPS terakhir */
  update(dt, currentFps) {
    if (currentFps > 0 && currentFps < this.lowFpsThreshold) {
      this._lowTimer += dt;
      this._highTimer = 0;
    } else {
      this._highTimer += dt;
      this._lowTimer = 0;
    }

    if (!this.reduced && this._lowTimer >= this.dropSustainSeconds) {
      this.reduced = true;
      if (this.onChange) this.onChange(true);
    } else if (this.reduced && this._highTimer >= this.recoverSustainSeconds) {
      this.reduced = false;
      if (this.onChange) this.onChange(false);
    }
  }

  isReduced() {
    return this.reduced;
  }
}
