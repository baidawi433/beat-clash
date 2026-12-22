import { AudioManager } from "./core/AudioManager.js";
import { GameManager, GameState } from "./core/GameManager.js";
import { SettingsManager } from "./core/SettingsManager.js";
import { SaveManager } from "./core/SaveManager.js";
import { PerformanceMonitor } from "./core/PerformanceMonitor.js";
import { timeToBeat } from "./core/BPMUtils.js";

import { ChartManager } from "./rhythm/ChartManager.js";
import { NoteManager } from "./rhythm/NoteManager.js";
import { InputManager } from "./rhythm/InputManager.js";
import { JudgementManager, JUDGEMENT_WINDOWS_MS } from "./rhythm/JudgementManager.js";
import { SPAWN_LEAD_TIME, RECEPTOR_Y } from "./rhythm/LaneConfig.js";
import { SONG_LIBRARY } from "./rhythm/SongLibrary.js";

import { BackgroundRenderer } from "./rendering/BackgroundRenderer.js";
import { BeatPulseRenderer } from "./rendering/BeatPulseRenderer.js";
import { LaneRenderer } from "./rendering/LaneRenderer.js";
import { NoteRenderer } from "./rendering/NoteRenderer.js";
import { Renderer } from "./rendering/Renderer.js";
import { EffectsRenderer } from "./rendering/EffectsRenderer.js";
import { CameraController } from "./rendering/CameraController.js";

import { ComboSystem } from "./gameplay/ComboSystem.js";
import { ScoreSystem } from "./gameplay/ScoreSystem.js";
import { AccuracySystem } from "./gameplay/AccuracySystem.js";
import { JudgementTally } from "./gameplay/JudgementTally.js";
import { HealthSystem, HEALTH_CONFIG, DIFFICULTY_DAMAGE_MULTIPLIER } from "./gameplay/HealthSystem.js";
import { Player, PlayerState } from "./gameplay/Player.js";
import { Rival, RivalState } from "./gameplay/Rival.js";
import { FeverSystem } from "./gameplay/FeverSystem.js";
import { getTotalMultiplier } from "./gameplay/ScoreMultiplier.js";

import { JudgementUI, getJudgementColor } from "./ui/JudgementUI.js";
import { ComboFlash } from "./ui/ComboFlash.js";
import { HUD } from "./ui/HUD.js";
import { ResultScreen } from "./ui/ResultScreen.js";

const LANE_TO_PLAYER_STATE = [PlayerState.LEFT, PlayerState.DOWN, PlayerState.UP, PlayerState.RIGHT];

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

const unsupportedOverlay = document.getElementById("unsupported-overlay");
const srAnnouncer = document.getElementById("sr-announcer");

/** Batch 10 (accessibility): umumkan event penting ke pembaca layar. */
function announce(text) {
  srAnnouncer.textContent = text;
}

// Batch 10 (final build): daripada game diam-diam gagal/blank kalau browser
// tidak punya Web Audio API sama sekali, tampilkan pesan yang jelas dulu.
if (!window.AudioContext && !window.webkitAudioContext) {
  unsupportedOverlay.classList.remove("hidden");
  throw new Error("[BEAT CLASH] Web Audio API tidak didukung browser ini.");
}

// ---------------- DOM refs ----------------
const songSelectOverlay = document.getElementById("song-select-overlay");
const songListStepEl = document.getElementById("song-list-step");
const difficultyStepEl = document.getElementById("difficulty-step");
const songListEl = document.getElementById("song-list");
const difficultyListEl = document.getElementById("difficulty-list");
const selectedSongTitleEl = document.getElementById("selected-song-title");
const songSelectBackButton = document.getElementById("song-select-back");

const debugPanel = document.getElementById("debug-panel");
const dbgSong = document.getElementById("dbg-song");
const dbgDifficulty = document.getElementById("dbg-difficulty");
const dbgSongTime = document.getElementById("dbg-songtime");
const dbgBpm = document.getElementById("dbg-bpm");
const dbgBeat = document.getElementById("dbg-beat");
const dbgAudioState = document.getElementById("dbg-audiostate");
const dbgTarget = document.getElementById("dbg-target");
const dbgInput = document.getElementById("dbg-input");
const dbgDiff = document.getElementById("dbg-diff");
const dbgJudgement = document.getElementById("dbg-judgement");
const dbgHitMiss = document.getElementById("dbg-hitmiss");
const dbgFps = document.getElementById("dbg-fps");

