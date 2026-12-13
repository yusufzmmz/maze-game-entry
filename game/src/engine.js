// The run itself: placement, movement, tide, wardens, tools and goals.
// Rendering never mutates this state; input only writes an intent object.

import { CAMPAIGN, RELICS, WARDENS } from './data.js';
import { generateMaze, distanceField, findPath, deadEnds, floorTiles, isFloor, WALL } from './maze.js';
import { hashSeed, dailySeed } from './rng.js';
import { sfx } from './audio.js';
import { chooseSluiceGates, turnSluiceGates } from './sluices.js';
import { createEcho, updateEcho, echoProgress } from './echo.js';
import { computeRouteHome, refreshRibbon } from './route-ribbon.js';
import { settleGambit, gambitBanner } from './gambit.js';

const key2 = (x, y) => `${x},${y}`;

export function levelSpec(mode, levelIndex, endlessDepth = 0) {
  if (mode === 'campaign') return { ...CAMPAIGN[levelIndex], seed: hashSeed(`campaign-${levelIndex}-lanternfall`) };
  if (mode === 'echo') return { name: 'Echo Race · outrun your ghost', w: 18, h: 12, keys: 3, tide: 240, wardens: 2, par: 150, theme: 8, sluice: 14, seed: hashSeed(`echo-${Date.now()}`) };
  if (mode === 'sprint') return { name: 'Timed Sprint · 90 seconds', w: 13, h: 9, keys: 1, tide: 90, wardens: 1, par: 60, theme: 3, sluice: 15, seed: hashSeed(`sprint-${Date.now()}`) };
  if (mode === 'daily') return { name: 'Daily Seed · same maze for everyone', w: 17, h: 11, keys: 3, tide: 240, wardens: 2, par: 170, theme: 4, sluice: 16, seed: dailySeed() };
  if (mode === 'sluice') return { name: 'Sluice Trial · gates turn every 9s', w: 18, h: 11, keys: 3, tide: 230, wardens: 2, par: 165, theme: 6, sluice: 9, seed: hashSeed(`sluice-${Date.now()}`) };
  if (mode === 'gambit') return { name: 'Gambit Run · 1,000 wagered on your echo', w: 19, h: 12, keys: 3, tide: 240, wardens: 3, par: 160, theme: 11, sluice: 12, seed: hashSeed(`gambit-${Date.now()}`) };
  const d = endlessDepth;
  return { name: `Endless Descent · depth ${d + 1}`, w: Math.min(26, 13 + d * 2), h: Math.min(16, 9 + d), keys: Math.min(4, 1 + ((d / 2) | 0)), tide: Math.max(120, 230 - d * 12), wardens: Math.min(4, 1 + ((d / 2) | 0)), par: 120 + d * 25, theme: d % 12, sluice: Math.max(10, 20 - d), seed: hashSeed(`endless-${d}-${Date.now()}`) };
}

