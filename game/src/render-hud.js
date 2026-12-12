// Heads-up display and full screens: menu, pause, finish.
// The top bar always shows the timed + counted run: TIME, STEPS, SCORE,
// tide left, hearts, keys — the numbers the brief asks screenshots to show.

import { CAMPAIGN, GOALS, MODES, TILES } from './data.js';
import { formatTime, mapPercent, floodFraction } from './engine.js';
import { LAYOUT, roundRect, drawFillingMap } from './render-map.js';
import { drawLanternEye } from './render-eye.js';

export function drawTopBar(ctx, state) {
  const p = state.player;
  ctx.fillStyle = '#0a1a26'; ctx.fillRect(0, 0, 1280, 64);
  ctx.fillStyle = '#c9a44c'; ctx.fillRect(0, 62, 1280, 2);
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffd873'; ctx.font = 'bold 30px Georgia';
  ctx.fillText('🏮 LANTERNFALL', 16, 42);
  ctx.font = '15px Georgia'; ctx.fillStyle = '#b9c9c4';
  ctx.fillText(state.spec.name, 300, 26);
  ctx.fillText(`${MODES.find((m) => m.id === state.mode)?.name || ''} · seed ${state.seed % 100000}`, 300, 48);

  const stat = (x, label, value, color = '#f3e9d2') => {
    ctx.textAlign = 'center';
    ctx.font = 'bold 12px Georgia'; ctx.fillStyle = '#8fb3a8'; ctx.fillText(label, x, 20);
    ctx.font = 'bold 27px Georgia'; ctx.fillStyle = color; ctx.fillText(value, x, 50);
  };
  stat(690, 'TIME', formatTime(state.time));
  stat(790, 'STEPS', String(state.steps), '#a8ffe9');
  stat(890, 'SCORE', String(p.score), '#ffd873');
  stat(985, 'KEYS ⚷', `${p.keys}/${state.keysNeeded}`, p.keys >= state.keysNeeded ? '#7dffb0' : '#ffe45e');
  stat(1075, 'HEARTS', '♥'.repeat(Math.max(0, p.hearts)) || '—', '#ff6b6b');
  // Tide countdown bar.
  const frac = Math.max(0, state.tideLeft / state.tideTotal);
  ctx.textAlign = 'left'; ctx.font = 'bold 12px Georgia'; ctx.fillStyle = '#8fb3a8';
  ctx.fillText(`TIDE ${formatTime(state.tideLeft)}`, 1130, 20);
  ctx.fillStyle = '#12303e'; roundRect(ctx, 1130, 28, 134, 16, 6); ctx.fill();
  ctx.fillStyle = frac < 0.22 ? '#ff5e5e' : '#3fa7d6';
  if (frac > 0) { roundRect(ctx, 1130, 28, Math.max(8, 134 * frac), 16, 6); ctx.fill(); }
}

export function drawSidePanel(ctx, state, now) {
  const s = LAYOUT.side;
  drawFillingMap(ctx, state, s.x, s.y, s.w, 238);
  drawLanternEye(ctx, state, s.x, s.y + 248, s.w, 168, now);
  const p = state.player, y = s.y + 428;
  ctx.fillStyle = '#0a1a26'; roundRect(ctx, s.x, y, s.w, 128, 10); ctx.fill();
  ctx.strokeStyle = '#c9a44c'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffd873'; ctx.font = 'bold 16px Georgia';
  ctx.fillText('OBJECTIVE', s.x + 12, y + 24);
  ctx.font = '16px Georgia'; ctx.fillStyle = '#f3e9d2';
  const obj = p.keys < state.keysNeeded
    ? `Find ${state.keysNeeded - p.keys} more Sun Key${state.keysNeeded - p.keys > 1 ? 's' : ''} ⚷ — dead ends hide them`
    : 'Gate open ★ — reach the EXIT before the tide!';
  ctx.fillText(obj, s.x + 12, y + 48);
  ctx.font = '15px Georgia'; ctx.fillStyle = '#b9c9c4';
  ctx.fillText(`Relics ◆ ${p.relics}/${state.relicsTotal}   Coins ● ${p.coins}   Map ${mapPercent(state)}%   Par ${formatTime(state.par)}`, s.x + 12, y + 72);
  ctx.fillText(`Oil ◍ ${Math.round(p.oil)}   Chalk ✎ ${p.chalk}   ${p.hammer ? 'Hammer ⚒ ' : ''}${p.boots ? 'Boots ♞' : ''}`, s.x + 12, y + 94);
  // Oil bar.
  ctx.fillStyle = '#12303e'; roundRect(ctx, s.x + 12, y + 104, 200, 12, 5); ctx.fill();
  ctx.fillStyle = p.oil < 25 ? '#ff5e5e' : '#ffb347';
  if (p.oil > 0) { roundRect(ctx, s.x + 12, y + 104, Math.max(6, 200 * p.oil / 100), 12, 5); ctx.fill(); }
  ctx.fillStyle = '#8fb3a8'; ctx.font = '13px Georgia';
  ctx.fillText('Space flare · Q compass · C chalk', s.x + 224, y + 115);
}