const resultOverlayEl = document.getElementById("result-overlay");
const resultRestartButton = document.getElementById("result-restart");
const resultChangeSongButton = document.getElementById("result-change-song");

const pauseOverlay = document.getElementById("pause-overlay");
const pauseResumeButton = document.getElementById("pause-resume");
const pauseRestartButton = document.getElementById("pause-restart");
const pauseChangeSongButton = document.getElementById("pause-change-song");
const pauseSettingsButton = document.getElementById("pause-settings");
const pauseQuitButton = document.getElementById("pause-quit");

const settingsOverlay = document.getElementById("settings-overlay");
const settingsMusicVolume = document.getElementById("settings-music-volume");
const settingsSfxVolume = document.getElementById("settings-sfx-volume");
const settingsAudioOffset = document.getElementById("settings-audio-offset");
const settingsInputOffset = document.getElementById("settings-input-offset");
const settingsCloseButton = document.getElementById("settings-close");
const settingsResetProgressButton = document.getElementById("settings-reset-progress");
const settingsReducedMotion = document.getElementById("settings-reduced-motion");

// ---------------- Core ----------------
const settingsManager = new SettingsManager();
const saveManager = new SaveManager();
const performanceMonitor = new PerformanceMonitor();
const audioManager = new AudioManager();
audioManager.setMusicVolume(settingsManager.getMusicVolume());
audioManager.setSFXVolume(settingsManager.getSFXVolume());
audioManager.setAudioOffset(settingsManager.getAudioOffsetSeconds());

const gameManager = new GameManager(audioManager);

// ---------------- Rhythm ----------------
const chartManager = new ChartManager();
const noteManager = new NoteManager(SPAWN_LEAD_TIME);
const judgementManager = new JudgementManager(noteManager, JUDGEMENT_WINDOWS_MS);
const inputManager = new InputManager(
  () => audioManager.getSongTime(),
  () => settingsManager.getInputOffsetSeconds()
);
let inputAttached = false;

// ---------------- Rendering ----------------
const backgroundRenderer = new BackgroundRenderer(canvas.width, canvas.height);
const beatPulseRenderer = new BeatPulseRenderer(canvas.width, canvas.height);
const laneRenderer = new LaneRenderer(canvas.width);
const noteRenderer = new NoteRenderer(laneRenderer, SPAWN_LEAD_TIME);
const renderer = new Renderer(ctx, canvas, backgroundRenderer, beatPulseRenderer, laneRenderer, noteRenderer);
const effectsRenderer = new EffectsRenderer();
const cameraController = new CameraController(canvas.width, canvas.height);

// ---------------- Gameplay ----------------
const comboSystem = new ComboSystem();
const scoreSystem = new ScoreSystem();
const accuracySystem = new AccuracySystem();
const judgementTally = new JudgementTally();
const healthSystem = new HealthSystem();
const feverSystem = new FeverSystem();
const player = new Player(150, 650);
const rival = new Rival(canvas.width - 150, 650);

// ---------------- UI ----------------
const judgementUI = new JudgementUI(canvas.width / 2, 300);
const comboFlash = new ComboFlash(canvas.width / 2, 220);
const hud = new HUD(canvas.width);
const resultScreen = new ResultScreen(resultOverlayEl);

let bpm = 120;
let chartOffset = 0;
let debugVisible = true;
let matchOutcome = null; // "PLAYER VICTORY" | "PLAYER DEFEAT"
let resultShown = false;
let currentSongTitle = "";
let currentDifficultyLabel = "";
let currentSongId = null; // Batch 9: dipakai SaveManager.recordResult()
let currentDifficultyKey = null;
let perfectStreak = 0; // Batch 8: mekanik spesial "Perfect Chain"
const PERFECT_CHAIN_MILESTONE = 15;