export function createRun(mode, levelIndex = 0, seedOverride = null, endlessDepth = 0) {
  const spec = levelSpec(mode, levelIndex, endlessDepth);
  if (seedOverride !== null) spec.seed = seedOverride;
  const maze = generateMaze(spec.w, spec.h, spec.seed);
  const rng = maze.rng;
  const start = [1, 1];
  const dist = distanceField(maze, start[0], start[1]);
  const floors = floorTiles(maze);
  // The way out is the farthest reachable room from the shrine.
  let exit = start, best = -1;
  for (const [x, y] of floors) { const d = dist[y * maze.tw + x]; if (d > best) { best = d; exit = [x, y]; } }
  const shortest = best;
  const features = new Map();
  const taken = new Set([key2(...start), key2(...exit)]);
  const place = (type, x, y, extra = {}) => { features.set(key2(x, y), { type, x, y, ...extra }); taken.add(key2(x, y)); };
  place('shrine', ...start);
  place('exit', ...exit);

  const ends = rng.shuffle(deadEnds(maze).filter(([x, y]) => !taken.has(key2(x, y)) && dist[y * maze.tw + x] > 6));
  const far = rng.shuffle(floors.filter(([x, y]) => !taken.has(key2(x, y)) && dist[y * maze.tw + x] > 8));
  const near = rng.shuffle(floors.filter(([x, y]) => !taken.has(key2(x, y)) && dist[y * maze.tw + x] > 3));
  const takeFrom = (pool) => { while (pool.length) { const p = pool.pop(); if (!taken.has(key2(...p))) return p; } return null; };

  for (let i = 0; i < spec.keys; i++) { const p = takeFrom(ends) || takeFrom(far); if (p) place('key', ...p); }
  const relicCount = Math.min(10, 2 + ((spec.w / 4) | 0));
  const relicNames = rng.shuffle([...RELICS]);
  for (let i = 0; i < relicCount; i++) { const p = takeFrom(ends) || takeFrom(far); if (p) place('relic', ...p, { label: relicNames[i] }); }
  const scatter = (type, count, pool) => { for (let i = 0; i < count; i++) { const p = takeFrom(pool); if (p) place(type, ...p); } };
  scatter('coin', 16, near); scatter('oil', 4, near); scatter('heart', 2, far);
  // Hazards sit at junctions, never sealing the only corridor: a wrong
  // turn must be a choice that costs, not a tax nobody can dodge.
  const junctions = rng.shuffle(near.filter(([x, y]) => {
    let open = 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (isFloor(maze, x + dx, y + dy)) open++;
    return open >= 3;
  }));
  scatter('spike', 5 + levelIndex, junctions.length ? junctions : near);
  scatter('thorn', 6, near); scatter('crumble', 5, near);
  scatter('pool', 6, near); scatter('chalk', 2, near); scatter('crystal', 2, far);
  scatter('compass', 1, far); scatter('bell', 2, near); scatter('vent', 3, near);
  scatter('mirror', 1, far); scatter('hammer', 1, far); scatter('boots', 1, far);
  scatter('alcove', 2, ends.length ? ends : far);
  scatter('lever', 2, near); scatter('plank', 3, near); scatter('anchor', 1, far);
  scatter('salt', 2, near); scatter('moth', 1, far);
  // v3 tools and traps: speed, frozen tide, a lit map, a costly snare,
  // and a vault that only pays the keeper who already holds every key.
  scatter('gale', 2, near); scatter('still', 1, far); scatter('beacon', 1, far);
  scatter('snare', 4, junctions.length ? junctions : near);
  scatter('vault', 1, ends.length ? ends : far);
  scatter('echo', 1, near);
  // v4 tools: a decoy to fool wardens, a chart of the next flood, embers,
  // a bell that slows the echo, a rope, and the North Star.
  scatter('decoy', 2, near); scatter('chart', 1, far); scatter('ember', 2, near);
  scatter('echobell', 1, far); scatter('rope', 2, near); scatter('northstar', 1, far);
  const portalA = takeFrom(far), portalB = takeFrom(near);
  if (portalA && portalB) { place('portalA', ...portalA); place('portalB', ...portalB); }
  // Cracked walls: real wall tiles a hammer can break for a shortcut.
  const cracked = [];
  for (let y = 2; y < maze.th - 2 && cracked.length < 4; y++) for (let x = 2; x < maze.tw - 2 && cracked.length < 4; x++) {
    if (maze.grid[y * maze.tw + x] !== WALL) continue;
    const horiz = isFloor(maze, x - 1, y) && isFloor(maze, x + 1, y);
    const vert = isFloor(maze, x, y - 1) && isFloor(maze, x, y + 1);
    if ((horiz !== vert) && rng.next() < 0.3) { cracked.push([x, y]); features.set(key2(x, y), { type: 'cracked', x, y }); }
  }
  // Sluice gates: 8 turning gates (10 in the biggest mazes), chosen so the
  // maze stays connected in both states. Open gates are floor, shut are wall.
  const sluices = chooseSluiceGates(maze, rng, spec.w >= 22 ? 10 : 8, start, exit);
  for (const g of sluices) features.set(key2(g.x, g.y), { type: 'sluice', x: g.x, y: g.y, open: g.open });
  const wardens = [];
  for (let i = 0; i < spec.wardens; i++) {
    const p = takeFrom(far);
    if (p) { place('nest', ...p); wardens.push({ x: p[0] + 0.5, y: p[1] + 0.5, path: [], repath: i * 0.2, state: 'prowl', kind: WARDENS[i % WARDENS.length].id, home: [p[0], p[1]], beat: 0, speed: 2.15 + i * 0.15 + levelIndex * 0.02 }); }
  }
  // Tide floods inward from the gate: rank every floor tile by distance to it.
  const distExit = distanceField(maze, exit[0], exit[1]);
  const maxExitDist = Math.max(...floors.map(([x, y]) => distExit[y * maze.tw + x]));

  const state = {
    screen: 'play', mode, levelIndex, endlessDepth, spec, maze, features, exit, start,
    themeIndex: spec.theme, seed: spec.seed, shortest,
    player: { x: start[0] + 0.5, y: start[1] + 0.5, angle: 0, hearts: 3, oil: 100, keys: 0, relics: 0, coins: 0, chalk: 3, planks: 1, ropes: 0, hammer: false, boots: false, moth: false, score: 0, moving: false, stepPhase: 0 },
    wardens, checkpoint: [...start],
    explored: new Uint8Array(maze.tw * maze.th), floorCount: floors.length, exploredCount: 0,
    visited: new Map(), time: 0, steps: 0, backtracks: 0, lastTile: key2(...start),
    tideLeft: spec.tide, tideTotal: spec.tide, par: spec.par,
    distExit, maxExitDist, collapsed: new Set(), chalkMarks: new Set(), bridged: new Set(),
    sluices, sluicePeriod: spec.sluice || 20, sluiceT: spec.sluice || 20, sluiceWarned: false, leverCooldown: 0,
    moth: null,
    callouts: [], feed: [`Find ${spec.keys} Sun Key${spec.keys > 1 ? 's' : ''}, then reach the ★ Tide Gate.`],
    goalsDone: new Set(), clickPath: [], flareT: 0, compassT: 0, hurtT: 0, invulnT: 0, shake: 0,
    galeT: 0, tideFreezeT: 0, rootT: 0, beaconLit: false,
    decoy: null, chartT: 0, emberT: 0, echoSlowT: 0, northStar: false, trail: [], ribbon: null,
    echo: createEcho(maze, start,
      [...features.values()].filter((f) => f.type === 'key').map((f) => [f.x, f.y]),
      exit, spec.par),
    stats: { flares: 0, damage: 0, chased: false, secret: false, portals: 0, turns: 0, levers: 0, bridges: 0, saltStuns: 0, gales: 0, stills: 0, vaults: 0, beacons: 0, snares: 0, decoys: 0, decoyFools: 0, charts: 0, embers: 0, echoBells: 0, ropesUsed: 0, ribbonFollowed: 0, ribbonStrayed: 0, snifferHunted: false, gambitWon: false },
    relicsTotal: relicCount, keysNeeded: spec.keys, finished: null, portalCooldown: 0, ventCooldown: 0,
  };
  revealAround(state, 3.4);
  state.ribbon = computeRouteHome(state);
  const banner = gambitBanner(state);
  if (banner) state.feed.unshift(banner);
  return state;
}

