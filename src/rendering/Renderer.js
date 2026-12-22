/**
 * Renderer — orkestrator rendering per frame. Urutan layer dari belakang
 * ke depan: background -> beat pulse -> lane/receptor -> note.
 * Karakter (Player/Rival), efek hit, judgement text, dan HUD digambar
 * terpisah di main.js di atas hasil Renderer ini.
 */
export class Renderer {
  constructor(ctx, canvas, backgroundRenderer, beatPulseRenderer, laneRenderer, noteRenderer) {
    this.ctx = ctx;
    this.canvas = canvas;
    this.backgroundRenderer = backgroundRenderer;
    this.beatPulseRenderer = beatPulseRenderer;
    this.laneRenderer = laneRenderer;
    this.noteRenderer = noteRenderer;
  }

  render(songTime, bpm, offsetSeconds, visibleNotes, dt) {
    const { ctx } = this;

    this.backgroundRenderer.update(dt);
    this.backgroundRenderer.draw(ctx);

    this.beatPulseRenderer.draw(ctx, songTime, bpm, offsetSeconds);

    this.laneRenderer.update(dt);
    this.laneRenderer.draw(ctx, this.canvas.height);

    this.noteRenderer.draw(ctx, visibleNotes, songTime);
  }
}