feverSystem.onActivate = () => {
  cameraController.setFeverActive(true);
  backgroundRenderer.setFeverActive(true);
};
feverSystem.onDeactivate = () => {
  cameraController.setFeverActive(false);
  backgroundRenderer.setFeverActive(false);
};

// ---------------- Batch 10: Reduce Motion (manual toggle + auto-deteksi FPS) ----------------
let reducedMotionManual = settingsManager.getReducedMotion();
let reducedMotionAuto = false;

function applyMotionQuality() {
  const reduced = reducedMotionManual || reducedMotionAuto;
  cameraController.setReducedMotion(reduced);
  backgroundRenderer.setReducedMotion(reduced);
  effectsRenderer.setReducedEffects(reduced);
}
applyMotionQuality();

performanceMonitor.onChange = (isLow) => {
  reducedMotionAuto = isLow;
  applyMotionQuality();
};

// ---------------- Proses satu judgement FINAL (tap, mine, atau hold selesai) ----------------
function processJudgement(judgement, diffMs, note) {
  comboSystem.registerJudgement(judgement);
  feverSystem.registerJudgement(judgement);

  // Batch 8: skor tidak lagi flat -- dikalikan tier combo saat ini, ditambah
  // bonus kalau Fever Mode sedang aktif (lihat ScoreMultiplier.js).
  const multiplier = getTotalMultiplier(comboSystem.currentCombo, feverSystem.active);
  scoreSystem.registerJudgement(judgement, multiplier);

  accuracySystem.registerJudgement(judgement);
  healthSystem.registerJudgement(judgement);
  judgementTally.register(judgement);
  judgementUI.show(judgement);
  effectsRenderer.spawnHitEffect(
    laneRenderer.getLaneCenterX(note.lane),
    RECEPTOR_Y,
    getJudgementColor(judgement),
    judgement
  );

  // Batch 7: koreografi kamera ringan -- PERFECT terasa "nendang", MISS bikin layar bergetar.
  if (judgement === "PERFECT") cameraController.punch(0.03, 0.12);
  else if (judgement === "MISS") cameraController.shake(8, 0.2);

  // Batch 7: flash "COMBO xN!" tiap kelipatan 10 (bukan saat MISS, karena combo baru saja reset).
  if (judgement !== "MISS" && comboSystem.currentCombo > 0 && comboSystem.currentCombo % 10 === 0) {
    comboFlash.show(comboSystem.currentCombo);
    cameraController.punch(0.02, 0.1);
  }

  // Batch 8: mekanik spesial "Perfect Chain" -- PERFECT_CHAIN_MILESTONE (15)
  // PERFECT beruntun TANPA terputus judgement lain (GREAT/GOOD/BAD/MISS
  // semuanya memutus rantai) memberi bonus skor + memulihkan sedikit HP
  // player + perayaan visual, lalu rantai dimulai lagi dari 0.
  if (judgement === "PERFECT") {
    perfectStreak++;
    if (perfectStreak >= PERFECT_CHAIN_MILESTONE) {
      scoreSystem.addBonus(2000);
      healthSystem.heal(10);
      comboFlash.showCustom(`PERFECT CHAIN x${perfectStreak}!`, "#33f2c7");
      cameraController.punch(0.04, 0.16);
      perfectStreak = 0;
    }
  } else {
    perfectStreak = 0;
  }

  const dmgToPlayer = HEALTH_CONFIG.damageToPlayer[judgement] ?? 0;
  const dmgToRival = HEALTH_CONFIG.damageToRival[judgement] ?? 0;

  if (dmgToPlayer > 0) player.setState(PlayerState.HURT);
  else player.setState(LANE_TO_PLAYER_STATE[note.lane] ?? PlayerState.IDLE);

  if (dmgToRival > 0) rival.setState(RivalState.HURT);
  else if (judgement === "MISS") rival.setState(RivalState.TAUNT);

  dbgTarget.textContent = note.time.toFixed(3);
  dbgDiff.textContent = diffMs === null ? "-" : `${diffMs.toFixed(0)} ms`;
  dbgJudgement.textContent = judgement;
  dbgHitMiss.textContent = `${noteManager.getHitCount()} / ${noteManager.getMissCount()}`;
}

