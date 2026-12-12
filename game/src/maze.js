// Maze growing and route-finding.
// A maze is a tile grid: odd coordinates are rooms, even ones are walls
// until carved. Recursive backtracker + braiding (extra loops, so a wrong
// turn is a choice with a cost, never a single forced corridor).

import { makeRng } from './rng.js';

export const WALL = 1, FLOOR = 0;

export function generateMaze(cellsW, cellsH, seed) {
  const rng = makeRng(seed);
  const tw = cellsW * 2 + 1, th = cellsH * 2 + 1;
  const grid = new Uint8Array(tw * th).fill(WALL);
  const seen = new Uint8Array(cellsW * cellsH);
  const stack = [[0, 0]];
  seen[0] = 1; grid[1 * tw + 1] = FLOOR;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  while (stack.length) {
    const [cx, cy] = stack[stack.length - 1];
    const options = dirs.filter(([dx, dy]) => {
      const nx = cx + dx, ny = cy + dy;
      return nx >= 0 && ny >= 0 && nx < cellsW && ny < cellsH && !seen[ny * cellsW + nx];
    });
    if (!options.length) { stack.pop(); continue; }
    const [dx, dy] = rng.pick(options);
    const nx = cx + dx, ny = cy + dy;
    grid[(cy * 2 + 1 + dy) * tw + (cx * 2 + 1 + dx)] = FLOOR;      // wall between
    grid[(ny * 2 + 1) * tw + (nx * 2 + 1)] = FLOOR;                // next room
    seen[ny * cellsW + nx] = 1;
    stack.push([nx, ny]);
  }
  // Braid: knock through some dead-end walls so loops exist to gamble on.
  let braided = 0;
  for (let y = 1; y < th - 1; y++) for (let x = 1; x < tw - 1; x++) {
    if (grid[y * tw + x] !== WALL) continue;
    const horiz = grid[y * tw + x - 1] === FLOOR && grid[y * tw + x + 1] === FLOOR;
    const vert = grid[(y - 1) * tw + x] === FLOOR && grid[(y + 1) * tw + x] === FLOOR;
    if ((horiz !== vert) && rng.next() < 0.16) { grid[y * tw + x] = FLOOR; braided++; }
  }
  return { grid, tw, th, cellsW, cellsH, braided, rng };
}

export function isFloor(maze, x, y) {
  return x >= 0 && y >= 0 && x < maze.tw && y < maze.th && maze.grid[y * maze.tw + x] === FLOOR;
}

// Breadth-first distances over floor tiles; -1 means unreachable.
export function distanceField(maze, sx, sy, passable = null) {
  const dist = new Int32Array(maze.tw * maze.th).fill(-1);
  const queue = [sy * maze.tw + sx];
  dist[sy * maze.tw + sx] = 0;
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head], cx = cur % maze.tw, cy = (cur / maze.tw) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx, ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= maze.tw || ny >= maze.th) continue;
      const ni = ny * maze.tw + nx;
      if (dist[ni] !== -1 || maze.grid[ni] !== FLOOR) continue;
      if (passable && !passable(nx, ny)) continue;
      dist[ni] = dist[cur] + 1;
      queue.push(ni);
    }
  }
  return dist;
}

// Shortest tile path from A to B (inclusive), or null.
export function findPath(maze, sx, sy, tx, ty, passable = null) {
  const prev = new Int32Array(maze.tw * maze.th).fill(-2);
  const queue = [sy * maze.tw + sx];
  prev[sy * maze.tw + sx] = -1;
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head], cx = cur % maze.tw, cy = (cur / maze.tw) | 0;
    if (cx === tx && cy === ty) break;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx, ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= maze.tw || ny >= maze.th) continue;
      const ni = ny * maze.tw + nx;
      if (prev[ni] !== -2 || maze.grid[ni] !== FLOOR) continue;
      if (passable && !passable(nx, ny)) continue;
      prev[ni] = cur;
      queue.push(ni);
    }
  }
  const target = ty * maze.tw + tx;
  if (prev[target] === -2) return null;
  const path = [];
  for (let cur = target; cur !== -1; cur = prev[cur]) path.push([cur % maze.tw, (cur / maze.tw) | 0]);
  return path.reverse();
}

// Dead ends make the best hiding places for keys, relics and secrets.
export function deadEnds(maze) {
  const out = [];
  for (let y = 1; y < maze.th - 1; y += 2) for (let x = 1; x < maze.tw - 1; x += 2) {
    let open = 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (isFloor(maze, x + dx, y + dy)) open++;
    if (open === 1) out.push([x, y]);
  }
  return out;
}

export function floorTiles(maze) {
  const out = [];
  for (let y = 0; y < maze.th; y++) for (let x = 0; x < maze.tw; x++)
    if (maze.grid[y * maze.tw + x] === FLOOR) out.push([x, y]);
  return out;
}
