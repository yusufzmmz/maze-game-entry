// First-person lantern view: a small raycaster so the same maze reads in
// 3D as well as on the map. Walls shade by distance and side; the exit
// star and nearby keys glow through the dark as beacons.

import { THEMES } from './data.js';
import { WALL } from './maze.js';
import { roundRect } from './render-map.js';

export function drawLanternEye(ctx, state, x, y, w, h, now) {
  const { maze, player } = state;
  const theme = THEMES[state.themeIndex];
  ctx.save();
  ctx.beginPath(); roundRect(ctx, x, y, w, h, 10); ctx.clip();
  const sky = ctx.createLinearGradient(x, y, x, y + h);
  sky.addColorStop(0, '#0a1622'); sky.addColorStop(0.52, '#17303e');
  sky.addColorStop(0.54, '#2c2118'); sky.addColorStop(1, '#120d08');
  ctx.fillStyle = sky; ctx.fillRect(x, y, w, h);

  const fov = 1.15, rays = 110, colW = w / rays;
  const depths = new Float32Array(rays);
  for (let i = 0; i < rays; i++) {
    const a = player.angle - fov / 2 + (i / rays) * fov;
    const hit = castRay(state, a);
    const corrected = Math.max(0.08, hit.dist * Math.cos(a - player.angle));
    depths[i] = corrected;
    const wallH = Math.min(h * 1.6, (h * 0.92) / corrected);
    const top = y + (h - wallH) / 2;
    const shade = Math.max(0.18, 1 - corrected / 11) * (hit.side ? 0.72 : 1);
    ctx.fillStyle = shadeColor(hit.cracked ? '#8a6a4a' : theme.wallTop, shade);
    ctx.fillRect(x + i * colW, top, colW + 1, wallH);
    ctx.fillStyle = shadeColor(theme.wall, shade * 0.75);
    ctx.fillRect(x + i * colW, top + wallH * 0.72, colW + 1, wallH * 0.28);
    // Brick courses and a lit cap so a close wall still reads as a wall.
    ctx.fillStyle = `rgba(0,0,0,${0.35 * shade})`;
    for (let course = 1; course < 5; course++) ctx.fillRect(x + i * colW, top + (wallH * course) / 5, colW + 1, Math.max(1, wallH * 0.012));
    if ((hit.tx + hit.ty) % 2 === 0) ctx.fillRect(x + i * colW, top, 1, wallH);
    ctx.fillStyle = `rgba(255,214,110,${0.5 * shade})`;
    ctx.fillRect(x + i * colW, top, colW + 1, Math.max(2, wallH * 0.03));
    if (hit.dist < 7 && (hit.tx + hit.ty) % 2 === 0) {
      ctx.fillStyle = `rgba(255,214,110,${0.10 * shade})`;
      ctx.fillRect(x + i * colW, top, colW + 1, 3);
    }
  }

  // Beacons: exit star, keys, wardens — projected, depth-checked.
  const beacons = [];
  for (const f of state.features.values()) {
    if (f.type === 'exit') beacons.push({ x: f.x + 0.5, y: f.y + 0.5, glyph: '★', color: '#7dffb0', label: 'EXIT' });
    else if (f.type === 'key') beacons.push({ x: f.x + 0.5, y: f.y + 0.5, glyph: '⚷', color: '#ffe45e', label: 'KEY' });
    else if (f.type === 'relic') beacons.push({ x: f.x + 0.5, y: f.y + 0.5, glyph: '◆', color: '#ff9de2', label: 'RELIC' });
  }
  for (const wd of state.wardens) beacons.push({ x: wd.x, y: wd.y, glyph: '☠', color: '#ff5e5e', label: 'WARDEN' });
  for (const b of beacons) {
    const dx = b.x - player.x, dy = b.y - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 12 || dist < 0.4) continue;
    let rel = Math.atan2(dy, dx) - player.angle;
    while (rel > Math.PI) rel -= Math.PI * 2;
    while (rel < -Math.PI) rel += Math.PI * 2;
    if (Math.abs(rel) > fov / 2) continue;
    const col = Math.floor(((rel + fov / 2) / fov) * rays);
    if (depths[col] < dist - 0.6 && b.label !== 'EXIT') continue; // hidden behind a wall
    const sx = x + ((rel + fov / 2) / fov) * w;
    const size = Math.max(13, Math.min(44, 90 / dist)) * (1 + Math.sin(now / 300) * 0.08);
    const sy = y + h / 2 - size * 0.4;
    ctx.font = `bold ${size}px Georgia`; ctx.textAlign = 'center';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.8)';
    ctx.strokeText(b.glyph, sx, sy); ctx.fillStyle = b.color; ctx.fillText(b.glyph, sx, sy);
    ctx.font = `bold ${Math.max(10, size * 0.42)}px Georgia`;
    ctx.strokeText(b.label, sx, sy + size * 0.55); ctx.fillText(b.label, sx, sy + size * 0.55);
  }

  // Lantern vignette + held lantern.
  const grad = ctx.createRadialGradient(x + w / 2, y + h / 2, h * 0.2, x + w / 2, y + h / 2, w * 0.62);
  grad.addColorStop(0, 'rgba(255,200,90,0.10)'); grad.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = grad; ctx.fillRect(x, y, w, h);
  const lx = x + w - 42, ly = y + h - 40 + Math.sin(now / 420) * 3;
  ctx.fillStyle = 'rgba(255,214,110,0.25)'; ctx.beginPath(); ctx.arc(lx, ly, 30, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffd873'; ctx.beginPath(); ctx.arc(lx, ly, 11, 0, 7); ctx.fill();
  ctx.strokeStyle = '#7a5a12'; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = '#7a5a12'; ctx.beginPath(); ctx.arc(lx, ly - 14, 8, Math.PI, 0); ctx.stroke();

  ctx.fillStyle = '#ffd873'; ctx.font = 'bold 15px Georgia'; ctx.textAlign = 'left';
  ctx.fillText('LANTERN EYE — first-person', x + 12, y + 22);
  ctx.restore();
  ctx.strokeStyle = '#c9a44c'; ctx.lineWidth = 1.5; roundRect(ctx, x, y, w, h, 10); ctx.stroke();
}