// ---------------- Song completion & match outcome ----------------
function endMatch(loser) {
  if (matchOutcome !== null) return;

  if (loser === "PLAYER") {
    matchOutcome = "PLAYER DEFEAT";
    player.setState(PlayerState.DEFEAT, 9999);
    rival.setState(RivalState.VICTORY, 9999);
  } else {
    matchOutcome = "PLAYER VICTORY";
    player.setState(PlayerState.VICTORY, 9999);
    rival.setState(RivalState.DEFEAT, 9999);
  }
  gameManager.finishSong();
}

// ---------------- Reset gameplay state (dipakai restart & ganti lagu) ----------------
function performFullReset() {
  comboSystem.reset();
  scoreSystem.reset();
  accuracySystem.reset();
  judgementTally.reset();
  healthSystem.reset();
  feverSystem.reset();
  cameraController.setFeverActive(false);
  backgroundRenderer.setFeverActive(false);
  perfectStreak = 0;
  noteManager.loadNotes(chartManager.getNotes());
  matchOutcome = null;
  resultShown = false;
  player.setState(PlayerState.IDLE, 0);
  rival.setState(RivalState.IDLE, 0);
  resultScreen.hide();
}

function restartAndPlay() {
  performFullReset();
  gameManager.restart(); // stop musik, state -> READY
  gameManager.start(); // langsung main lagi (lagu & kesulitan yang sama)
}

// ---------------- Batch 6/9: pemilihan lagu, kesulitan, progres ----------------
function renderSongList() {
  songListEl.innerHTML = "";
  SONG_LIBRARY.forEach((song) => {
    const unlocked = saveManager.isSongUnlocked(song.id, SONG_LIBRARY);
    const bestNormal = saveManager.getBest(song.id, "NORMAL");

    const wrapper = document.createElement("div");
    wrapper.className = "menu-item";

    const btn = document.createElement("button");
    btn.textContent = unlocked ? song.title : `🔒 ${song.title}`;

    if (unlocked) {
      btn.className = "primary-button";
      btn.addEventListener("click", () => showDifficultyStep(song));
    } else {
      btn.className = "primary-button locked-button";
      btn.disabled = true;
    }
    wrapper.appendChild(btn);

    const subtitle = document.createElement("div");
    subtitle.className = "menu-item-subtitle";
    if (!unlocked) {
      const index = SONG_LIBRARY.findIndex((s) => s.id === song.id);
      const previousTitle = SONG_LIBRARY[index - 1]?.title ?? "-";
      subtitle.textContent = `Selesaikan "${previousTitle}" di NORMAL untuk membuka`;
    } else if (bestNormal) {
      subtitle.textContent = `Best (NORMAL): ${bestNormal.bestRank} · ${bestNormal.bestAccuracy.toFixed(2)}%`;
    } else {
      subtitle.textContent = "Belum pernah dimainkan";
    }
    wrapper.appendChild(subtitle);

    songListEl.appendChild(wrapper);
  });
}

function showDifficultyStep(song) {
  selectedSongTitleEl.textContent = song.title;
  difficultyListEl.innerHTML = "";
  Object.entries(song.difficulties).forEach(([key, diff]) => {
    const unlocked = saveManager.isDifficultyUnlocked(song.id, key);
    const best = saveManager.getBest(song.id, key);

    const wrapper = document.createElement("div");
    wrapper.className = "menu-item";

    const btn = document.createElement("button");
    btn.textContent = unlocked ? diff.label : `🔒 ${diff.label}`;

    if (unlocked) {
      btn.className = `primary-button diff-${key.toLowerCase()}`;
      btn.addEventListener("click", () => onDifficultyChosen(song, key, diff));
    } else {
      btn.className = "primary-button locked-button";
      btn.disabled = true;
    }
    wrapper.appendChild(btn);

    const subtitle = document.createElement("div");
    subtitle.className = "menu-item-subtitle";
    subtitle.textContent = !unlocked
      ? "Selesaikan NORMAL dulu untuk membuka"
      : best
      ? `Best: ${best.bestRank} · ${best.bestScore} · ${best.bestAccuracy.toFixed(2)}%`
      : "Belum pernah dimainkan";
    wrapper.appendChild(subtitle);

    difficultyListEl.appendChild(wrapper);
  });
  songListStepEl.classList.add("hidden");
  difficultyStepEl.classList.remove("hidden");
}

