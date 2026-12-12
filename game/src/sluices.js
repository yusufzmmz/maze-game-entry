// Sluice gates: the turning maze. A set of wall tiles between corridors
// that flip open/shut together on the tide bell (and whenever a keeper
// steps on a Sluice Lever), so the route home keeps changing under you.
// Gates are chosen so the maze stays fully connected in BOTH states:
// a turn can lengthen your route and strand a warden, never seal you in.

import { WALL, FLOOR, isFloor, distanceField } from './maze.js';

const key2 = (x, y) => `${x},${y}`;

// Every floor tile reachable from the shrine with the gates as they stand?
function fullyConnected(maze, start) {
  const dist = distanceField(maze, start[0], start[1]);
  for (let y = 0; y < maze.th; y++) for (let x = 0; x < maze.tw; x++) {
    if (maze.grid[y * maze.tw + x] === FLOOR && dist[y * maze.tw + x] < 0) return false;
  }
  return true;
}

// Pick `count` gate tiles, half starting open, half shut. Retries until
// both the standing state and the turned state keep the maze connected.
export function chooseSluiceGates(maze, rng, count, start, exit) {
  const candidates = [];
  for (let y = 2; y < maze.th - 2; y++) for (let x = 2; x < maze.tw - 2; x++) {
    if (maze.grid[y * maze.tw + x] !== WALL) continue;
    const horiz = isFloor(maze, x - 1, y) && isFloor(maze, x + 1, y);
    const vert = isFloor(maze, x, y - 1) && isFloor(maze, x, y + 1);
    if (horiz === vert) continue; // a gate joins exactly two corridors
    if (Math.hypot(x - start[0], y - start[1]) < 4) continue;
    if (Math.hypot(x - exit[0], y - exit[1]) < 3) continue;
    candidates.push([x, y]);
  }
  for (let attempt = 0; attempt < 60; attempt++) {
    const pool = rng.shuffle([...candidates]);
    const gates = [];
    for (const [x, y] of pool) {
      if (gates.length >= count) break;
      if (gates.some(([gx, gy]) => Math.abs(gx - x) + Math.abs(gy - y) < 5)) continue;
      gates.push([x, y]);
    }
    if (gates.length < Math.min(count, 4)) continue;
    // Half open, half shut, alternating so both states mix the maze.
    const open = gates.map((_, i) => i % 2 === 0);
    const apply = (flip) => gates.forEach(([x, y], i) => {
      maze.grid[y * maze.tw + x] = (open[i] !== flip) ? FLOOR : WALL;
    });
    apply(false);
    const standingOk = fullyConnected(maze, start);
    apply(true);
    const turnedOk = fullyConnected(maze, start);
    apply(false);
    if (standingOk && turnedOk) {
      return gates.map(([x, y], i) => ({ x, y, open: open[i] }));
    }
  }
  // Fallback: no gates rather than a maze that can seal itself.
  return [];
}

// Flip every gate. A gate never shuts on the keeper or a warden standing
// in it — that one waits for the next turn, so nobody is crushed or stuck.
export function turnSluiceGates(state) {
  let turned = 0, held = 0;
  for (const g of state.sluices) {
    const occupied =
      (Math.floor(state.player.x) === g.x && Math.floor(state.player.y) === g.y) ||
      state.wardens.some((w) => Math.floor(w.x) === g.x && Math.floor(w.y) === g.y);
    if (occupied && g.open) { held++; continue; }
    g.open = !g.open;
    state.maze.grid[g.y * state.maze.tw + g.x] = g.open ? FLOOR : WALL;
    const f = state.features.get(key2(g.x, g.y));
    if (f) f.open = g.open;
    turned++;
  }
  for (const w of state.wardens) { w.path = []; w.repath = 0; }
  state.clickPath = [];
  return { turned, held };
}

export function sluiceGateAt(state, x, y) {
  return state.sluices.find((g) => g.x === x && g.y === y) || null;
}