function castRay(state, angle) {
  const { maze, player } = state;
  const dx = Math.cos(angle), dy = Math.sin(angle);
  let tx = Math.floor(player.x), ty = Math.floor(player.y);
  const stepX = dx > 0 ? 1 : -1, stepY = dy > 0 ? 1 : -1;
  const deltaX = Math.abs(1 / (dx || 1e-9)), deltaY = Math.abs(1 / (dy || 1e-9));
  let sideX = dx > 0 ? (tx + 1 - player.x) * deltaX : (player.x - tx) * deltaX;
  let sideY = dy > 0 ? (ty + 1 - player.y) * deltaY : (player.y - ty) * deltaY;
  let side = 0, dist = 0;
  for (let i = 0; i < 64; i++) {
    if (sideX < sideY) { dist = sideX; sideX += deltaX; tx += stepX; side = 0; }
    else { dist = sideY; sideY += deltaY; ty += stepY; side = 1; }
    if (tx < 0 || ty < 0 || tx >= maze.tw || ty >= maze.th) break;
    if (maze.grid[ty * maze.tw + tx] === WALL) {
      return { dist, side, tx, ty, cracked: state.features.get(`${tx},${ty}`)?.type === 'cracked' };
    }
  }
  return { dist: 24, side, tx, ty, cracked: false };
}

function shadeColor(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, ((n >> 16) & 255) * f), g = Math.min(255, ((n >> 8) & 255) * f), b = Math.min(255, (n & 255) * f);
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}