songSelectBackButton.addEventListener("click", () => {
  difficultyStepEl.classList.add("hidden");
  songListStepEl.classList.remove("hidden");
});

async function loadSongIntoGame(song, diff) {
  const notes = await chartManager.loadChart(diff.chartUrl);
  noteManager.loadNotes(notes);
  bpm = chartManager.getBPM();
  chartOffset = chartManager.getOffset();

  try {
    await audioManager.loadMusic(song.musicUrl);
    console.log("[BEAT CLASH] Musik dimuat:", song.musicUrl);
  } catch (err) {
    console.warn("[BEAT CLASH] Musik tidak ditemukan, pakai test tone.", err.message);
    // Task 40-style bug fix (Batch 5): durasi test tone dihitung dari note
    // terakhir chart (termasuk ekor hold), bukan angka tetap.
    const lastNoteEnd = notes.reduce((max, n) => {
      const end = n.type === "hold" ? n.time + (n.duration || 0) : n.time;
      return Math.max(max, end);
    }, 0);
    audioManager.createTestTone(bpm, lastNoteEnd + 3);
  }
}

async function onDifficultyChosen(song, difficultyKey, diff) {
  await audioManager.unlock(); // klik tombol kesulitan = user gesture pertama
  songSelectOverlay.classList.add("hidden");

  healthSystem.setDamageMultiplier(DIFFICULTY_DAMAGE_MULTIPLIER[difficultyKey] ?? 1.0);
  currentSongId = song.id;
  currentDifficultyKey = difficultyKey;
  currentSongTitle = song.title;
  currentDifficultyLabel = diff.label;
  dbgSong.textContent = currentSongTitle;
  dbgDifficulty.textContent = currentDifficultyLabel;
  dbgBpm.textContent = String(bpm);

  await loadSongIntoGame(song, diff);
  dbgBpm.textContent = String(bpm);

  if (!inputAttached) {
    inputManager.attach();
    inputAttached = true;
  }

  performFullReset();
  gameManager.restart(); // memastikan mulai dari state READY apa pun state sebelumnya
  gameManager.start();
  announce(`Memulai ${song.title}, kesulitan ${diff.label}.`);
}

function resetToSongSelect() {
  audioManager.stopMusic();
  performFullReset();
  gameManager.restart();
  pauseOverlay.classList.add("hidden");
  resultScreen.hide();
  difficultyStepEl.classList.add("hidden");
  songListStepEl.classList.remove("hidden");
  renderSongList(); // Batch 9: refresh status terkunci/rekor, bisa saja berubah sejak terakhir dilihat
  songSelectOverlay.classList.remove("hidden");
  announce("Kembali ke layar pilih lagu.");
}

healthSystem.onDefeat = (loser) => endMatch(loser);
judgementManager.onJudgement = ({ judgement, diffMs, note }) => processJudgement(judgement, diffMs, note);
judgementManager.onHoldStart = ({ lane }) => laneRenderer.flashLane(lane);

inputManager.onInput = ({ lane, time }) => {
  if (!gameManager.isPlaying()) return;
  dbgInput.textContent = time.toFixed(3);
  laneRenderer.flashLane(lane);
  judgementManager.handleInput(lane, time);
};
inputManager.onRelease = ({ lane, time }) => {
  if (!gameManager.isPlaying()) return;
  judgementManager.handleRelease(lane, time);
};

// ---------------- Pause / Restart / Settings / Ganti Lagu ----------------
gameManager.onStateChange((newState, previousState) => {
  pauseOverlay.classList.toggle("hidden", newState !== GameState.PAUSED);
  if (newState === GameState.PAUSED) announce("Permainan dijeda.");
  else if (previousState === GameState.PAUSED && newState === GameState.PLAYING) announce("Permainan dilanjutkan.");
});

