// Lanternfall boot: screens, the frame loop, and wiring input to engine.
// Escape the drowning labyrinth before the tide takes it.

import { createRun, updateRun, useFlare, useCompass, dropChalk, placePlankBridge, clickTo, formatTime } from './engine.js';
import { drawMaze, screenToTile } from './render-map.js';
import { drawTopBar, drawSidePanel, drawMenu, drawFinish, drawPause } from './render-hud.js';
import { createInput } from './input.js';
import { ensureAudio, toggleMute } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);

const ui = { mode: 'campaign', levelIndex: 0, unlocked: 0, best: {}, buttons: [] };
try {
  const saved = JSON.parse(localStorage.getItem('lanternfall') || '{}');
  ui.unlocked = saved.unlocked || 0;
  ui.best = saved.best || {};
} catch { /* private mode: play without saving */ }

let state = null;
let screen = 'menu';
let endlessDepth = 0;

function saveProgress() {
  try { localStorage.setItem('lanternfall', JSON.stringify({ unlocked: ui.unlocked, best: ui.best })); } catch { /* ignore */ }
}

function startRun(mode, levelIndex) {
  ensureAudio();
  state = createRun(mode, levelIndex, null, endlessDepth);
  screen = 'play';
}

function handleAction(action) {
  ensureAudio();
  if (action.startsWith('mode:')) { ui.mode = action.slice(5); return; }
  if (action.startsWith('level:')) { ui.levelIndex = Number(action.slice(6)); ui.mode = 'campaign'; return; }
  if (action === 'start') { endlessDepth = 0; startRun(ui.mode, ui.levelIndex); return; }
  if (action === 'retry') { startRun(state.mode, state.levelIndex); return; }
  if (action === 'next') {
    if (state.mode === 'endless') { endlessDepth++; startRun('endless', 0); }
    else { ui.levelIndex = Math.min(17, state.levelIndex + 1); startRun('campaign', ui.levelIndex); }
    return;
  }
  if (action === 'menu') { screen = 'menu'; state = null; return; }
  if (action === 'resume') { screen = 'play'; }
}

const input = createInput(canvas,
  (x, y) => {
    ensureAudio();
    for (const b of ui.buttons) {
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { handleAction(b.action); return; }
    }
    if (screen === 'play' && state && !state.finished) {
      const [tx, ty] = screenToTile(state, x, y);
      if (tx >= 0 && ty >= 0 && tx < state.maze.tw && ty < state.maze.th) clickTo(state, tx, ty);
    }
  },
  (k) => {
    ensureAudio();
    if (k === 'm') { toggleMute(); return; }
    if (screen === 'menu' && (k === 'enter' || k === ' ')) { endlessDepth = 0; startRun(ui.mode, ui.levelIndex); return; }
    if (!state) return;
    if (k === 'p' || k === 'escape') {
      if (screen === 'play') screen = 'pause';
      else if (screen === 'pause') screen = 'play';
      return;
    }
    if (screen !== 'play' || state.finished) {
      if ((k === 'enter' || k === ' ') && state.finished) handleAction(state.finished.escaped ? 'next' : 'retry');
      return;
    }
    if (k === ' ') useFlare(state);
    else if (k === 'q') useCompass(state);
    else if (k === 'c') dropChalk(state);
    else if (k === 'f') placePlankBridge(state);
    else if (k === 'r') startRun(state.mode, state.levelIndex);
  });

// Screenshot staging (?shot=cover|menu|danger|finish&seed=N).
const shotName = params.get('shot');
if (shotName) {
  const staged = stageShot(shotName, Number(params.get('seed') || 7));
  state = staged.state;
  if (staged.ui) Object.assign(ui, staged.ui);
  screen = shotName === 'menu' ? 'menu' : state?.finished ? 'finish' : 'play';
}

let last = performance.now();
let recordedFinish = null;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  ui.buttons = [];
  ctx.fillStyle = '#07141f'; ctx.fillRect(0, 0, 1280, 720);
  if (screen === 'menu') {
    drawMenu(ctx, ui, now);
  } else if (state) {
    if (screen === 'play' && !shotName) updateRun(state, input.intent(), dt);
    drawTopBar(ctx, state);
    drawMaze(ctx, state, now);
    drawSidePanel(ctx, state, now);
    if (state.finished) {
      drawFinish(ctx, state, ui);
      if (recordedFinish !== state && !shotName) {
        recordedFinish = state;
        if (state.finished.escaped && state.mode === 'campaign') {
          ui.unlocked = Math.max(ui.unlocked, Math.min(17, state.levelIndex + 1));
          const label = formatTime(state.time);
          if (!ui.best[state.levelIndex]) ui.best[state.levelIndex] = label;
          saveProgress();
        }
      }
    } else if (screen === 'pause') drawPause(ctx, ui);
  }
  if (shotName) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
