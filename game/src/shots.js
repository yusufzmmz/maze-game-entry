// Screenshot staging v4: the keeper really walks the turning maze through
// the engine (route-planned to the keys, then the gate, sluices turning
// underfoot), so every screenshot is a real render of a real run at a
// chosen moment. All four shots are gameplay: cover, chase, flood, finish.
// ?shot=cover|chase|flood|finish

import { createRun, updateRun, useFlare, useCompass, callout, revealAround } from './engine.js';
import { findPath } from './maze.js';
import { placeEchoAt, echoProgress } from './echo.js';
import { refreshRibbon, stepsHomeLabel } from './route-ribbon.js';

// Weighted route: portals and spikes cost a fortune, tiles near a warden
// cost extra — the staged keeper plays like a careful human would.
function safePath(state, tx, ty) {
  const { maze } = state;
  const sx = Math.floor(state.player.x), sy = Math.floor(state.player.y);
  const cost = new Float64Array(maze.tw * maze.th).fill(Infinity);
  const prev = new Int32Array(maze.tw * maze.th).fill(-2);
  const start = sy * maze.tw + sx;
  cost[start] = 0; prev[start] = -1;
  const open = [start];
  const tileCost = (x, y) => {
    let c = 1;
    const f = state.features.get(`${x},${y}`);
    if (f && (f.type === 'portalA' || f.type === 'portalB')) c += 60;
    if (f && f.type === 'sluice') c += 3;
    if (f && f.type === 'spike') c += 40;
    if (f && (f.type === 'thorn' || f.type === 'pool')) c += 2;
    for (const w of state.wardens) {
      const d = Math.hypot(w.x - (x + 0.5), w.y - (y + 0.5));
      if (d < 3.5) c += (3.5 - d) * 14;
    }
    return c;
  };
  while (open.length) {
    let bestI = 0;
    for (let i = 1; i < open.length; i++) if (cost[open[i]] < cost[open[bestI]]) bestI = i;
    const cur = open.splice(bestI, 1)[0];
    const cx = cur % maze.tw, cy = (cur / maze.tw) | 0;
    if (cx === tx && cy === ty) break;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx, ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= maze.tw || ny >= maze.th) continue;
      const ni = ny * maze.tw + nx;
      if (maze.grid[ni] !== 0 || state.collapsed.has(`${nx},${ny}`)) continue;
      const nc = cost[cur] + tileCost(nx, ny);
      if (nc < cost[ni]) { cost[ni] = nc; prev[ni] = cur; open.push(ni); }
    }
  }
  const target = ty * maze.tw + tx;
  if (prev[target] === -2) return null;
  const path = [];
  for (let cur = target; cur !== -1; cur = prev[cur]) path.push([cur % maze.tw, (cur / maze.tw) | 0]);
  return path.reverse();
}

// Walk to each objective in turn, replanning as the maze changes underfoot.
// stopAfterExitFraction < 1 pauses partway down the final leg to the gate.
function walkObjectives(state, stopAfterExitFraction = 1) {
  let ticks = 0;
  const objectives = () => {
    const keys = [...state.features.values()].filter((f) => f.type === 'key');
    return keys.length ? keys : [{ x: state.exit[0], y: state.exit[1], exit: true }];
  };
  while (!state.finished && ticks < 40000) {
    const targets = objectives();
    let path = null, target = null;
    for (const t of targets) {
      const p = safePath(state, t.x, t.y) || findPath(state.maze, Math.floor(state.player.x), Math.floor(state.player.y), t.x, t.y);
      if (p && (!path || p.length < path.length)) { path = p; target = t; }
    }
    if (!path || path.length < 2) break;
    const legTiles = target.exit ? Math.max(1, Math.floor((path.length - 1) * stopAfterExitFraction)) : path.length - 1;
    let walked = 0, legTicks = 0;
    while (walked < legTiles && !state.finished && legTicks < 8000) {
      const [tx, ty] = path[Math.min(walked + 1, path.length - 1)];
      const dx = tx + 0.5 - state.player.x, dy = ty + 0.5 - state.player.y;
      if (Math.hypot(dx, dy) < 0.14) { walked++; continue; }
      const m = Math.hypot(dx, dy);
      updateRun(state, { dx: dx / m, dy: dy / m, sprint: state.player.oil > 12 }, 1 / 30);
      ticks++; legTicks++;
      if (legTicks % 90 === 0) break; // replan: portals, wardens, collapses
    }
    if (target.exit && stopAfterExitFraction < 1) break;
    if (legTicks >= 8000) break;
  }
}


// Face down the longest open corridor so the Lantern Eye shows depth.
// Staging walks a real run; if the keeper fell on the way, stand them
// back up at the checkpoint so the shot shows the hunt, not the obituary.
function reviveForShot(state) {
  if (state.finished && !state.finished.escaped) {
    state.finished = null; state.screen = 'play';
    state.player.hearts = 3; state.player.oil = Math.max(state.player.oil, 70);
    state.tideLeft = Math.max(state.tideLeft, 120);
  }
}

function faceOpenCorridor(state) {
  let bestAngle = state.player.angle, bestDist = -1;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    let d = 0;
    while (d < 14) {
      d += 0.1;
      const x = Math.floor(state.player.x + Math.cos(a) * d);
      const y = Math.floor(state.player.y + Math.sin(a) * d);
      if (x < 0 || y < 0 || x >= state.maze.tw || y >= state.maze.th || state.maze.grid[y * state.maze.tw + x] !== 0) break;
    }
    if (d > bestDist) { bestDist = d; bestAngle = a; }
  }
  state.player.angle = bestAngle;
}

