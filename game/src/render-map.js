// Top-down rendering: the maze you can see, the lantern light, the trail
// you walked, and the map that fills gold as you explore.

import { TILES, THEMES } from './data.js';
import { WALL } from './maze.js';
import { isFlooded, mapPercent } from './engine.js';

export const LAYOUT = {
  top: { x: 0, y: 0, w: 1280, h: 64 },
  maze: { x: 16, y: 76, w: 784, h: 556 },
  side: { x: 812, y: 76, w: 452, h: 556 },
  bottom: { x: 16, y: 644, w: 1248, h: 60 },
};

const tileById = Object.fromEntries(TILES.map((t) => [t.id, t]));

export function mazeGeometry(state) {
  const { maze } = state, box = LAYOUT.maze;
  const tile = Math.min(box.w / maze.tw, box.h / maze.th);
  return { tile, ox: box.x + (box.w - tile * maze.tw) / 2, oy: box.y + (box.h - tile * maze.th) / 2 };
}

export function screenToTile(state, px, py) {
  const { tile, ox, oy } = mazeGeometry(state);
  return [Math.floor((px - ox) / tile), Math.floor((py - oy) / tile)];
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
export { roundRect };

export function drawMaze(ctx, state, now) {
  const { maze, player } = state;
  const theme = THEMES[state.themeIndex];
  const { tile, ox, oy } = mazeGeometry(state);
  const box = LAYOUT.maze;
  ctx.save();
  if (state.shake > 0) ctx.translate((Math.random() - 0.5) * 8 * state.shake, (Math.random() - 0.5) * 8 * state.shake);
  ctx.fillStyle = '#08141d'; roundRect(ctx, box.x - 4, box.y - 4, box.w + 8, box.h + 8, 12); ctx.fill();
  ctx.strokeStyle = '#c9a44c'; ctx.lineWidth = 2; ctx.stroke();

  for (let y = 0; y < maze.th; y++) for (let x = 0; x < maze.tw; x++) {
    const i = y * maze.tw + x, seen = state.explored[i];
    const px = ox + x * tile, py = oy + y * tile;
    if (maze.grid[i] === WALL) {
      const cracked = state.features.get(`${x},${y}`)?.type === 'cracked';
      ctx.fillStyle = !seen ? '#12242f' : cracked ? '#8a6a4a' : theme.wall;
      ctx.fillRect(px, py, tile + 0.5, tile + 0.5);
      if (seen) { ctx.fillStyle = cracked ? '#b08968' : theme.wallTop; ctx.fillRect(px, py, tile + 0.5, Math.max(2, tile * 0.28)); }
      if (cracked && seen) drawGlyph(ctx, '╳', px + tile / 2, py + tile / 2, tile, '#ffe9a8');
    } else {
      ctx.fillStyle = !seen ? '#0d1c26' : ((x + y) % 2 ? theme.floor : theme.floorAlt);
      ctx.fillRect(px, py, tile + 0.5, tile + 0.5);
      if (seen && state.visited.has(`${x},${y}`)) {
        ctx.fillStyle = 'rgba(201,164,76,0.35)';
        ctx.beginPath(); ctx.arc(px + tile / 2, py + tile / 2, Math.max(1.6, tile * 0.13), 0, 7); ctx.fill();
      }
      if (state.collapsed.has(`${x},${y}`)) {
        ctx.fillStyle = '#1a120b'; ctx.fillRect(px + 1, py + 1, tile - 2, tile - 2);
        drawGlyph(ctx, '▦', px + tile / 2, py + tile / 2, tile, '#6b5636');
      } else if (isFlooded(state, x, y)) {
        ctx.fillStyle = seen ? 'rgba(47,140,200,0.55)' : 'rgba(47,140,200,0.25)';
        ctx.fillRect(px, py + tile * 0.35, tile + 0.5, tile * 0.65);
      }
      if (state.chalkMarks.has(`${x},${y}`)) drawGlyph(ctx, '✎', px + tile / 2, py + tile / 2, tile, '#ffffff');
    }
  }

  // Click-to-walk route dots.
  ctx.fillStyle = '#a8ffe9';
  for (const [x, y] of state.clickPath) {
    ctx.beginPath(); ctx.arc(ox + (x + 0.5) * tile, oy + (y + 0.5) * tile, Math.max(2, tile * 0.12), 0, 7); ctx.fill();
  }

  // Features: glyphs once explored; the exit star always beckons.
  for (const f of state.features.values()) {
    const seen = state.explored[f.y * maze.tw + f.x];
    const always = f.type === 'exit' || (state.compassT > 0 && f.type === 'key');
    if (!seen && !always) continue;
    if (f.type === 'cracked') continue;
    const def = tileById[f.type];
    const cx = ox + (f.x + 0.5) * tile, cy = oy + (f.y + 0.5) * tile;
    const pulse = 1 + Math.sin(now / 280 + f.x) * 0.12;
    if (f.type === 'exit') {
      const open = player.keys >= state.keysNeeded;
      ctx.fillStyle = open ? 'rgba(125,255,176,0.85)' : 'rgba(255,217,115,0.75)';
      ctx.beginPath(); ctx.arc(cx, cy, tile * 0.62 * pulse, 0, 7); ctx.fill();
      drawGlyph(ctx, '★', cx, cy, tile * 1.5, open ? '#063d1e' : '#5e4300');
      ctx.font = `bold ${Math.max(11, tile * 0.52)}px Georgia`; ctx.textAlign = 'center';
      ctx.fillStyle = '#eafff1'; ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.lineWidth = 3;
      const label = open ? 'EXIT OPEN' : `EXIT ${player.keys}/${state.keysNeeded}⚷`;
      ctx.strokeText(label, cx, cy - tile * 0.85); ctx.fillText(label, cx, cy - tile * 0.85);
    } else if (f.type === 'key' || f.type === 'relic') {
      ctx.fillStyle = 'rgba(20,16,4,0.55)';
      ctx.beginPath(); ctx.arc(cx, cy, tile * 0.46 * pulse, 0, 7); ctx.fill();
      drawGlyph(ctx, def.glyph, cx, cy, tile * 1.05, def.color);
    } else {
      drawGlyph(ctx, def.glyph, cx, cy, tile * 0.92, def.color);
    }
  }

  // Wardens.
  for (const w of state.wardens) {
    const seen = state.explored[Math.floor(w.y) * maze.tw + Math.floor(w.x)] || Math.hypot(w.x - player.x, w.y - player.y) < 4;
    if (!seen) continue;
    const cx = ox + w.x * tile, cy = oy + w.y * tile;
    ctx.fillStyle = w.state === 'hunt' ? '#ff3b30' : '#8e2f35';
    ctx.beginPath(); ctx.arc(cx, cy, tile * 0.42, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ffd7d7'; ctx.lineWidth = 2; ctx.stroke();
    drawGlyph(ctx, '☠', cx, cy, tile * 0.85, '#ffffff');
    if (w.state === 'hunt') {
      ctx.font = `bold ${Math.max(11, tile * 0.5)}px Georgia`; ctx.textAlign = 'center';
      ctx.fillStyle = '#ff8a80'; ctx.fillText('WARDEN!', cx, cy - tile * 0.65);
    }
  }

  // Lantern glow over the keeper.
  const px = ox + player.x * tile, py = oy + player.y * tile;
  const glowR = tile * (state.flareT > 0 ? 7 : 3.9);
  const grad = ctx.createRadialGradient(px, py, tile * 0.4, px, py, glowR);
  grad.addColorStop(0, 'rgba(255,214,110,0.34)');
  grad.addColorStop(0.55, 'rgba(255,180,70,0.13)');
  grad.addColorStop(1, 'rgba(255,170,60,0)');
  ctx.fillStyle = grad; ctx.fillRect(px - glowR, py - glowR, glowR * 2, glowR * 2);

  // The keeper: cloak, lantern, facing wedge, bobbing step.
  const bob = player.moving ? Math.sin(player.stepPhase * 3) * tile * 0.05 : 0;
  ctx.save(); ctx.translate(px, py + bob);
  ctx.fillStyle = 'rgba(255,214,110,0.9)';
  ctx.beginPath(); ctx.moveTo(0, 0);
  ctx.arc(0, 0, tile * 1.15, player.angle - 0.5, player.angle + 0.5); ctx.closePath();
  ctx.globalAlpha = 0.18; ctx.fill(); ctx.globalAlpha = 1;
  ctx.fillStyle = state.invulnT > 0 && Math.floor(now / 120) % 2 ? '#ffffff' : '#2e7d94';
  ctx.beginPath(); ctx.arc(0, 0, tile * 0.4, 0, 7); ctx.fill();
  ctx.strokeStyle = '#ffd873'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = '#ffe9c9'; ctx.beginPath(); ctx.arc(0, -tile * 0.08, tile * 0.2, 0, 7); ctx.fill();
  const lx = Math.cos(player.angle) * tile * 0.52, ly = Math.sin(player.angle) * tile * 0.52;
  ctx.fillStyle = '#ffd873'; ctx.beginPath(); ctx.arc(lx, ly, tile * 0.17, 0, 7); ctx.fill();
  ctx.strokeStyle = '#7a5a12'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.restore();

  // Compass arrow to the exit.
  if (state.compassT > 0) {
    const a = Math.atan2(state.exit[1] + 0.5 - player.y, state.exit[0] + 0.5 - player.x);
    ctx.save(); ctx.translate(px, py); ctx.rotate(a);
    ctx.fillStyle = '#7dffb0';
    ctx.beginPath(); ctx.moveTo(tile * 1.5, 0); ctx.lineTo(tile * 0.95, -tile * 0.28); ctx.lineTo(tile * 0.95, tile * 0.28); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // Big mid-moment callouts.
  let cy = box.y + 16;
  ctx.textAlign = 'center';
  for (const c of state.callouts.slice(-2)) {
    const alpha = Math.min(1, (3.2 - c.t) / 0.6);
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.font = 'bold 24px Georgia';
    const tw = ctx.measureText(c.text).width;
    ctx.fillStyle = 'rgba(4,14,22,0.88)';
    roundRect(ctx, box.x + box.w / 2 - tw / 2 - 16, cy, tw + 32, 36, 10); ctx.fill();
    ctx.strokeStyle = c.color; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = c.color; ctx.fillText(c.text, box.x + box.w / 2, cy + 26);
    cy += 44;
  }
  ctx.globalAlpha = 1;
  if (state.hurtT > 0) { ctx.fillStyle = `rgba(255,40,40,${state.hurtT * 0.28})`; ctx.fillRect(box.x, box.y, box.w, box.h); }
  ctx.restore();
}

function drawGlyph(ctx, glyph, cx, cy, tile, color) {
  ctx.font = `bold ${Math.max(10, tile * 0.72)}px Georgia`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(6,14,20,0.75)';
  ctx.strokeText(glyph, cx, cy + 1);
  ctx.fillStyle = color; ctx.fillText(glyph, cx, cy + 1);
  ctx.textBaseline = 'alphabetic';
}

// The map that fills: whole maze, explored tiles in gold, rest in deep blue.
export function drawFillingMap(ctx, state, x, y, w, h) {
  const { maze, player } = state;
  ctx.fillStyle = '#0a1a26'; roundRect(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = '#c9a44c'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = '#ffd873'; ctx.font = 'bold 17px Georgia'; ctx.textAlign = 'left';
  ctx.fillText(`MAP THAT FILLS — ${mapPercent(state)}% charted`, x + 12, y + 24);
  const tile = Math.min((w - 20) / maze.tw, (h - 44) / maze.th);
  const ox = x + (w - tile * maze.tw) / 2, oy = y + 34 + (h - 44 - tile * maze.th) / 2;
  for (let ty = 0; ty < maze.th; ty++) for (let tx = 0; tx < maze.tw; tx++) {
    const i = ty * maze.tw + tx, seen = state.explored[i];
    if (maze.grid[i] === WALL) ctx.fillStyle = seen ? '#3d6b7d' : '#132936';
    else ctx.fillStyle = seen ? '#e8c96a' : '#0e2231';
    ctx.fillRect(ox + tx * tile, oy + ty * tile, tile + 0.4, tile + 0.4);
  }
  for (const f of state.features.values()) {
    if (f.type === 'exit') {
      ctx.fillStyle = '#7dffb0'; ctx.font = `bold ${Math.max(12, tile * 2.2)}px Georgia`; ctx.textAlign = 'center';
      ctx.fillText('★', ox + (f.x + 0.5) * tile, oy + (f.y + 0.5) * tile + 5);
    } else if (f.type === 'key' && state.explored[f.y * maze.tw + f.x]) {
      ctx.fillStyle = '#ffe45e'; ctx.beginPath();
      ctx.arc(ox + (f.x + 0.5) * tile, oy + (f.y + 0.5) * tile, Math.max(2.5, tile * 0.45), 0, 7); ctx.fill();
    }
  }
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#2e7d94'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(ox + player.x * tile, oy + player.y * tile, Math.max(4, tile * 0.7), 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#b9c9c4'; ctx.font = '13px Georgia'; ctx.textAlign = 'right';
  ctx.fillText('● you  ★ exit', x + w - 12, y + 24);
}