export function callout(state, text, color = '#ffd873') {
  state.callouts.push({ text, color, t: 0 });
  if (state.callouts.length > 4) state.callouts.shift();
  state.feed.unshift(text);
  state.feed = state.feed.slice(0, 5);
}

export function revealAround(state, radius) {
  const { maze, player } = state;
  const px = Math.floor(player.x), py = Math.floor(player.y);
  const r = Math.ceil(radius);
  for (let y = py - r; y <= py + r; y++) for (let x = px - r; x <= px + r; x++) {
    if (x < 0 || y < 0 || x >= maze.tw || y >= maze.th) continue;
    if (Math.hypot(x + 0.5 - player.x, y + 0.5 - player.y) > radius) continue;
    const i = y * maze.tw + x;
    if (!state.explored[i]) { state.explored[i] = 1; if (maze.grid[i] !== WALL) state.exploredCount++; }
  }
}

export function mapPercent(state) { return Math.round((state.exploredCount / state.floorCount) * 100); }
export function floodFraction(state) { return 1 - Math.max(0, state.tideLeft) / state.tideTotal; }
export function isFlooded(state, x, y) {
  const d = state.distExit[y * state.maze.tw + x];
  return d >= 0 && d / state.maxExitDist < floodFraction(state) * 0.85;
}

function blocked(state, x, y) {
  const { maze } = state;
  const tx = Math.floor(x), ty = Math.floor(y);
  if (tx < 0 || ty < 0 || tx >= maze.tw || ty >= maze.th) return true;
  if (state.collapsed.has(key2(tx, ty))) return true;
  const f = state.features.get(key2(tx, ty));
  if (f && f.type === 'cracked') return !state.player.hammer;
  if (f && f.type === 'exit' && state.player.keys < state.keysNeeded) return true;
  return maze.grid[ty * maze.tw + tx] === WALL;
}

function tryMove(state, dx, dy) {
  const p = state.player, r = 0.3;
  const nx = p.x + dx;
  if (!blocked(state, nx + Math.sign(dx) * r, p.y - r * 0.7) && !blocked(state, nx + Math.sign(dx) * r, p.y + r * 0.7)) p.x = nx;
  const ny = p.y + dy;
  if (!blocked(state, p.x - r * 0.7, ny + Math.sign(dy) * r) && !blocked(state, p.x + r * 0.7, ny + Math.sign(dy) * r)) p.y = ny;
}

export function clickTo(state, tx, ty) {
  const p = state.player;
  const path = findPath(state.maze, Math.floor(p.x), Math.floor(p.y), tx, ty, (x, y) => {
    if (state.collapsed.has(key2(x, y))) return false;
    const f = state.features.get(key2(x, y));
    return !(f && (f.type === 'portalA' || f.type === 'portalB' || f.type === 'spike')) || (x === tx && y === ty);
  });
  if (path && path.length > 1) { state.clickPath = path.slice(1); callout(state, `Route plotted — ${path.length - 1} tiles`, '#a8ffe9'); }
}

export function useFlare(state) {
  const p = state.player;
  if (p.oil < 18) { callout(state, 'Not enough oil for a flare!', '#ff9d9d'); return; }
  p.oil -= 18; state.flareT = 2.2; state.stats.flares++;
  revealAround(state, 7);
  callout(state, 'LANTERN FLARE! Map filled around you', '#ffd873');
  sfx.flare();
}

export function useCompass(state) {
  if (state.player.oil < 8) { callout(state, 'Not enough oil for a compass pulse', '#ff9d9d'); return; }
  state.player.oil -= 8; state.compassT = 6;
  callout(state, 'COMPASS PULSE — follow the green arrow to the ★', '#7dffb0');
  sfx.compass();
}

