// Top-down rendering v4: a big maze you can see at a glance — dark walls,
// warm corridors, a keeper you cannot lose, sluice gates flashing amber
// before they turn, and the map that fills gold as you explore.

import { TILES, THEMES, WARDENS } from './data.js';
import { WALL } from './maze.js';
import { isFlooded, mapPercent } from './engine.js';
import { drawRouteRibbon } from './route-ribbon.js';

export const LAYOUT = {
  top: { x: 0, y: 0, w: 1280, h: 64 },
  maze: { x: 12, y: 72, w: 896, h: 632 },
  side: { x: 916, y: 72, w: 352, h: 632 },
};

const tileById = Object.fromEntries(TILES.map((t) => [t.id, t]));

// Slight camera zoom (1.18x fit) centred on the keeper and clamped to the
// maze, so corridors fill the frame and read big; the filling map beside
// it still shows the whole maze.
export function mazeGeometry(state) {
  const { maze, player } = state, box = LAYOUT.maze;
  const tile = Math.min(36, Math.min(box.w / maze.tw, box.h / maze.th) * 1.18);
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const ox = tile * maze.tw <= box.w
    ? box.x + (box.w - tile * maze.tw) / 2
    : clamp(box.x + box.w / 2 - player.x * tile, box.x + box.w - tile * maze.tw, box.x);
  const oy = tile * maze.th <= box.h
    ? box.y + (box.h - tile * maze.th) / 2
    : clamp(box.y + box.h / 2 - player.y * tile, box.y + box.h - tile * maze.th, box.y);
  return { tile, ox, oy };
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
  const sluiceWarning = state.sluiceT <= 3 && state.sluices.length > 0;
  ctx.save();
  if (state.shake > 0) ctx.translate((Math.random() - 0.5) * 8 * state.shake, (Math.random() - 0.5) * 8 * state.shake);
  ctx.fillStyle = '#08141d'; roundRect(ctx, box.x - 4, box.y - 4, box.w + 8, box.h + 8, 12); ctx.fill();
  ctx.strokeStyle = '#c9a44c'; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath(); roundRect(ctx, box.x, box.y, box.w, box.h, 12); ctx.clip();

  for (let y = 0; y < maze.th; y++) for (let x = 0; x < maze.tw; x++) {
    const i = y * maze.tw + x, seen = state.explored[i];
    const px = ox + x * tile, py = oy + y * tile;
    const feat = state.features.get(`${x},${y}`);
    if (feat && feat.type === 'sluice') { drawSluiceGate(ctx, feat, px, py, tile, seen, sluiceWarning, now, theme); continue; }
    if (maze.grid[i] === WALL) {
      const cracked = feat?.type === 'cracked';
      ctx.fillStyle = !seen ? '#101f2b' : cracked ? '#8a6a4a' : theme.wall;
      ctx.fillRect(px, py, tile + 0.5, tile + 0.5);
      if (seen) { ctx.fillStyle = cracked ? '#b08968' : theme.wallTop; ctx.fillRect(px, py, tile + 0.5, Math.max(2, tile * 0.3)); }
      if (cracked && seen) drawGlyph(ctx, '╳', px + tile / 2, py + tile / 2, tile, '#ffe9a8');
    } else {
      ctx.fillStyle = !seen ? '#0d1c26' : ((x + y) % 2 ? theme.floor : theme.floorAlt);
      ctx.fillRect(px, py, tile + 0.5, tile + 0.5);
      if (seen && state.visited.has(`${x},${y}`)) {
        ctx.fillStyle = 'rgba(201,164,76,0.4)';
        ctx.beginPath(); ctx.arc(px + tile / 2, py + tile / 2, Math.max(1.8, tile * 0.14), 0, 7); ctx.fill();
      }
      if (state.bridged.has(`${x},${y}`)) drawPlankBridge(ctx, px, py, tile);
      else if (state.collapsed.has(`${x},${y}`)) {
        ctx.fillStyle = '#1a120b'; ctx.fillRect(px + 1, py + 1, tile - 2, tile - 2);
        drawGlyph(ctx, '▦', px + tile / 2, py + tile / 2, tile, '#6b5636');
      } else if (isFlooded(state, x, y)) {
        ctx.fillStyle = seen ? 'rgba(47,140,200,0.6)' : 'rgba(47,140,200,0.28)';
        ctx.fillRect(px, py + tile * 0.3, tile + 0.5, tile * 0.7);
        if (seen) drawGlyph(ctx, '~', px + tile / 2, py + tile * 0.62, tile * 0.8, 'rgba(220,245,255,0.8)');
      }
      if (state.chalkMarks.has(`${x},${y}`)) drawGlyph(ctx, '✎', px + tile / 2, py + tile / 2, tile, '#ffffff');
    }
  }

  // Click-to-walk route dots, big enough to follow.
  ctx.fillStyle = '#0b3d33';
  for (const [x, y] of state.clickPath) {
    ctx.beginPath(); ctx.arc(ox + (x + 0.5) * tile, oy + (y + 0.5) * tile, Math.max(2.4, tile * 0.15), 0, 7); ctx.fill();
    ctx.fillStyle = '#a8ffe9';
    ctx.beginPath(); ctx.arc(ox + (x + 0.5) * tile, oy + (y + 0.5) * tile, Math.max(1.6, tile * 0.1), 0, 7); ctx.fill();
    ctx.fillStyle = '#0b3d33';
  }

  // The gold route ribbon: the live way out, threaded through the maze.
  drawRouteRibbon(ctx, state, tile, ox, oy, now);

  // Features: glyphs once explored; the exit star always beckons.
  for (const f of state.features.values()) {
    if (f.type === 'sluice' || f.type === 'cracked') continue;
    const seen = state.explored[f.y * maze.tw + f.x];
    const always = f.type === 'exit' || f.type === 'lever' || ((state.compassT > 0 || state.beaconLit) && f.type === 'key');
    if (!seen && !always) continue;
    const def = tileById[f.type];
    const cx = ox + (f.x + 0.5) * tile, cy = oy + (f.y + 0.5) * tile;
    const pulse = 1 + Math.sin(now / 280 + f.x) * 0.12;
    if (f.type === 'exit') {
      const open = player.keys >= state.keysNeeded;
      // Beacon pillar: a column of light so the way out reads at a glance.
      const beam = ctx.createLinearGradient(cx, cy - tile * 4.2, cx, cy);
      beam.addColorStop(0, 'rgba(125,255,176,0)');
      beam.addColorStop(1, open ? 'rgba(125,255,176,0.5)' : 'rgba(255,201,60,0.45)');
      ctx.fillStyle = beam;
      ctx.fillRect(cx - tile * 0.34, cy - tile * 4.2, tile * 0.68, tile * 4.2);
      ctx.strokeStyle = open ? 'rgba(125,255,176,0.8)' : 'rgba(255,201,60,0.8)';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(cx, cy, tile * (1.05 + Math.sin(now / 300) * 0.12), 0, 7); ctx.stroke();
      ctx.fillStyle = open ? 'rgba(46,204,113,0.92)' : 'rgba(255,201,60,0.9)';
      ctx.beginPath(); ctx.arc(cx, cy, tile * 0.72 * pulse, 0, 7); ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.stroke();
      drawGlyph(ctx, '★', cx, cy, tile * 1.7, open ? '#063d1e' : '#5e4300');
      ctx.font = `bold ${Math.max(15, tile * 0.66)}px Georgia`; ctx.textAlign = 'center';
      ctx.fillStyle = '#eafff1'; ctx.strokeStyle = 'rgba(0,0,0,0.8)'; ctx.lineWidth = 4;
      const label = open ? 'WAY OUT ★ OPEN' : `WAY OUT ★ ${player.keys}/${state.keysNeeded} ⚷`;
      ctx.strokeText(label, cx, cy - tile * 0.95); ctx.fillText(label, cx, cy - tile * 0.95);
    } else if (['key', 'relic', 'lever', 'moth', 'anchor', 'gale', 'still', 'beacon', 'vault', 'echo', 'snare', 'decoy', 'chart', 'ember', 'echobell', 'rope', 'northstar'].includes(f.type)) {
      ctx.fillStyle = f.type === 'lever' ? 'rgba(6,60,52,0.85)' : 'rgba(20,16,4,0.6)';
      ctx.beginPath(); ctx.arc(cx, cy, tile * 0.5 * pulse, 0, 7); ctx.fill();
      ctx.strokeStyle = def.color; ctx.lineWidth = 1.8; ctx.stroke();
      drawGlyph(ctx, def.glyph, cx, cy, tile * 1.1, def.color);
      if (f.type === 'lever') {
        ctx.font = `bold ${Math.max(10, tile * 0.42)}px Georgia`; ctx.textAlign = 'center';
        ctx.fillStyle = '#2ee6c8'; ctx.strokeStyle = 'rgba(0,0,0,0.8)'; ctx.lineWidth = 3;
        ctx.strokeText('LEVER', cx, cy - tile * 0.68); ctx.fillText('LEVER', cx, cy - tile * 0.68);
      }
    } else {
      drawGlyph(ctx, def.glyph, cx, cy, tile * 0.95, def.color);
    }
  }

  // The decoy lantern: a false keeper the wardens are hunting instead.
  if (state.decoy) {
    const dx2 = ox + state.decoy.x * tile, dy2 = oy + state.decoy.y * tile;
    const pulse = 1 + Math.sin(now / 160) * 0.18;
    ctx.fillStyle = 'rgba(255,179,71,0.35)';
    ctx.beginPath(); ctx.arc(dx2, dy2, tile * 0.95 * pulse, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffb347';
    ctx.beginPath(); ctx.arc(dx2, dy2, tile * 0.48, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.stroke();
    drawGlyph(ctx, '♨', dx2, dy2, tile * 1.0, '#5e3200');
    ctx.font = `bold ${Math.max(12, tile * 0.52)}px Georgia`; ctx.textAlign = 'center';
    ctx.fillStyle = '#ffcf87'; ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.lineWidth = 4;
    const dlabel = `DECOY ♨ ${Math.ceil(state.decoy.t)}s`;
    ctx.strokeText(dlabel, dx2, dy2 - tile * 0.82); ctx.fillText(dlabel, dx2, dy2 - tile * 0.82);
  }

  // Wardens: big, red, labelled — a dead end you can feel coming.
  for (const w of state.wardens) {
    const seen = state.explored[Math.floor(w.y) * maze.tw + Math.floor(w.x)] || Math.hypot(w.x - player.x, w.y - player.y) < 4.5;
    if (!seen) continue;
    const cx = ox + w.x * tile, cy = oy + w.y * tile;
    const kind = WARDENS.find((k) => k.id === w.kind) || WARDENS[0];
    ctx.fillStyle = w.stun > 0 ? '#7d8a99' : w.state === 'hunt' ? kind.color : '#8e2f35';
    ctx.beginPath(); ctx.arc(cx, cy, tile * 0.52, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.stroke();
    drawGlyph(ctx, kind.glyph, cx, cy, tile * 1.0, '#ffffff');
    ctx.font = `bold ${Math.max(11, tile * 0.5)}px Georgia`; ctx.textAlign = 'center';
    ctx.fillStyle = w.stun > 0 ? '#cfe6dd' : '#ff8a80';
    ctx.strokeStyle = 'rgba(0,0,0,0.8)'; ctx.lineWidth = 3;
    const wlabel = w.stun > 0 ? 'FROZEN ✜' : `${kind.name.split(' ')[0].toUpperCase()}${w.state === 'hunt' ? '!' : ''}`;
    ctx.strokeText(wlabel, cx, cy - tile * 0.72); ctx.fillText(wlabel, cx, cy - tile * 0.72);
  }

  // The Echo Keeper: your ghost on the perfect route, big, cyan and
  // labelled, with its travelled trail dotted behind it — the race you
  // can read in one glance: are you ahead of the route you should take?
  if (state.echo) {
    const echo = state.echo;
    ctx.fillStyle = 'rgba(107,232,255,0.55)';
    const travelled = Math.floor(echo.dist);
    for (let i = Math.max(0, travelled - 26); i <= travelled && i < echo.route.length; i++) {
      const [tx, ty] = echo.route[i];
      ctx.beginPath();
      ctx.arc(ox + (tx + 0.5) * tile, oy + (ty + 0.5) * tile, Math.max(2, tile * 0.13), 0, 7);
      ctx.fill();
    }
    const ex = ox + echo.x * tile, ey = oy + echo.y * tile;
    const pulse = 1 + Math.sin(now / 240) * 0.1;
    ctx.fillStyle = 'rgba(107,232,255,0.28)';
    ctx.beginPath(); ctx.arc(ex, ey, tile * 0.85 * pulse, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(160,240,255,0.92)';
    ctx.beginPath(); ctx.arc(ex, ey, tile * 0.5, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.stroke();
    drawGlyph(ctx, '◉', ex, ey, tile * 1.05, '#06455e');
    ctx.font = `bold ${Math.max(12, tile * 0.52)}px Georgia`; ctx.textAlign = 'center';
    ctx.fillStyle = '#a8f0ff'; ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.lineWidth = 4;
    const elabel = echo.finished ? 'ECHO HOME ◉' : '▼ ECHO';
    ctx.strokeText(elabel, ex, ey - tile * 0.82); ctx.fillText(elabel, ex, ey - tile * 0.82);
  }

  // Lantern glow over the keeper.
  const px = ox + player.x * tile, py = oy + player.y * tile;
  const glowR = tile * (state.flareT > 0 ? 7 : 3.9);
  const grad = ctx.createRadialGradient(px, py, tile * 0.4, px, py, glowR);
  grad.addColorStop(0, 'rgba(255,214,110,0.34)');
  grad.addColorStop(0.55, 'rgba(255,180,70,0.13)');
  grad.addColorStop(1, 'rgba(255,170,60,0)');
  ctx.fillStyle = grad; ctx.fillRect(px - glowR, py - glowR, glowR * 2, glowR * 2);

  // The keeper: cloak, lantern, facing wedge, bobbing step, YOU label.
  const bob = player.moving ? Math.sin(player.stepPhase * 3) * tile * 0.05 : 0;
  ctx.save(); ctx.translate(px, py + bob);
  ctx.fillStyle = 'rgba(255,214,110,0.9)';
  ctx.beginPath(); ctx.moveTo(0, 0);
  ctx.arc(0, 0, tile * 1.3, player.angle - 0.5, player.angle + 0.5); ctx.closePath();
  ctx.globalAlpha = 0.2; ctx.fill(); ctx.globalAlpha = 1;
  ctx.fillStyle = state.invulnT > 0 && Math.floor(now / 120) % 2 ? '#ffffff' : '#146b8a';
  ctx.beginPath(); ctx.arc(0, 0, tile * 0.5, 0, 7); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#ffe9c9'; ctx.beginPath(); ctx.arc(0, -tile * 0.1, tile * 0.24, 0, 7); ctx.fill();
  const lx = Math.cos(player.angle) * tile * 0.62, ly = Math.sin(player.angle) * tile * 0.62;
  ctx.fillStyle = '#ffd873'; ctx.beginPath(); ctx.arc(lx, ly, tile * 0.21, 0, 7); ctx.fill();
  ctx.strokeStyle = '#7a5a12'; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
  ctx.font = `bold ${Math.max(12, tile * 0.52)}px Georgia`; ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.lineWidth = 4;
  ctx.strokeText('▼ YOU', px, py - tile * 0.82); ctx.fillText('▼ YOU', px, py - tile * 0.82);

  // The lantern moth, fluttering at your shoulder toward the nearest key.
  if (state.moth) {
    const mx = ox + state.moth.x * tile, my = oy + state.moth.y * tile + Math.sin(state.moth.phase) * tile * 0.14;
    const flap = 0.6 + Math.abs(Math.sin(state.moth.phase * 2)) * 0.7;
    ctx.fillStyle = 'rgba(255,233,168,0.45)';
    ctx.beginPath(); ctx.arc(mx, my, tile * 0.72, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.ellipse(mx - tile * 0.26, my, tile * 0.32 * flap, tile * 0.18, -0.5, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(mx + tile * 0.26, my, tile * 0.32 * flap, tile * 0.18, 0.5, 0, 7); ctx.fill();
    ctx.fillStyle = '#7a5a12'; ctx.beginPath(); ctx.arc(mx, my, tile * 0.11, 0, 7); ctx.fill();
  }

  // Compass arrow to the exit.
  if (state.compassT > 0) {
    const a = Math.atan2(state.exit[1] + 0.5 - player.y, state.exit[0] + 0.5 - player.x);
    ctx.save(); ctx.translate(px, py); ctx.rotate(a);
    ctx.fillStyle = '#2ecc71';
    ctx.beginPath(); ctx.moveTo(tile * 1.7, 0); ctx.lineTo(tile * 1.05, -tile * 0.32); ctx.lineTo(tile * 1.05, tile * 0.32); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#063d1e'; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
  }

  // Sluice countdown ribbon across the top of the maze.
  if (state.sluices.length) {
    const frac = Math.max(0, Math.min(1, state.sluiceT / state.sluicePeriod));
    ctx.fillStyle = 'rgba(4,14,22,0.85)';
    roundRect(ctx, box.x + 10, box.y + box.h - 34, 330, 24, 8); ctx.fill();
    ctx.strokeStyle = sluiceWarning ? '#ffb347' : '#2ee6c8'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = sluiceWarning ? '#ffb347' : '#2ee6c8';
    ctx.font = 'bold 15px Georgia'; ctx.textAlign = 'left';
    ctx.fillText(`⇄ SLUICES TURN IN ${Math.ceil(state.sluiceT)}s`, box.x + 20, box.y + box.h - 17);
    ctx.fillStyle = '#12303e'; roundRect(ctx, box.x + 232, box.y + box.h - 27, 96, 10, 5); ctx.fill();
    ctx.fillStyle = sluiceWarning ? '#ffb347' : '#2ee6c8';
    if (frac > 0) { roundRect(ctx, box.x + 232, box.y + box.h - 27, Math.max(6, 96 * frac), 10, 5); ctx.fill(); }
  }

  // Big mid-moment callouts.
  let cy = box.y + 14;
  ctx.textAlign = 'center';
  for (const c of state.callouts.slice(-2)) {
    const alpha = Math.min(1, (3.2 - c.t) / 0.6);
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.font = 'bold 25px Georgia';
    const tw = ctx.measureText(c.text).width;
    ctx.fillStyle = 'rgba(4,14,22,0.9)';
    roundRect(ctx, box.x + box.w / 2 - tw / 2 - 16, cy, tw + 32, 38, 10); ctx.fill();
    ctx.strokeStyle = c.color; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = c.color; ctx.fillText(c.text, box.x + box.w / 2, cy + 27);
    cy += 46;
  }
  ctx.globalAlpha = 1;
  if (state.hurtT > 0) { ctx.fillStyle = `rgba(255,40,40,${state.hurtT * 0.28})`; ctx.fillRect(box.x, box.y, box.w, box.h); }
  ctx.restore();
}

// A sluice gate: teal bars when shut, a teal frame when open, flashing
// amber in the 3 seconds before the bell turns it.
function drawSluiceGate(ctx, feat, px, py, tile, seen, warning, now, theme) {
  const flash = warning && Math.floor(now / 180) % 2 === 0;
  if (feat.open) {
    ctx.fillStyle = seen ? theme.floor : '#0d1c26';
    ctx.fillRect(px, py, tile + 0.5, tile + 0.5);
    ctx.strokeStyle = flash ? '#ffb347' : '#0e7d6b'; ctx.lineWidth = Math.max(2, tile * 0.12);
    ctx.strokeRect(px + 2, py + 2, tile - 4, tile - 4);
    drawGlyph(ctx, '⇄', px + tile / 2, py + tile / 2, tile * 0.95, flash ? '#ffb347' : '#0e7d6b');
  } else {
    ctx.fillStyle = !seen ? '#0e2a30' : '#0a4d42';
    ctx.fillRect(px, py, tile + 0.5, tile + 0.5);
    ctx.fillStyle = flash ? '#ffb347' : '#2ee6c8';
    for (let i = 0; i < 3; i++) ctx.fillRect(px + tile * (0.18 + i * 0.28), py + 2, Math.max(2, tile * 0.13), tile - 4);
    drawGlyph(ctx, '⇄', px + tile / 2, py + tile / 2, tile * 0.95, flash ? '#5e4300' : '#063d33');
  }
}

function drawPlankBridge(ctx, px, py, tile) {
  ctx.fillStyle = '#8a5a2b'; ctx.fillRect(px + 1, py + tile * 0.16, tile - 2, tile * 0.68);
  ctx.fillStyle = '#b07a3e';
  for (let i = 0; i < 3; i++) ctx.fillRect(px + 2, py + tile * (0.2 + i * 0.22), tile - 4, Math.max(2, tile * 0.13));
  drawGlyph(ctx, '═', px + tile / 2, py + tile / 2, tile * 0.8, '#ffe9c9');
}

function drawGlyph(ctx, glyph, cx, cy, tile, color) {
  ctx.font = `bold ${Math.max(10, tile * 0.72)}px Georgia`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(6,14,20,0.75)';
  ctx.strokeText(glyph, cx, cy + 1);
  ctx.fillStyle = color; ctx.fillText(glyph, cx, cy + 1);
  ctx.textBaseline = 'alphabetic';
}

// The map that fills: whole maze, explored tiles in gold, rest in deep
// blue, sluice gates in teal, the exit star and you always marked.
export function drawFillingMap(ctx, state, x, y, w, h) {
  const { maze, player } = state;
  ctx.fillStyle = '#0a1a26'; roundRect(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = '#c9a44c'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = '#ffd873'; ctx.font = 'bold 16px Georgia'; ctx.textAlign = 'left';
  ctx.fillText(`MAP THAT FILLS — ${mapPercent(state)}%`, x + 12, y + 23);
  ctx.fillStyle = '#b9c9c4'; ctx.font = '11px Georgia'; ctx.textAlign = 'right';
  ctx.fillText('● you ◉ echo ★ out ✦ ribbon', x + w - 10, y + 23);
  const tile = Math.min((w - 20) / maze.tw, (h - 42) / maze.th);
  const ox = x + (w - tile * maze.tw) / 2, oy = y + 32 + (h - 42 - tile * maze.th) / 2;
  for (let ty = 0; ty < maze.th; ty++) for (let tx = 0; tx < maze.tw; tx++) {
    const i = ty * maze.tw + tx, seen = state.explored[i];
    if (maze.grid[i] === WALL) ctx.fillStyle = seen ? '#3d6b7d' : '#132936';
    else ctx.fillStyle = seen ? '#e8c96a' : '#0e2231';
    ctx.fillRect(ox + tx * tile, oy + ty * tile, tile + 0.4, tile + 0.4);
  }
  // Tide Chart ring: tiles that flood next, charted in cyan.
  if (state.chartT > 0 && state.maxExitDist > 0) {
    const floodFrac = 1 - Math.max(0, state.tideLeft) / Math.max(1, state.tideTotal);
    ctx.fillStyle = 'rgba(107,232,255,0.75)';
    for (let ty = 0; ty < maze.th; ty++) for (let tx = 0; tx < maze.tw; tx++) {
      const d = state.distExit[ty * maze.tw + tx];
      if (d < 0) continue;
      const ratio = d / state.maxExitDist;
      if (ratio >= floodFrac * 0.85 && ratio < (floodFrac + 0.14) * 0.85) {
        ctx.fillRect(ox + tx * tile, oy + ty * tile, tile + 0.4, tile + 0.4);
      }
    }
  }
  // The route ribbon on the filling map: gold thread to the way out.
  if (state.ribbon?.path?.length > 1) {
    ctx.strokeStyle = '#ffd23c'; ctx.lineWidth = Math.max(2, tile * 0.55);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    state.ribbon.path.forEach(([rx, ry], i) => {
      const cx = ox + (rx + 0.5) * tile, cy = oy + (ry + 0.5) * tile;
      if (i === 0) ctx.moveTo(cx, cy); else ctx.lineTo(cx, cy);
    });
    ctx.stroke();
  }
  for (const f of state.features.values()) {
    const cx = ox + (f.x + 0.5) * tile, cy = oy + (f.y + 0.5) * tile;
    if (f.type === 'sluice') {
      ctx.fillStyle = f.open ? '#2ee6c8' : '#0a6b5c';
      ctx.fillRect(cx - tile * 0.45, cy - tile * 0.45, tile * 0.9, tile * 0.9);
    } else if (f.type === 'exit') {
      ctx.fillStyle = '#2ecc71'; ctx.font = `bold ${Math.max(14, tile * 2.4)}px Georgia`; ctx.textAlign = 'center';
      ctx.fillText('★', cx, cy + 6);
    } else if (f.type === 'key' && state.explored[f.y * maze.tw + f.x]) {
      ctx.fillStyle = '#ffe45e'; ctx.beginPath();
      ctx.arc(cx, cy, Math.max(2.5, tile * 0.45), 0, 7); ctx.fill();
    } else if (f.type === 'lever') {
      ctx.fillStyle = '#2ee6c8'; ctx.font = `bold ${Math.max(11, tile * 1.6)}px Georgia`; ctx.textAlign = 'center';
      ctx.fillText('⟳', cx, cy + 4);
    }
  }
  if (state.echo) {
    ctx.fillStyle = '#6be8ff'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(ox + state.echo.x * tile, oy + state.echo.y * tile, Math.max(4.5, tile * 0.75), 0, 7); ctx.fill(); ctx.stroke();
  }
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#146b8a'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(ox + player.x * tile, oy + player.y * tile, Math.max(4.5, tile * 0.75), 0, 7); ctx.fill(); ctx.stroke();
}