// Put the echo on its route near the keeper, a few tiles ahead, so the
// race is visible in the same frame as YOU and the gate.
function placeEchoNearKeeper(state, aheadTiles) {
  const echo = state.echo, p = state.player;
  let bestI = 0, bestD = 1e9;
  echo.route.forEach(([x, y], i) => {
    const d = Math.hypot(x + 0.5 - p.x, y + 0.5 - p.y);
    if (d < bestD) { bestD = d; bestI = i; }
  });
  const target = Math.min(echo.route.length - 2, bestI + aheadTiles);
  placeEchoAt(echo, target / (echo.route.length - 1));
}

export function stageShot(name, seed) {
  if (name === 'menu') return { state: null, ui: { mode: 'campaign', levelIndex: 7, unlocked: 29, best: { 0: '1:02', 1: '1:19' }, buttons: [] } };
  if (name === 'chase') {
    // Mid-hunt: keys still missing, a warden on your heels, gates about to turn.
    const state = createRun('campaign', 8, seed);
    walkObjectives(state, 0.3);
    reviveForShot(state);
    if (state.wardens[0]) {
      state.wardens[0].x = state.player.x - Math.cos(state.player.angle) * 2.4;
      state.wardens[0].y = state.player.y - Math.sin(state.player.angle) * 2.4;
      state.wardens[0].state = 'hunt';
    }
    state.stats.chased = true;
    if (state.wardens[0]) state.wardens[0].kind = 'sniffer';
    state.decoy = { x: state.player.x + Math.cos(state.player.angle) * 3.2, y: state.player.y + Math.sin(state.player.angle) * 3.2, t: 6 };
    state.stats.decoys = 1;
    state.player.oil = Math.max(state.player.oil, 70);
    state.sluiceT = 2.6; state.sluiceWarned = true;
    revealAround(state, 11);
    refreshRibbon(state);
    faceOpenCorridor(state);
    placeEchoNearKeeper(state, 7);
    state.callouts = [];
    callout(state, 'SNIFFER 🐾 on your scent — decoy lit, RUN!', '#2ee6a8');
    callout(state, `YOUR ECHO IS ${Math.round(echoProgress(state.echo) * 100)}% HOME ◉ — CATCH IT!`, '#6be8ff');
    return { state, ui: null };
  }
  if (name === 'flood') {
    // Late run: flood high, tide clock loud, plank bridge laid, moth with you.
    const state = createRun('campaign', 10, seed);
    walkObjectives(state, 0.55);
    reviveForShot(state);
    state.tideLeft = 44;
    state.player.oil = Math.max(state.player.oil, 58);
    state.player.moth = true;
    state.moth = { x: state.player.x - 0.8, y: state.player.y - 0.6, phase: 1.2 };
    const bx = Math.floor(state.player.x), by = Math.floor(state.player.y);
    state.bridged.add(`${bx},${by}`);
    state.stats.bridges = Math.max(state.stats.bridges, 2);
    faceOpenCorridor(state);
    useFlare(state);
    state.galeT = 6; state.stats.gales = Math.max(state.stats.gales, 1);
    state.chartT = 15; state.stats.charts = 1;
    state.player.ropes = Math.max(state.player.ropes, 1);
    placeEchoNearKeeper(state, 6);
    state.callouts = [];
    callout(state, 'GALE SAIL ⛵ — double speed, outrun the flood!', '#a8ffe9');
    callout(state, 'TIDE CHART ▤ — cyan ring floods next!', '#6be8ff');
    return { state, ui: null };
  }
  if (name === 'finish') {
    const state = createRun('campaign', 2, seed);
    walkObjectives(state, 1);
    return { state, ui: { mode: 'campaign', levelIndex: 2, unlocked: 29, best: {}, buttons: [] } };
  }
  // Cover: every key in hand, gate open, map well filled, sluices about to
  // turn — the whole game in one glance: maze, YOU, exit, map, countdown.
  const state = createRun('campaign', 7, seed);
  walkObjectives(state, 0.45);
  reviveForShot(state);
  state.player.oil = Math.max(state.player.oil, 66);
  state.player.moth = true;
  state.moth = { x: state.player.x - 0.9, y: state.player.y - 0.7, phase: 0.6 };
  state.sluiceT = 2.8; state.sluiceWarned = true;
  revealAround(state, 8);
  faceOpenCorridor(state);
  useCompass(state);
  // The echo is right there in the frame, racing the same gate.
  placeEchoNearKeeper(state, 8);
  // A decoy burns behind you and a Sniffer reads your scent: v4 in frame.
  state.decoy = { x: state.player.x - Math.cos(state.player.angle) * 3.4, y: state.player.y - Math.sin(state.player.angle) * 3.4, t: 6 };
  state.stats.decoys = 1;
  if (state.wardens[1]) state.wardens[1].kind = 'sniffer';
  refreshRibbon(state);
  state.callouts = [];
  callout(state, `OUTRUN YOUR ECHO ◉ — it is ${Math.round(echoProgress(state.echo) * 100)}% home!`, '#6be8ff');
  callout(state, state.player.keys >= state.keysNeeded ? `${stepsHomeLabel(state)} — RUN!` : `SUN KEY ${state.player.keys}/${state.keysNeeded} ⚷ · ${stepsHomeLabel(state)}`, '#ffd23c');
  return { state, ui: null };
}