export function drawBottomBar(ctx, state) {
  const b = LAYOUT.bottom;
  ctx.fillStyle = '#0a1a26'; roundRect(ctx, b.x, b.y, b.w, b.h, 10); ctx.fill();
  ctx.strokeStyle = '#33566b'; ctx.lineWidth = 1; ctx.stroke();
  ctx.textAlign = 'left'; ctx.font = '15px Georgia'; ctx.fillStyle = '#b9c9c4';
  ctx.fillText(state.feed[0] || '', b.x + 14, b.y + 24);
  ctx.fillStyle = '#7d968e'; ctx.font = '14px Georgia';
  const goals = GOALS.filter((g) => state.goalsDone.has(g.id)).map((g) => `✓ ${g.name}`).join('   ');
  ctx.fillText(goals ? `Goals: ${goals}` : 'Goals tick here as you earn them — 12 to chase.  WASD move · click walk · Shift sprint · P pause · M sound', b.x + 14, b.y + 47);
  ctx.textAlign = 'right'; ctx.fillStyle = '#ffd873'; ctx.font = 'bold 15px Georgia';
  ctx.fillText(`flood ${Math.round(floodFraction(state) * 100)}%`, b.x + b.w - 14, b.y + 24);
}

export function drawMenu(ctx, ui, now) {
  ctx.fillStyle = '#07141f'; ctx.fillRect(0, 0, 1280, 720);
  // Decorative maze lattice behind the title.
  ctx.strokeStyle = 'rgba(62,125,148,0.35)'; ctx.lineWidth = 10;
  for (let i = 0; i < 14; i++) {
    const x = 40 + i * 92, y = 30 + ((i * 67) % 90);
    ctx.strokeRect(x, y, 58, 58);
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd873'; ctx.font = 'bold 74px Georgia';
  ctx.fillText('🏮 LANTERNFALL', 640, 118);
  ctx.font = 'italic 23px Georgia'; ctx.fillStyle = '#cfe6dd';
  ctx.fillText('Escape the drowning labyrinth before the tide takes it — every wrong turn costs you.', 640, 156);
  ctx.font = 'bold 19px Georgia'; ctx.fillStyle = '#a8ffe9';
  ctx.fillText('12 named mazes  ·  24 tile kinds  ·  12 goals  ·  4 modes  ·  wardens, portals, cracked walls', 640, 188);

  ui.buttons = [];
  MODES.forEach((mode, i) => {
    const x = 56 + i * 302, y = 214, w = 286, h = 92;
    const active = ui.mode === mode.id;
    ctx.fillStyle = active ? '#17455c' : '#0d2434'; roundRect(ctx, x, y, w, h, 12); ctx.fill();
    ctx.strokeStyle = active ? '#ffd873' : '#33566b'; ctx.lineWidth = active ? 3 : 1.5; ctx.stroke();
    ctx.fillStyle = '#ffd873'; ctx.font = 'bold 21px Georgia'; ctx.textAlign = 'center';
    ctx.fillText(mode.name, x + w / 2, y + 34);
    ctx.fillStyle = '#cfe6dd'; ctx.font = '14.5px Georgia';
    wrapText(ctx, mode.blurb, x + w / 2, y + 58, w - 24, 18);
    ui.buttons.push({ x, y, w, h, action: `mode:${mode.id}` });
  });

  // Campaign list.
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffd873'; ctx.font = 'bold 20px Georgia';
  ctx.fillText('CAMPAIGN — pick a drowning maze', 56, 344);
  CAMPAIGN.forEach((level, i) => {
    const col = i % 3, row = (i / 3) | 0;
    const x = 56 + col * 302, y = 354 + row * 50, w = 286, h = 44;
    const locked = i > ui.unlocked;
    const active = ui.mode === 'campaign' && ui.levelIndex === i;
    ctx.fillStyle = active ? '#17455c' : '#0d2434'; roundRect(ctx, x, y, w, h, 9); ctx.fill();
    ctx.strokeStyle = active ? '#ffd873' : '#33566b'; ctx.lineWidth = active ? 3 : 1; ctx.stroke();
    ctx.fillStyle = locked ? '#5d7a72' : '#f3e9d2'; ctx.font = 'bold 16.5px Georgia';
    ctx.fillText(locked ? `🔒 ${level.name}` : level.name, x + 12, y + 20);
    ctx.font = '13px Georgia'; ctx.fillStyle = '#8fb3a8';
    ctx.fillText(`${level.w}×${level.h} · ${level.keys} keys · tide ${formatTime(level.tide)} · ${level.wardens} wardens${ui.best[i] ? ` · best ${ui.best[i]}` : ''}`, x + 12, y + 37);
    if (!locked) ui.buttons.push({ x, y, w, h, action: `level:${i}` });
  });

  // Goals + tile codex strip.
  const gy = 572;
  ctx.fillStyle = '#ffd873'; ctx.font = 'bold 17px Georgia';
  ctx.fillText('12 GOALS', 56, gy);
  ctx.font = '14px Georgia'; ctx.fillStyle = '#cfe6dd';
  GOALS.forEach((g, i) => {
    const col = i % 4, row = (i / 4) | 0;
    ctx.fillText(`• ${g.name}`, 56 + col * 215, gy + 23 + row * 20);
  });
  ctx.fillStyle = '#ffd873'; ctx.font = 'bold 17px Georgia';
  ctx.fillText('24 TILE KINDS', 925, gy);
  ctx.font = '16px Georgia'; ctx.fillStyle = '#f3e9d2';
  ctx.fillText(TILES.map((t) => t.glyph).join(' '), 925, gy + 28);
  ctx.font = '13.5px Georgia'; ctx.fillStyle = '#8fb3a8';
  wrapText(ctx, 'keys, relics, spikes, thorn, portals, bells, crystals, vents, mirrors', 1055, gy + 52, 240, 17);

  const bx = 470, by = 656, bw = 340, bh = 50;
  ctx.fillStyle = '#c9a44c'; roundRect(ctx, bx, by, bw, bh, 12); ctx.fill();
  ctx.fillStyle = '#231803'; ctx.font = 'bold 25px Georgia'; ctx.textAlign = 'center';
  ctx.fillText('▶  LIGHT THE LANTERN', 640, by + 34);
  ui.buttons.push({ x: bx, y: by, w: bw, h: bh, action: 'start' });
  void now;
}

export function drawFinish(ctx, state, ui) {
  const fin = state.finished, p = state.player;
  ctx.fillStyle = 'rgba(4,12,18,0.78)'; ctx.fillRect(0, 0, 1280, 720);
  const x = 290, y = 70, w = 700, h = 580;
  ctx.fillStyle = '#0d2434'; roundRect(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = fin.escaped ? '#7dffb0' : '#ff6b6b'; ctx.lineWidth = 3; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = fin.escaped ? '#7dffb0' : '#ff8a80'; ctx.font = 'bold 52px Georgia';
  ctx.fillText(fin.escaped ? '★ YOU ESCAPED ★' : 'THE TIDE WINS', 640, y + 72);
  ctx.font = 'italic 19px Georgia'; ctx.fillStyle = '#cfe6dd';
  ctx.fillText(fin.escaped ? `${state.spec.name} — out with ${formatTime(state.tideLeft)} of tide to spare` : (fin.reason || state.spec.name), 640, y + 104);
  if (fin.escaped) { ctx.font = '38px Georgia'; ctx.fillStyle = '#ffd873'; ctx.fillText('★'.repeat(fin.stars) + '☆'.repeat(3 - fin.stars), 640, y + 148); }
  const rows = [
    ['TIME', formatTime(state.time)], ['STEPS', String(state.steps)],
    ['MAP FILLED', `${mapPercent(state)}%`], ['SCORE', String(p.score)],
    ['KEYS ⚷', `${p.keys}/${state.keysNeeded}`], ['RELICS ◆', `${p.relics}/${state.relicsTotal}`],
    ['COINS ●', String(p.coins)], ['BACKTRACKS', String(state.backtracks)],
  ];
  rows.forEach(([label, value], i) => {
    const col = i % 4, row = (i / 4) | 0;
    const cx = x + 95 + col * 170, cy = y + 196 + row * 74;
    ctx.font = 'bold 13px Georgia'; ctx.fillStyle = '#8fb3a8'; ctx.fillText(label, cx, cy);
    ctx.font = 'bold 34px Georgia'; ctx.fillStyle = '#f3e9d2'; ctx.fillText(value, cx, cy + 38);
  });
  ctx.font = 'bold 18px Georgia'; ctx.fillStyle = '#ffd873'; ctx.textAlign = 'left';
  ctx.fillText(`GOALS ${state.goalsDone.size}/12`, x + 40, y + 372);
  ctx.font = '15.5px Georgia';
  GOALS.forEach((g, i) => {
    const col = i % 3, row = (i / 3) | 0;
    const done = state.goalsDone.has(g.id);
    ctx.fillStyle = done ? '#7dffb0' : '#5d7a72';
    ctx.fillText(`${done ? '✓' : '·'} ${g.name}`, x + 40 + col * 225, y + 400 + row * 26);
  });
  ui.buttons = [];
  const buttons = fin.escaped && state.mode === 'campaign' && state.levelIndex < CAMPAIGN.length - 1
    ? [['next', '▶ NEXT MAZE'], ['retry', '↻ REPLAY'], ['menu', '☰ MENU']]
    : fin.escaped && state.mode === 'endless'
      ? [['next', '▼ DESCEND DEEPER'], ['retry', '↻ REPLAY'], ['menu', '☰ MENU']]
      : [['retry', '↻ TRY AGAIN'], ['menu', '☰ MENU']];
  buttons.forEach(([action, label], i) => {
    const bw = 210, bx = 640 - (buttons.length * bw + (buttons.length - 1) * 18) / 2 + i * (bw + 18), by = y + h - 72;
    ctx.fillStyle = i === 0 ? '#c9a44c' : '#17455c'; roundRect(ctx, bx, by, bw, 50, 11); ctx.fill();
    ctx.fillStyle = i === 0 ? '#231803' : '#f3e9d2'; ctx.font = 'bold 20px Georgia'; ctx.textAlign = 'center';
    ctx.fillText(label, bx + bw / 2, by + 33);
    ui.buttons.push({ x: bx, y: by, w: bw, h: 50, action });
  });
}

export function drawPause(ctx, ui) {
  ctx.fillStyle = 'rgba(4,12,18,0.72)'; ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffd873'; ctx.font = 'bold 54px Georgia';
  ctx.fillText('⏸ PAUSED', 640, 300);
  ctx.font = '20px Georgia'; ctx.fillStyle = '#cfe6dd';
  ctx.fillText('The tide waits for no one — except now. Press P to keep running.', 640, 344);
  ui.buttons = [{ x: 530, y: 380, w: 220, h: 52, action: 'resume' }, { x: 530, y: 448, w: 220, h: 52, action: 'menu' }];
  ctx.fillStyle = '#c9a44c'; roundRect(ctx, 530, 380, 220, 52, 11); ctx.fill();
  ctx.fillStyle = '#231803'; ctx.font = 'bold 21px Georgia'; ctx.fillText('▶ RESUME', 640, 414);
  ctx.fillStyle = '#17455c'; roundRect(ctx, 530, 448, 220, 52, 11); ctx.fill();
  ctx.fillStyle = '#f3e9d2'; ctx.fillText('☰ MENU', 640, 482);
}

function wrapText(ctx, text, cx, y, maxW, lineH) {
  const words = text.split(' '); let line = '', yy = y;
  for (const word of words) {
    if (ctx.measureText(`${line} ${word}`).width > maxW && line) { ctx.fillText(line, cx, yy); line = word; yy += lineH; }
    else line = line ? `${line} ${word}` : word;
  }
  if (line) ctx.fillText(line, cx, yy);
}