pauseResumeButton.addEventListener("click", () => gameManager.resume());
pauseRestartButton.addEventListener("click", () => restartAndPlay());
pauseChangeSongButton.addEventListener("click", () => resetToSongSelect());
pauseQuitButton.addEventListener("click", () => window.location.reload());
resultRestartButton.addEventListener("click", () => restartAndPlay());
resultChangeSongButton.addEventListener("click", () => resetToSongSelect());

pauseSettingsButton.addEventListener("click", () => settingsOverlay.classList.remove("hidden"));
settingsCloseButton.addEventListener("click", () => settingsOverlay.classList.add("hidden"));

// Batch 9: RESET PROGRESS butuh konfirmasi dua-klik supaya tidak kepencet tidak sengaja.
let resetConfirmArmed = false;
let resetConfirmTimer = null;
settingsResetProgressButton.addEventListener("click", () => {
  if (!resetConfirmArmed) {
    resetConfirmArmed = true;
    settingsResetProgressButton.textContent = "YAKIN? KLIK LAGI";
    resetConfirmTimer = setTimeout(() => {
      resetConfirmArmed = false;
      settingsResetProgressButton.textContent = "RESET PROGRESS";
    }, 3000);
    return;
  }
  clearTimeout(resetConfirmTimer);
  resetConfirmArmed = false;
  settingsResetProgressButton.textContent = "RESET PROGRESS";
  saveManager.resetAll();
  renderSongList(); // refresh supaya lagu yang tadinya terbuka kembali terkunci
});

settingsMusicVolume.addEventListener("input", (e) => {
  const value = Number(e.target.value) / 100;
  settingsManager.setMusicVolume(value);
  audioManager.setMusicVolume(value);
});
settingsSfxVolume.addEventListener("input", (e) => {
  const value = Number(e.target.value) / 100;
  settingsManager.setSFXVolume(value);
  audioManager.setSFXVolume(value);
});
settingsAudioOffset.addEventListener("input", (e) => {
  const ms = Number(e.target.value);
  settingsManager.setAudioOffsetMs(ms);
  audioManager.setAudioOffset(ms / 1000);
});
settingsInputOffset.addEventListener("input", (e) => {
  settingsManager.setInputOffsetMs(Number(e.target.value));
});
settingsReducedMotion.addEventListener("change", (e) => {
  reducedMotionManual = e.target.checked;
  settingsManager.setReducedMotion(reducedMotionManual);
  applyMotionQuality();
});

function syncSettingsUIFromManager() {
  settingsMusicVolume.value = String(Math.round(settingsManager.getMusicVolume() * 100));
  settingsSfxVolume.value = String(Math.round(settingsManager.getSFXVolume() * 100));
  settingsAudioOffset.value = String(Math.round(settingsManager.getAudioOffsetSeconds() * 1000));
  settingsInputOffset.value = String(Math.round(settingsManager.getInputOffsetSeconds() * 1000));
  settingsReducedMotion.checked = settingsManager.getReducedMotion();
}

// ---------------- Boot ----------------
function boot() {
  syncSettingsUIFromManager();
  renderSongList();
}

window.addEventListener("keydown", (e) => {
  if (e.key === "F1" || e.key === "`") {
    debugVisible = !debugVisible;
    debugPanel.classList.toggle("hidden", !debugVisible);
    return;
  }

  if ((e.key === "p" || e.key === "P") && settingsOverlay.classList.contains("hidden")) {
    if (gameManager.state === GameState.PLAYING) gameManager.pause();
    else if (gameManager.state === GameState.PAUSED) gameManager.resume();
  }
});

// ---------------- Render loop ----------------
let lastFpsSample = performance.now();
let lastFrameTime = performance.now();
let frameCount = 0;
let currentFps = 0;

function updateDebugPanel(songTime) {
  if (!debugVisible) return;
  dbgSongTime.textContent = songTime.toFixed(3);
  dbgBeat.textContent = timeToBeat(songTime, bpm, chartOffset).toFixed(3);
  dbgAudioState.textContent = audioManager.getContextState();
  dbgFps.textContent = String(currentFps);
}

