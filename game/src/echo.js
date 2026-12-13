// The Echo Keeper: a ghost of you running the perfect route — shrine to
// every Sun Key to the Tide Gate — at a steady, beatable pace. It is the
// run's second clock: the tide says "hurry", the echo says "hurry better".
// Wrong turns cost you the race in plain sight; shortcuts and Gale Sails
// win it back. The echo never collides, never hurts you, and is drawn big
// and cyan so the race reads at a glance, even shrunk.

import { findPath } from './maze.js';

// Greedy perfect route: nearest key first, then the gate. Sluice gates
// may shut on the echo's route — it ghosts through, because it is the
// route as the maze was drawn, and you must beat it in the maze as it is.
export function buildEchoRoute(maze, start, keyTiles, exit) {
  const remaining = keyTiles.map(([x, y]) => [x, y]);
  const route = [[start[0], start[1]]];
  let cx = start[0], cy = start[1];
  while (remaining.length) {
    let bestI = 0, bestPath = null;
    for (let i = 0; i < remaining.length; i++) {
      const p = findPath(maze, cx, cy, remaining[i][0], remaining[i][1]);
      if (p && (!bestPath || p.length < bestPath.length)) { bestPath = p; bestI = i; }
    }
    if (!bestPath) break;
    route.push(...bestPath.slice(1));
    [cx, cy] = remaining.splice(bestI, 1)[0];
  }
  const home = findPath(maze, cx, cy, exit[0], exit[1]);
  if (home) route.push(...home.slice(1));
  return route;
}

export function createEcho(maze, start, keyTiles, exit, parSeconds) {
  const route = buildEchoRoute(maze, start, keyTiles, exit);
  return {
    route,
    // Tiles per second: the echo finishes near par, a touch slower in
    // Echo Race mode's favour of the player is NOT given — par is par.
    speed: Math.max(1.6, route.length / Math.max(20, parSeconds * 0.92)),
    dist: 0,            // tiles travelled along the route
    x: start[0] + 0.5, y: start[1] + 0.5,
    finished: false, finishTime: null, announced: false,
  };
}

export function echoProgress(echo) {
  if (!echo || echo.route.length < 2) return 0;
  return Math.min(1, echo.dist / (echo.route.length - 1));
}

// Your progress on the same yardstick: keys held share + closeness to
// the next objective, so the race bar compares like with like.
export function keeperProgress(state) {
  const p = state.player;
  if (state.finished?.escaped) return 1;
  const keyShare = state.keysNeeded ? p.keys / state.keysNeeded : 1;
  // Keys are 80% of the race; the last 20% is closing on the gate itself,
  // measured on the maze's own distance field — never a free 100%.
  const tx = Math.floor(p.x), ty = Math.floor(p.y);
  const d = state.distExit?.[ty * state.maze.tw + tx];
  const closeness = d >= 0 && state.maxExitDist > 0 ? 1 - d / state.maxExitDist : 0;
  return Math.min(0.99, keyShare * 0.8 + (p.keys >= state.keysNeeded ? closeness * 0.2 : closeness * 0.05));
}

export function updateEcho(state, dt) {
  const echo = state.echo;
  if (!echo || echo.finished || state.finished) return;
  echo.dist += echo.speed * dt;
  const total = echo.route.length - 1;
  if (echo.dist >= total) {
    echo.dist = total;
    echo.finished = true;
    echo.finishTime = state.time;
    const [ex, ey] = echo.route[total];
    echo.x = ex + 0.5; echo.y = ey + 0.5;
    return;
  }
  const i = Math.floor(echo.dist);
  const frac = echo.dist - i;
  const [ax, ay] = echo.route[i];
  const [bx, by] = echo.route[Math.min(total, i + 1)];
  echo.x = ax + 0.5 + (bx - ax) * frac;
  echo.y = ay + 0.5 + (by - ay) * frac;
}

// Stage the echo at a chosen share of its route (screenshot staging and
// the "echo is ahead" callout share this one honest placement).
export function placeEchoAt(echo, share) {
  const total = echo.route.length - 1;
  echo.dist = Math.max(0, Math.min(total, share * total));
  const i = Math.min(total - 1, Math.floor(echo.dist));
  const frac = echo.dist - i;
  const [ax, ay] = echo.route[i];
  const [bx, by] = echo.route[i + 1];
  echo.x = ax + 0.5 + (bx - ax) * frac;
  echo.y = ay + 0.5 + (by - ay) * frac;
}