export function dropChalk(state) {
  const p = state.player;
  if (p.chalk <= 0) { callout(state, 'No chalk left — find a Chalk Cache ✎', '#ff9d9d'); return; }
  p.chalk--;
  state.chalkMarks.add(key2(Math.floor(p.x), Math.floor(p.y)));
  callout(state, `Chalk mark left (${p.chalk} left)`, '#ffffff');
}

// The tide bell: every sluice gate turns, the route home changes.
export function turnSluicesNow(state, byLever = false) {
  const { turned, held } = turnSluiceGates(state);
  state.stats.turns++;
  if (byLever) state.stats.levers++;
  state.sluiceT = state.sluicePeriod;
  state.sluiceWarned = false;
  callout(state, held
    ? `SLUICES TURN ⇄ ${turned} gates flipped (${held} held open underfoot) — route changed!`
    : `SLUICES TURN ⇄ ${turned} gates flipped — the route just changed!`, '#2ee6c8');
  sfx.sluice();
  revealAround(state, 4.2);
  const ribbon = refreshRibbon(state);
  if (ribbon.steps >= 0) callout(state, `✦ ROUTE RIBBON re-threaded — ${ribbon.steps} steps home`, '#ffd873');
}

// Press F: lay a plank bridge over flood water or a collapsed tile ahead.
export function placePlankBridge(state) {
  const p = state.player;
  if (p.planks <= 0) { callout(state, 'No planks — find a Plank Bridge ═ cache', '#ff9d9d'); return; }
  const tx = Math.floor(p.x + Math.cos(p.angle) * 1.05);
  const ty = Math.floor(p.y + Math.sin(p.angle) * 1.05);
  const k = key2(tx, ty);
  const needsBridge = state.collapsed.has(k) || (isFloor(state.maze, tx, ty) && isFlooded(state, tx, ty));
  if (!needsBridge || state.bridged.has(k)) { callout(state, 'Face flood water or a collapse to lay a plank ═', '#ff9d9d'); return; }
  p.planks--; state.stats.bridges++;
  state.collapsed.delete(k);
  state.bridged.add(k);
  callout(state, `PLANK BRIDGE ═ laid (${p.planks} planks left) — cross dry!`, '#d9a05b');
  sfx.crack();
}

function hurt(state, why) {
  if (state.invulnT > 0 || state.finished) return;
  const p = state.player;
  p.hearts--; state.stats.damage++; state.hurtT = 0.7; state.invulnT = 1.6; state.shake = 0.45;
  callout(state, `${why}  ♥ ${Math.max(0, p.hearts)} left`, '#ff6b6b');
  sfx.hurt();
  if (p.hearts <= 0) finishRun(state, false, 'The lantern went out.');
}