function tick() {
  const now = performance.now();
  const dt = (now - lastFrameTime) / 1000;
  lastFrameTime = now;

  frameCount++;
  if (now - lastFpsSample >= 500) {
    currentFps = Math.round((frameCount * 1000) / (now - lastFpsSample));
    frameCount = 0;
    lastFpsSample = now;
  }

  // Batch 10: pantau FPS terus-menerus -- kalau rendah cukup lama, otomatis
  // turunkan kualitas efek (lihat applyMotionQuality/performanceMonitor.onChange).
  performanceMonitor.update(dt, currentFps);

  const songTime = audioManager.getSongTime();

  if (gameManager.isPlaying()) {
    const badWindowSeconds = JUDGEMENT_WINDOWS_MS.BAD / 1000;
    noteManager.checkMisses(songTime, badWindowSeconds, {
      onMiss: (note) => processJudgement("MISS", null, note),
      onHoldResolved: (judgement, diffMs, note) => processJudgement(judgement, diffMs, note),
      onMineAvoided: () => {},
    });

    if (songTime >= audioManager.getDuration() && audioManager.getDuration() > 0) {
      const loser = healthSystem.rivalHP <= healthSystem.playerHP ? "RIVAL" : "PLAYER";
      endMatch(loser);
    }
  }

  player.update(dt);
  rival.update(dt);
  judgementUI.update(dt);
  comboFlash.update(dt);
  effectsRenderer.update(dt);
  cameraController.update(dt);
  feverSystem.update(dt);

  const visibleNotes = noteManager.getVisibleNotes(songTime);

  // Batch 7: seluruh adegan gameplay digambar di dalam transform kamera
  // (sway/shake/punch). HUD SENGAJA di luar transform ini -- angka
  // SCORE/COMBO/HP harus tetap diam & terbaca walau kamera bergetar.
  cameraController.begin(ctx, songTime, bpm, chartOffset);
  renderer.render(songTime, bpm, chartOffset, visibleNotes, dt);
  effectsRenderer.draw(ctx);
  player.draw(ctx);
  rival.draw(ctx);
  judgementUI.draw(ctx);
  comboFlash.draw(ctx);
  cameraController.end(ctx);

  hud.update({
    score: scoreSystem.getScore(),
    combo: comboSystem.currentCombo,
    accuracy: accuracySystem.getAccuracy(),
    playerHP: healthSystem.playerHP,
    rivalHP: healthSystem.rivalHP,
    feverPercent: feverSystem.getMeterPercent(),
    feverActive: feverSystem.active,
    multiplier: getTotalMultiplier(comboSystem.currentCombo, feverSystem.active),
  });
  hud.draw(ctx);

  if (currentSongTitle) {
    ctx.fillStyle = "#8d89a8";
    ctx.font = "13px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`${currentSongTitle} — ${currentDifficultyLabel}`, canvas.width / 2, 18);
  }

  if (gameManager.state === GameState.FINISHED && !resultShown) {
    resultShown = true;
    const finalScore = scoreSystem.getScore();
    const finalAccuracy = accuracySystem.getAccuracy();
    const outcome = matchOutcome || "PLAYER VICTORY";

    // Batch 9: simpan rekor + tentukan apakah ini rekor skor baru untuk
    // kombinasi lagu+kesulitan ini, SEBELUM data lama tertimpa.
    let isNewBest = false;
    if (currentSongId && currentDifficultyKey) {
      const previousBest = saveManager.getBest(currentSongId, currentDifficultyKey);
      isNewBest = !previousBest || finalScore > previousBest.bestScore;
      saveManager.recordResult(currentSongId, currentDifficultyKey, {
        score: finalScore,
        accuracy: finalAccuracy,
        outcome,
      });
    }

    resultScreen.show({
      outcome,
      score: finalScore,
      accuracy: finalAccuracy,
      maxCombo: comboSystem.maxCombo,
      counts: judgementTally.counts,
      isNewBest,
    });
    gameManager.showResult();

    const rank = ResultScreen.calculateRank(finalAccuracy);
    announce(
      `${outcome}. Skor ${finalScore}, akurasi ${finalAccuracy.toFixed(1)} persen, rank ${rank}.` +
        (isNewBest ? " Rekor baru!" : "")
    );
  }

  updateDebugPanel(songTime);
  requestAnimationFrame(tick);
}

boot();
requestAnimationFrame(tick);
