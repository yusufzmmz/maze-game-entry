// The Route Ribbon: a gold thread that always shows the live way out.
// It re-threads itself whenever the maze changes under you — sluice gates
// turn, flood water rises, a floor collapses, a warden takes a beat — and
// it counts your steps home, so a wrong turn is never free: the ribbon
// visibly lengthens and the number beside WAY OUT grows. Tools change the
// route (a lever turn can shorten it by ten steps); the echo race punishes
// you for not taking it. Weighted search: flood and warden ground cost
// extra, shut sluices and collapses are walls, the exit is the goal.

import { WALL } from './maze.js';

const key2 = (x, y) => `${x},${y}`;

// Where the ribbon aims: the nearest Sun Key still missing, else the gate.
// The way out is "worth finding" in stages, and the ribbon says which.
export function ribbonTarget(state) {
  if (state.player.keys < state.keysNeeded) {
    let best = null, bestD = 1e9;
    for (const f of state.features.values()) {
      if (f.type !== 'key') continue;
      const d = Math.hypot(f.x + 0.5 - state.player.x, f.y + 0.5 - state.player.y);
      if (d < bestD) { bestD = d; best = f; }
    }
    if (best) return { x: best.x, y: best.y, label: 'NEXT SUN KEY ⚷', isExit: false };
  }
  return { x: state.exit[0], y: state.exit[1], label: 'WAY OUT ★', isExit: true };
}

function tileCost(state, x, y) {
  let c = 1;
  const f = state.features.get(key2(x, y));
  if (f && (f.type === 'spike' || f.type === 'snare')) c += 9;
  if (f && (f.type === 'thorn' || f.type === 'pool')) c += 2;
  if (state.distExit && state.maxExitDist > 0) {
    const d = state.distExit[y * state.maze.tw + x];
    const floodFrac = 1 - Math.max(0, state.tideLeft) / Math.max(1, state.tideTotal);
    if (d >= 0 && d / state.maxExitDist < floodFrac * 0.85 && !state.bridged.has(key2(x, y))) c += 4;
  }
  for (const w of state.wardens) {
    if (w.stun > 0) continue;
    const d = Math.hypot(w.x - (x + 0.5), w.y - (y + 0.5));
    if (d < 3) c += (3 - d) * 5;
  }
  return c;
}

function passable(state, x, y, throughShutGates = false) {
  const { maze } = state;
  if (x < 0 || y < 0 || x >= maze.tw || y >= maze.th) return false;
  if (maze.grid[y * maze.tw + x] === WALL) return false;
  if (state.collapsed.has(key2(x, y))) return false;
  const f = state.features.get(key2(x, y));
  if (f && f.type === 'sluice' && !f.open && !throughShutGates) return false;
  return true;
}

// Dijkstra from the keeper to the ribbon target over live ground.
export function computeRouteHome(state) {
  const threaded = threadRibbon(state, false);
  // Every gate shut on you? The ribbon threads the route the next bell
  // will open, rather than leaving the keeper with no way out at all.
  return threaded.steps >= 0 ? threaded : threadRibbon(state, true);
}

function threadRibbon(state, throughShutGates) {
  const { maze, player } = state;
  const target = ribbonTarget(state);
  const sx = Math.floor(player.x), sy = Math.floor(player.y);
  const cost = new Float64Array(maze.tw * maze.th).fill(Infinity);
  const prev = new Int32Array(maze.tw * maze.th).fill(-2);
  const start = sy * maze.tw + sx;
  cost[start] = 0; prev[start] = -1;
  const open = [start];
  while (open.length) {
    let bestI = 0;
    for (let i = 1; i < open.length; i++) if (cost[open[i]] < cost[open[bestI]]) bestI = i;
    const cur = open.splice(bestI, 1)[0];
    const cx = cur % maze.tw, cy = (cur / maze.tw) | 0;
    if (cx === target.x && cy === target.y) break;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx, ny = cy + dy;
      if (!passable(state, nx, ny, throughShutGates)) continue;
      const ni = ny * maze.tw + nx;
      const nc = cost[cur] + tileCost(state, nx, ny);
      if (nc < cost[ni]) { cost[ni] = nc; prev[ni] = cur; open.push(ni); }
    }
  }
  const goal = target.y * maze.tw + target.x;
  if (prev[goal] === -2) return { path: [], steps: -1, label: target.label, isExit: target.isExit };
  const path = [];
  for (let cur = goal; cur !== -1; cur = prev[cur]) path.push([cur % maze.tw, (cur / maze.tw) | 0]);
  path.reverse();
  return { path, steps: path.length - 1, label: target.label, isExit: target.isExit };
}

// Re-thread the ribbon and score the step you just took: following it
// shortens steps-home; a wrong turn lengthens them, counted live.
export function refreshRibbon(state) {
  const before = state.ribbon?.steps ?? -1;
  const next = computeRouteHome(state);
  if (before >= 0 && next.steps >= 0 && state.ribbon?.label === next.label) {
    if (next.steps < before) state.stats.ribbonFollowed++;
    else if (next.steps > before) state.stats.ribbonStrayed++;
  }
  state.ribbon = next;
  return next;
}

export function stepsHomeLabel(state) {
  const r = state.ribbon;
  if (!r || r.steps < 0) return '✦ WAY OUT ★ — ribbon searching…';
  return r.isExit ? `✦ ${r.label} — ${r.steps} steps home · ribbon` : `✦ ${r.label} — ${r.steps} steps · ribbon`;
}

// Draw the ribbon on the maze: a gold dotted thread with chevrons pointing
// home, bright enough to follow at thumbnail size, under the actors.
export function drawRouteRibbon(ctx, state, tile, ox, oy, now) {
  const r = state.ribbon;
  if (!r || r.path.length < 2) return;
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(60,32,0,0.95)';
  ctx.lineWidth = Math.max(6, tile * 0.42);
  ctx.setLineDash([0.1, tile * 0.52]);
  ctx.beginPath();
  r.path.forEach(([x, y], i) => {
    const cx = ox + (x + 0.5) * tile, cy = oy + (y + 0.5) * tile;
    if (i === 0) ctx.moveTo(cx, cy); else ctx.lineTo(cx, cy);
  });
  ctx.stroke();
  ctx.strokeStyle = state.northStar ? '#ffe45e' : '#ff9d00';
  ctx.lineWidth = Math.max(3.6, tile * 0.27);
  ctx.lineDashOffset = -(now / 90) % (tile * 0.52);
  ctx.stroke();
  ctx.setLineDash([]);
  // Chevrons every few tiles, all pointing home.
  ctx.fillStyle = '#ff9d00';
  ctx.strokeStyle = 'rgba(90,60,0,0.9)'; ctx.lineWidth = 1.6;
  for (let i = 3; i < r.path.length - 1; i += 4) {
    const [ax, ay] = r.path[i], [bx, by] = r.path[i + 1];
    const cx = ox + (ax + 0.5) * tile, cy = oy + (ay + 0.5) * tile;
    const a = Math.atan2(by - ay, bx - ax), s = tile * 0.3;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * s, cy + Math.sin(a) * s);
    ctx.lineTo(cx + Math.cos(a + 2.5) * s, cy + Math.sin(a + 2.5) * s);
    ctx.lineTo(cx + Math.cos(a - 2.5) * s, cy + Math.sin(a - 2.5) * s);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}