function onEnterTile(state, tx, ty) {
  const p = state.player, k = key2(tx, ty);
  state.steps++;
  const seenCount = state.visited.get(k) || 0;
  if (seenCount > 0) state.backtracks++;
  state.visited.set(k, seenCount + 1);
  const f = state.features.get(k);
  if (!f) return;
  const take = (msg, color, sound) => { state.features.delete(k); callout(state, msg, color); if (sound) sound(); };
  switch (f.type) {
    case 'key': p.keys++; take(`SUN KEY ${p.keys}/${state.keysNeeded} ⚷`, '#ffe45e', sfx.key);
      if (p.keys >= state.keysNeeded) callout(state, 'THE TIDE GATE IS OPEN ★ — RUN!', '#7dffb0'); break;
    case 'relic': p.relics++; p.score += 250; take(`RELIC ${p.relics}/${state.relicsTotal}: ${f.label} +250`, '#ff9de2', sfx.relic); break;
    case 'coin': p.coins++; p.score += 50; take(`Brass Coin +50 (${p.coins})`, '#f2c94c', sfx.coin); break;
    case 'oil': p.oil = Math.min(100, p.oil + 40); take('Lantern Oil +40 ◍', '#ffb347', sfx.oil); break;
    case 'heart': p.hearts = Math.min(5, p.hearts + 1); take(`Warm Heart ♥ ${p.hearts}`, '#ff6b6b', sfx.heart); break;
    case 'chalk': p.chalk += 3; take(`Chalk Cache +3 ✎ (${p.chalk})`, '#ffffff', sfx.coin); break;
    case 'hammer': p.hammer = true; take('BRASS HAMMER ⚒ — cracked walls break now', '#d9a05b', sfx.crack); break;
    case 'boots': p.boots = true; take('WADING BOOTS ♞ — water and thorn cannot slow you', '#a3d97e', sfx.heart); break;
    case 'crystal': { const before = mapPercent(state); revealAround(state, 9); take(`ECHO CRYSTAL ◇ map ${before}% → ${mapPercent(state)}%`, '#8ef6ff', sfx.compass); break; }
    case 'compass': state.compassT = 6; take('COMPASS SHRINE ✦ — the way out glows', '#a8ffe9', sfx.compass); break;
    case 'bell': state.checkpoint = [tx, ty]; callout(state, 'CHECKPOINT BELL ♪ rung', '#ffe9a8'); sfx.bell(); break;
    case 'alcove': p.score += 400; state.stats.secret = true; take('SECRET ALCOVE ? +400', '#c39bff', sfx.relic); break;
    case 'mirror': { const w = nearestWarden(state); callout(state, w ? `STILL MIRROR ◐ — a warden is ${Math.round(Math.hypot(w.x - p.x, w.y - p.y))} tiles away` : 'STILL MIRROR ◐ — no warden hunts here', '#e6e6fa'); sfx.compass(); break; }
    case 'spike': hurt(state, 'SHELL SPIKES ✕'); break;
    case 'crumble': setTimeout(() => {}, 0); state.pendingCollapse = k; callout(state, 'CRUMBLING FLOOR ▦ — keep moving!', '#c9a44c'); sfx.crumble(); break;
    case 'portalA': case 'portalB': {
      if (state.portalCooldown > 0) break;
      const twinType = f.type === 'portalA' ? 'portalB' : 'portalA';
      for (const g of state.features.values()) if (g.type === twinType) {
        p.x = g.x + 0.5; p.y = g.y + 0.5; state.portalCooldown = 1.2; state.stats.portals++;
        state.clickPath = []; revealAround(state, 3.4);
        callout(state, 'PORTAL ◎ — the maze folds around you', '#9db4ff'); sfx.portal();
      }
      break; }
    case 'vent': if (state.ventCooldown <= 0) { state.ventCooldown = 1; const a = p.angle; p.x += Math.cos(a) * 1.6; p.y += Math.sin(a) * 1.6; if (blocked(state, p.x, p.y)) { p.x -= Math.cos(a) * 1.6; p.y -= Math.sin(a) * 1.6; } callout(state, 'WIND VENT ≋ gust!', '#d6f5e3'); sfx.flare(); } break;
    case 'lever': if (state.leverCooldown <= 0) { state.leverCooldown = 4; callout(state, 'SLUICE LEVER ⟳ pulled!', '#2ee6c8'); turnSluicesNow(state, true); } break;
    case 'plank': p.planks += 2; take(`PLANK BRIDGE ═ +2 planks (${p.planks}) — F lays one`, '#d9a05b', sfx.coin); break;
    case 'anchor': state.tideLeft += 25; state.tideTotal += 25; take('TIDE ANCHOR ⚓ — tide held back +25s', '#9db4ff', sfx.bell); break;
    case 'salt': { let froze = 0; for (const w of state.wardens) if (Math.hypot(w.x - p.x, w.y - p.y) < 7) { w.stun = Math.max(w.stun || 0, 5); w.path = []; froze++; if (w.state === 'hunt') state.stats.saltStuns++; } take(froze ? `SALT WARD ✜ — ${froze} warden${froze > 1 ? 's' : ''} frozen 5s!` : 'SALT WARD ✜ — no warden near enough to freeze', '#ffffff', sfx.compass); break; }
    case 'moth': p.moth = true; state.moth = { x: p.x, y: p.y, phase: 0 }; take('LANTERN MOTH 🦋 joined you — it flutters toward keys', '#ffe9a8', sfx.relic); break;
    case 'echo': take(`ECHO LANTERN ◉ — your ghost is ${Math.round(echoProgress(state.echo) * 100)}% home. Outrun it!`, '#6be8ff', sfx.compass); break;
    case 'gale': state.galeT = 8; state.stats.gales++; take('GALE SAIL ⛵ — tailwind! Double speed for 8s', '#a8ffe9', sfx.flare); break;
    case 'still': state.tideFreezeT = 12; state.stats.stills++; take('STILLWATER ❄ — the tide clock is frozen 12s', '#bfe9ff', sfx.bell); break;
    case 'beacon': state.beaconLit = true; state.stats.beacons++; revealAround(state, 6); take('KEEPER BEACON ♜ lit — every key and the gate glow on your map', '#ffd873', sfx.relic); break;
    case 'snare': p.oil = Math.max(0, p.oil - 25); state.rootT = 1; state.stats.snares++; state.shake = 0.3; take('BRINE SNARE ⚠ — tangled! -25 oil, rooted 1s', '#ff9d5c', sfx.crumble); break;
    case 'vault': if (p.keys >= state.keysNeeded) { p.score += 600; state.stats.vaults++; take('SUN VAULT ⚿ opened +600 — every key well spent', '#ffe45e', sfx.relic); }
      else callout(state, `SUN VAULT ⚿ sealed — it wants all ${state.keysNeeded} Sun Keys first`, '#ffe45e'); break;
    case 'decoy': state.decoy = { x: tx + 0.5, y: ty + 0.5, t: 7 }; state.stats.decoys++;
      take('DECOY LANTERN ♨ lit — every warden hunts the false keeper!', '#ffb347', sfx.flare); break;
    case 'chart': state.chartT = 18; state.stats.charts++; revealAround(state, 6);
      take('TIDE CHART ▤ — the cyan ring on your map floods next!', '#6be8ff', sfx.compass); break;
    case 'ember': state.emberT = 10; state.stats.embers++;
      take('EMBER CHARM ✺ — thorn and pool cannot slow you for 10s', '#ff7a1a', sfx.flare); break;
    case 'echobell': state.echoSlowT = 10; state.stats.echoBells++;
      take('ECHO BELL ♫ — your echo crawls at half pace for 10s!', '#a8f0ff', sfx.bell); break;
    case 'rope': p.ropes++; take(`KEEPER'S ROPE § in hand (${p.ropes}) — it auto-bridges flood`, '#d9a05b', sfx.coin); break;
    case 'northstar': state.northStar = true; state.compassT = 9999;
      take('NORTH STAR ✧ — the way out always bears, steps home lit', '#ffffff', sfx.relic); break;
    case 'exit': if (p.keys >= state.keysNeeded) finishRun(state, true); break;
  }
}

export function nearestWarden(state) {
  let bestW = null, bestD = 1e9;
  for (const w of state.wardens) { const d = Math.hypot(w.x - state.player.x, w.y - state.player.y); if (d < bestD) { bestD = d; bestW = w; } }
  return bestW;
}

export function checkGoals(state, escaped) {
  const p = state.player, done = new Set();
  if (escaped) done.add('escape');
  if (p.keys >= state.keysNeeded) done.add('keys');
  if (p.relics >= state.relicsTotal) done.add('relics');
  if (escaped && state.time <= state.par) done.add('par');
  if (mapPercent(state) >= 90) done.add('map90');
  if (escaped && state.stats.damage === 0) done.add('untouched');
  if (escaped && state.stats.flares === 0) done.add('dark');
  if (escaped && state.steps <= state.shortest * 1.3 + state.keysNeeded * 40) done.add('efficient');
  if (escaped && state.backtracks < 12) done.add('noretreat');
  if (escaped && state.stats.chased) done.add('warden');
  if (state.stats.secret) done.add('secret');
  if (p.score >= 2500) done.add('rich');
  if (escaped && state.stats.turns >= 3) done.add('sluice');
  if (state.stats.bridges >= 2) done.add('bridge');
  if (escaped && p.moth) done.add('moth');
  if (state.stats.saltStuns >= 1) done.add('salt');
  if (escaped && state.echo && !state.echo.finished) done.add('echo');
  if (state.stats.gales >= 1) done.add('gale');
  if (state.stats.stills >= 1) done.add('still');
  if (state.stats.vaults >= 1) done.add('vault');
  if (escaped && state.stats.ribbonFollowed >= 12 && state.stats.ribbonFollowed >= state.stats.ribbonStrayed * 2) done.add('ribbon');
  if (state.stats.decoyFools >= 1) done.add('decoy');
  if (state.stats.gambitWon) done.add('gambit');
  if (escaped && state.stats.snifferHunted) done.add('sniffer');
  return done;
}

export function finishRun(state, escaped, reason = '') {
  if (state.finished) return;
  const p = state.player;
  let bonus = 0;
  if (escaped) {
    bonus = Math.max(0, Math.round(state.tideLeft)) * 5 + p.hearts * 150 + mapPercent(state) * 4;
    if (state.echo && !state.echo.finished) bonus += 500; // you outran your echo
    p.score += bonus;
  }
  const gambit = settleGambit(state, escaped);
  if (gambit.delta) p.score = Math.max(0, p.score + gambit.delta);
  if (gambit.won) state.stats.gambitWon = true;
  state.goalsDone = checkGoals(state, escaped);
  state.finished = { escaped, reason, bonus, gambitLabel: gambit.label, stars: escaped ? 1 + (state.time <= state.par ? 1 : 0) + (p.relics >= state.relicsTotal ? 1 : 0) : 0 };
  state.screen = escaped ? 'win' : 'lose';
  if (escaped) sfx.win(); else sfx.lose();
}

export function updateRun(state, input, dt) {
  if (state.screen !== 'play' || state.finished) return;
  const p = state.player;
  state.time += dt;
  if (state.tideFreezeT > 0) state.tideFreezeT -= dt;
  else state.tideLeft -= dt;
  state.galeT = Math.max(0, state.galeT - dt);
  state.rootT = Math.max(0, state.rootT - dt);
  state.chartT = Math.max(0, state.chartT - dt);
  state.emberT = Math.max(0, state.emberT - dt);
  state.echoSlowT = Math.max(0, state.echoSlowT - dt);
  if (state.decoy) { state.decoy.t -= dt; if (state.decoy.t <= 0) state.decoy = null; }
  // Scent trail: where the keeper stood, for the Sniffer to read.
  state.trail.push({ x: p.x, y: p.y, t: state.time });
  while (state.trail.length && state.trail[0].t < state.time - 6) state.trail.shift();
  updateEcho(state, state.echoSlowT > 0 ? dt * 0.5 : dt);
  if (state.echo?.finished && !state.echo.announced) {
    state.echo.announced = true;
    callout(state, 'YOUR ECHO REACHED THE GATE ◉ — beat its time next run!', '#6be8ff');
    sfx.bell();
  }
  if (state.tideLeft <= 0) { state.tideLeft = 0; finishRun(state, false, 'The tide took the maze.'); return; }
  for (const c of state.callouts) c.t += dt;
  state.callouts = state.callouts.filter((c) => c.t < 3.2);
  state.flareT = Math.max(0, state.flareT - dt);
  state.compassT = Math.max(0, state.compassT - dt);
  state.hurtT = Math.max(0, state.hurtT - dt);
  state.invulnT = Math.max(0, state.invulnT - dt);
  state.shake = Math.max(0, state.shake - dt);
  state.portalCooldown = Math.max(0, state.portalCooldown - dt);
  state.leverCooldown = Math.max(0, state.leverCooldown - dt);
  // Sluice bell countdown: warn at 3s, then the gates turn.
  state.sluiceT -= dt;
  if (state.sluiceT <= 3 && !state.sluiceWarned && state.sluices.length) {
    state.sluiceWarned = true;
    callout(state, 'SLUICES TURN IN 3 ⇄ — gates flash amber!', '#ffb347');
    sfx.bell();
  }
  if (state.sluiceT <= 0 && state.sluices.length) turnSluicesNow(state);
  // The moth trails the keeper, leaning toward the nearest Sun Key.
  if (state.moth) {
    const m = state.moth; m.phase += dt * 6;
    let tx = p.x - Math.cos(p.angle) * 0.8, ty = p.y - Math.sin(p.angle) * 0.8 - 0.3;
    let bestK = null, bestD = 1e9;
    for (const f of state.features.values()) if (f.type === 'key') {
      const d = Math.hypot(f.x + 0.5 - p.x, f.y + 0.5 - p.y);
      if (d < bestD) { bestD = d; bestK = f; }
    }
    if (bestK) { tx += Math.sign(bestK.x + 0.5 - p.x) * 0.9; ty += Math.sign(bestK.y + 0.5 - p.y) * 0.9; }
    m.x += (tx - m.x) * Math.min(1, dt * 3.2);
    m.y += (ty - m.y) * Math.min(1, dt * 3.2);
  }
  state.ventCooldown = Math.max(0, state.ventCooldown - dt);
  p.oil = Math.max(0, p.oil - dt * 0.55);

  // Cracked wall the player is pushing on, hammer in hand.
  if (p.hammer && (input.dx || input.dy)) {
    const tx = Math.floor(p.x + input.dx * 0.75), ty = Math.floor(p.y + input.dy * 0.75);
    const f = state.features.get(key2(tx, ty));
    if (f && f.type === 'cracked') {
      state.features.delete(key2(tx, ty));
      state.maze.grid[ty * state.maze.tw + tx] = 0;
      state.floorCount++;
      callout(state, 'CRACKED WALL ╳ smashed — shortcut!', '#d9a05b'); sfx.crack();
    }
  }
  // Locked gate feedback when pushing against it.
  if (input.dx || input.dy) {
    const tx = Math.floor(p.x + input.dx * 0.75), ty = Math.floor(p.y + input.dy * 0.75);
    const f = state.features.get(key2(tx, ty));
    if (f && f.type === 'exit' && p.keys < state.keysNeeded && !state.gateWarned) {
      state.gateWarned = true;
      callout(state, `TIDE GATE LOCKED ★ — need ${state.keysNeeded - p.keys} more Sun Key${state.keysNeeded - p.keys > 1 ? 's' : ''} ⚷`, '#ff9d9d');
      sfx.gateLocked();
      setTimeout(() => { state.gateWarned = false; }, 2500);
    }
  }

  let vx = input.dx, vy = input.dy;
  if (!vx && !vy && state.clickPath.length) {
    const [tx, ty] = state.clickPath[0];
    const dx = tx + 0.5 - p.x, dy = ty + 0.5 - p.y;
    if (Math.hypot(dx, dy) < 0.12) state.clickPath.shift();
    else { const m = Math.hypot(dx, dy); vx = dx / m; vy = dy / m; }
  } else if (vx || vy) state.clickPath = [];

  const tileX = Math.floor(p.x), tileY = Math.floor(p.y);
  const here = state.features.get(key2(tileX, tileY));
  let speed = 4.3;
  if (state.galeT > 0) speed = 8.2; // Gale Sail tailwind
  if (state.rootT > 0) speed = 0;   // Brine Snare has you tangled
  if (input.sprint && p.oil > 0 && state.rootT <= 0) { speed = Math.max(speed, 6.4); p.oil = Math.max(0, p.oil - dt * 6); }
  if (!p.boots && state.emberT <= 0 && here && (here.type === 'thorn' || here.type === 'pool')) speed *= 0.45;
  if (!p.boots && isFlooded(state, tileX, tileY) && !state.bridged.has(key2(tileX, tileY))) speed *= 0.62;
  p.moving = !!(vx || vy);
  if (p.moving) {
    const m = Math.hypot(vx, vy) || 1;
    p.angle = Math.atan2(vy, vx);
    tryMove(state, (vx / m) * speed * dt, (vy / m) * speed * dt);
    p.stepPhase += dt * speed * 2.2;
    if (Math.random() < dt * 3) { if (isFlooded(state, tileX, tileY)) sfx.splash(); else sfx.step(); }
  }
  const ntx = Math.floor(p.x), nty = Math.floor(p.y), nk = key2(ntx, nty);
  if (nk !== state.lastTile) {
    if (state.pendingCollapse && state.pendingCollapse !== nk) {
      state.collapsed.add(state.pendingCollapse);
      state.features.delete(state.pendingCollapse);
      state.pendingCollapse = null;
    }
    state.lastTile = nk;
    // A rope in hand bridges the first flood tile you step onto.
    if (p.ropes > 0 && isFlooded(state, ntx, nty) && !state.bridged.has(nk)) {
      p.ropes--; state.stats.ropesUsed++; state.bridged.add(nk); state.stats.bridges++;
      callout(state, `KEEPER'S ROPE § thrown — flood bridged (${p.ropes} ropes left)`, '#d9a05b'); sfx.crack();
    }
    onEnterTile(state, ntx, nty);
    refreshRibbon(state);
  }
  revealAround(state, state.flareT > 0 ? 6.5 : 3.4 + (p.oil > 50 ? 0.5 : 0));

  // Wardens: prowl until close, then hunt along the shortest route.
  for (const w of state.wardens) {
    if (w.stun > 0) { w.stun -= dt; continue; }
    const d = Math.hypot(w.x - p.x, w.y - p.y);
    // Three hunts: Hunter charges from afar, Ambusher cuts ahead of your
    // run, Patroller only charges when you cross its beat.
    const huntRange = w.kind === 'patroller' ? 3 : w.kind === 'sniffer' ? 8 : 5.5;
    w.state = state.decoy || d < huntRange ? 'hunt' : 'prowl';
    if (w.kind === 'sniffer' && w.state === 'hunt' && !state.decoy) state.stats.snifferHunted = true;
    if (state.decoy && Math.hypot(w.x - state.decoy.x, w.y - state.decoy.y) < 1.6 && d > 4) state.stats.decoyFools = Math.max(state.stats.decoyFools, 1);
    if (w.state === 'hunt') {
      state.stats.chased = true;
      if (d < 3.2 && Math.random() < dt * 0.7) { callout(state, 'WARDEN CLOSE ☠ — RUN!', '#ff5e5e'); sfx.wardenNear(); }
    }
    w.repath -= dt;
    if (w.repath <= 0) {
      w.repath = 0.45;
      let target = null;
      if (state.decoy) target = [Math.floor(state.decoy.x), Math.floor(state.decoy.y)];
      else if (w.state === 'hunt' && w.kind === 'sniffer') {
        // The Sniffer reads your scent: it hunts where you stood 4s ago.
        const scent = state.trail.find((s2) => s2.t >= state.time - 4) || state.trail[0];
        target = scent ? [Math.floor(scent.x), Math.floor(scent.y)] : [Math.floor(p.x), Math.floor(p.y)];
      }
      else if (w.state === 'hunt' && w.kind === 'ambusher') {
        // Aim where the keeper is heading, not where they stand.
        const ax = Math.floor(p.x + Math.cos(p.angle) * 4), ay = Math.floor(p.y + Math.sin(p.angle) * 4);
        target = isFloor(state.maze, ax, ay) ? [ax, ay] : [Math.floor(p.x), Math.floor(p.y)];
      } else if (w.state === 'hunt') target = [Math.floor(p.x), Math.floor(p.y)];
      else if (w.kind === 'patroller') {
        if (!w.path.length) w.beat = 1 - (w.beat || 0);
        target = w.beat ? state.start : (w.home || state.start);
      }
      if (target) w.path = (findPath(state.maze, Math.floor(w.x), Math.floor(w.y), target[0], target[1],
        (x, y) => !state.collapsed.has(key2(x, y))) || []).slice(1);
    }
    if (w.path.length) {
      const [tx, ty] = w.path[0];
      const dx = tx + 0.5 - w.x, dy = ty + 0.5 - w.y, m = Math.hypot(dx, dy);
      if (m < 0.1) w.path.shift();
      else { const sp = w.speed * (w.state === 'hunt' ? 1 : 0.55); w.x += (dx / m) * sp * dt; w.y += (dy / m) * sp * dt; }
    }
    if (d < 0.55 && state.invulnT <= 0) {
      w.stun = 3; w.path = []; // the warden gloats; you get a head start
      hurt(state, 'THE WARDEN CAUGHT YOU ☠');
      if (!state.finished) {
        p.x = state.checkpoint[0] + 0.5; p.y = state.checkpoint[1] + 0.5;
        state.clickPath = [];
        callout(state, 'Back at the checkpoint bell ♪', '#ffe9a8');
      }
    }
  }
  if (!state.finished) state.goalsDone = checkGoals(state, false);
}

export function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
