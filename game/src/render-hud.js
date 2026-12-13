// Heads-up display and full screens: menu, pause, finish.
// The top bar always shows the timed + counted run: TIME, STEPS, SCORE,
// keys, hearts, tide left and the sluice countdown — the numbers the
// brief asks screenshots to show, big enough to read at a glance.

import { CAMPAIGN, GOALS, MODES, TILES } from './data.js';
import { formatTime, mapPercent } from './engine.js';
import { echoProgress, keeperProgress } from './echo.js';
import { LAYOUT, roundRect, drawFillingMap } from './render-map.js';
import { drawLanternEye } from './render-eye.js';
import { stepsHomeLabel } from './route-ribbon.js';
import { gambitBanner } from './gambit.js';

export function drawTopBar(ctx, state) {
  const p = state.player;
  ctx.fillStyle = '#0a1a26'; ctx.fillRect(0, 0, 1280, 64);
  ctx.fillStyle = '#c9a44c'; ctx.fillRect(0, 62, 1280, 2);
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffd873'; ctx.font = 'bold 24px Georgia';
  ctx.fillText('🏮 LANTERNFALL v4', 14, 40);
  ctx.font = '14px Georgia'; ctx.fillStyle = '#b9c9c4';
  ctx.fillText(state.spec.name, 292, 26);
  ctx.fillText(`${MODES.find((m) => m.id === state.mode)?.name || ''} · seed ${state.seed % 100000}`, 292, 47);

  const stat = (x, label, value, color = '#f3e9d2') => {
    ctx.textAlign = 'center';
    ctx.font = 'bold 11px Georgia'; ctx.fillStyle = '#8fb3a8'; ctx.fillText(label, x, 19);
    ctx.font = 'bold 26px Georgia'; ctx.fillStyle = color; ctx.fillText(value, x, 49);
  };
  stat(612, 'TIME', formatTime(state.time));
  stat(700, 'STEPS', String(state.steps), '#a8ffe9');
  stat(792, 'SCORE', String(p.score), '#ffd873');
  stat(878, 'KEYS ⚷', `${p.keys}/${state.keysNeeded}`, p.keys >= state.keysNeeded ? '#7dffb0' : '#ffe45e');
  stat(962, 'HEARTS', '♥'.repeat(Math.max(0, p.hearts)) || '—', '#ff6b6b');
  stat(1046, '⇄ SLUICE', `${Math.ceil(state.sluiceT)}s`, state.sluiceT <= 3 ? '#ffb347' : '#2ee6c8');
  // Tide countdown bar.
  const frac = Math.max(0, state.tideLeft / state.tideTotal);
  ctx.textAlign = 'left'; ctx.font = 'bold 11px Georgia'; ctx.fillStyle = '#8fb3a8';
  ctx.fillText(`TIDE ${formatTime(state.tideLeft)}`, 1112, 19);
  ctx.fillStyle = '#12303e'; roundRect(ctx, 1112, 27, 152, 17, 6); ctx.fill();
  ctx.fillStyle = frac < 0.22 ? '#ff5e5e' : '#3fa7d6';
  if (frac > 0) { roundRect(ctx, 1112, 27, Math.max(8, 152 * frac), 17, 6); ctx.fill(); }
  ctx.font = 'bold 12px Georgia'; ctx.fillStyle = '#b9c9c4';
  ctx.fillText(`flood ${Math.round((1 - frac) * 100)}%`, 1112, 58);
}

export function drawSidePanel(ctx, state, now) {
  const s = LAYOUT.side;
  drawFillingMap(ctx, state, s.x, s.y, s.w, 228);
  const p = state.player, y = s.y + 238;
  ctx.fillStyle = '#0a1a26'; roundRect(ctx, s.x, y, s.w, 186, 10); ctx.fill();
  ctx.strokeStyle = '#c9a44c'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffd873'; ctx.font = 'bold 16px Georgia';
  ctx.fillText('OBJECTIVE', s.x + 12, y + 24);
  ctx.font = 'bold 15.5px Georgia'; ctx.fillStyle = '#f3e9d2';
  const obj = p.keys < state.keysNeeded
    ? `Find ${state.keysNeeded - p.keys} more Sun Key${state.keysNeeded - p.keys > 1 ? 's' : ''} ⚷ in the dead ends`
    : 'Gate open ★ — reach the EXIT before the tide!';
  wrapTextLeft(ctx, obj, s.x + 12, y + 47, s.w - 24, 19);
  ctx.font = 'bold 16.5px Georgia'; ctx.fillStyle = '#ffd23c';
  ctx.fillText(stepsHomeLabel(state), s.x + 12, y + 92);
  ctx.font = '14px Georgia'; ctx.fillStyle = '#b9c9c4';
  ctx.fillText(`Relics ◆ ${p.relics}/${state.relicsTotal} · Map ${mapPercent(state)}% · Par ${formatTime(state.par)} · Planks ═ ${p.planks} · Ropes § ${p.ropes}`, s.x + 12, y + 114);
  // The echo race, counted like the run itself: you vs your ghost.
  const echoPct = Math.round(echoProgress(state.echo) * 100);
  const youPct = Math.round(keeperProgress(state) * 100);
  ctx.fillStyle = '#6be8ff'; ctx.font = 'bold 15px Georgia';
  ctx.fillText(state.echo?.finished
    ? `◉ ECHO HOME ${formatTime(state.echo.finishTime || 0)} · YOU ${youPct}%`
    : `◉ ECHO RACE — echo ${echoPct}% · you ${youPct}% ${youPct >= echoPct ? 'AHEAD!' : 'BEHIND'}`, s.x + 12, y + 136);
  ctx.fillStyle = '#12303e'; roundRect(ctx, s.x + 12, y + 143, 328, 8, 4); ctx.fill();
  ctx.fillStyle = '#6be8ff';
  if (echoPct > 0) { roundRect(ctx, s.x + 12, y + 143, Math.max(6, 328 * echoPct / 100), 8, 4); ctx.fill(); }
  ctx.fillStyle = '#ffd873';
  ctx.beginPath(); ctx.arc(s.x + 12 + 328 * youPct / 100, y + 147, 6, 0, 7); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = '#2ee6c8'; ctx.font = 'bold 14.5px Georgia';
  ctx.fillText(gambitBanner(state) || `⇄ ${state.sluices.length} sluices / ${state.sluicePeriod}s · turns ${state.stats.turns}${state.decoy ? ' · DECOY ♨ lit' : p.moth ? ' · moth 🦋' : ''}`, s.x + 12, y + 164);
  // Oil bar.
  ctx.fillStyle = '#12303e'; roundRect(ctx, s.x + 12, y + 168, 150, 12, 5); ctx.fill();
  ctx.fillStyle = p.oil < 25 ? '#ff5e5e' : '#ffb347';
  if (p.oil > 0) { roundRect(ctx, s.x + 12, y + 168, Math.max(6, 150 * p.oil / 100), 12, 5); ctx.fill(); }
  ctx.fillStyle = '#8fb3a8'; ctx.font = '12.5px Georgia';
  ctx.fillText(`oil ${Math.round(p.oil)} · Space flare · Q compass`, s.x + 170, y + 179);
  // Goals ticking live, then the first-person Lantern Eye.
  const gy = y + 196;
  ctx.fillStyle = '#0a1a26'; roundRect(ctx, s.x, gy, s.w, 64, 10); ctx.fill();
  ctx.strokeStyle = '#33566b'; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = '#ffd873'; ctx.font = 'bold 15px Georgia';
  ctx.fillText(`GOALS ${state.goalsDone.size}/24`, s.x + 12, gy + 22);
  ctx.font = '13.5px Georgia'; ctx.fillStyle = '#7dffb0';
  const done = GOALS.filter((g) => state.goalsDone.has(g.id)).map((g) => `✓ ${g.name}`).join('  ');
  wrapTextLeft(ctx, done || 'Goals tick here as you earn them — 24 to chase.', s.x + 12, gy + 43, s.w - 24, 17);
  drawLanternEye(ctx, state, s.x, gy + 74, s.w, s.y + s.h - (gy + 74), now);
}

export function drawMenu(ctx, ui, now) {
  ctx.fillStyle = '#07141f'; ctx.fillRect(0, 0, 1280, 720);
  ctx.strokeStyle = 'rgba(62,125,148,0.35)'; ctx.lineWidth = 10;
  for (let i = 0; i < 14; i++) {
    const x = 40 + i * 92, y = 24 + ((i * 67) % 80);
    ctx.strokeRect(x, y, 58, 58);
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd873'; ctx.font = 'bold 66px Georgia';
  ctx.fillText('🏮 LANTERNFALL v4', 640, 104);
  ctx.font = 'italic 22px Georgia'; ctx.fillStyle = '#cfe6dd';
  ctx.fillText('Beat your echo home: a ghost races the perfect route, a gold ribbon threads the live way out.', 640, 138);
  ctx.font = 'bold 19px Georgia'; ctx.fillStyle = '#a8ffe9';
  ctx.fillText('30 named mazes  ·  42 tile kinds  ·  24 goals  ·  7 modes  ·  echo ghost, route ribbon, 4 warden kinds, decoys, gambit', 640, 166);

  ui.buttons = [];
  MODES.forEach((mode, i) => {
    const x = 16 + i * 179, y = 184, w = 169, h = 86;
    const active = ui.mode === mode.id;
    ctx.fillStyle = active ? '#17455c' : '#0d2434'; roundRect(ctx, x, y, w, h, 12); ctx.fill();
    ctx.strokeStyle = active ? '#ffd873' : '#33566b'; ctx.lineWidth = active ? 3 : 1.5; ctx.stroke();
    ctx.fillStyle = '#ffd873'; ctx.font = 'bold 15px Georgia'; ctx.textAlign = 'center';
    ctx.fillText(mode.name, x + w / 2, y + 30);
    ctx.fillStyle = '#cfe6dd'; ctx.font = '12.5px Georgia';
    wrapText(ctx, mode.blurb, x + w / 2, y + 52, w - 18, 16);
    ui.buttons.push({ x, y, w, h, action: `mode:${mode.id}` });
  });

  ctx.textAlign = 'left'; ctx.fillStyle = '#ffd873'; ctx.font = 'bold 19px Georgia';
  ctx.fillText('CAMPAIGN — pick a drowning, turning maze', 40, 300);
  CAMPAIGN.forEach((level, i) => {
    const col = i % 5, row = (i / 5) | 0;
    const x = 24 + col * 250, y = 306 + row * 39, w = 240, h = 35;
    const locked = i > ui.unlocked;
    const active = ui.mode === 'campaign' && ui.levelIndex === i;
    ctx.fillStyle = active ? '#17455c' : '#0d2434'; roundRect(ctx, x, y, w, h, 9); ctx.fill();
    ctx.strokeStyle = active ? '#ffd873' : '#33566b'; ctx.lineWidth = active ? 3 : 1; ctx.stroke();
    ctx.fillStyle = locked ? '#5d7a72' : '#f3e9d2'; ctx.font = 'bold 13px Georgia';
    ctx.fillText(locked ? `🔒 ${level.name}` : level.name, x + 10, y + 16);
    ctx.font = '11.5px Georgia'; ctx.fillStyle = '#8fb3a8';
    ctx.fillText(`${level.w}×${level.h} · ${level.keys} keys · tide ${formatTime(level.tide)} · ${level.wardens} wardens · sluice ${level.sluice}s${ui.best[i] ? ` · best ${ui.best[i]}` : ''}`, x + 10, y + 31);
    if (!locked) ui.buttons.push({ x, y, w, h, action: `level:${i}` });
  });

  const gy = 552;
  ctx.fillStyle = '#ffd873'; ctx.font = 'bold 16px Georgia';
  ctx.fillText('24 GOALS', 40, gy);
  ctx.font = '12.5px Georgia'; ctx.fillStyle = '#cfe6dd';
  GOALS.forEach((g, i) => {
    const col = i % 4, row = (i / 4) | 0;
    ctx.fillText(`• ${g.name}`, 40 + col * 205, gy + 20 + row * 16);
  });
  ctx.fillStyle = '#ffd873'; ctx.font = 'bold 16px Georgia';
  ctx.fillText('42 TILE KINDS', 896, gy);
  ctx.font = '15px Georgia'; ctx.fillStyle = '#f3e9d2';
  wrapTextLeft(ctx, TILES.map((t) => t.glyph).join(' '), 896, gy + 24, 344, 20);
  ctx.font = '13px Georgia'; ctx.fillStyle = '#8fb3a8';
  wrapTextLeft(ctx, 'echo, route ribbon, decoy, tide chart, ember, echo bell, rope, north star, gambit', 896, gy + 66, 344, 17);

  const bx = 470, by = 662, bw = 340, bh = 48;
  ctx.fillStyle = '#c9a44c'; roundRect(ctx, bx, by, bw, bh, 12); ctx.fill();
  ctx.fillStyle = '#231803'; ctx.font = 'bold 24px Georgia'; ctx.textAlign = 'center';
  ctx.fillText('▶  LIGHT THE LANTERN', 640, by + 32);
  ui.buttons.push({ x: bx, y: by, w: bw, h: bh, action: 'start' });
  void now;
}

export function drawFinish(ctx, state, ui) {
  const fin = state.finished, p = state.player;
  ctx.fillStyle = 'rgba(4,12,18,0.72)'; ctx.fillRect(0, 0, 1280, 720);
  const x = 270, y = 56, w = 740, h = 608;
  ctx.fillStyle = '#0d2434'; roundRect(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = fin.escaped ? '#7dffb0' : '#ff6b6b'; ctx.lineWidth = 3; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = fin.escaped ? '#7dffb0' : '#ff8a80'; ctx.font = 'bold 52px Georgia';
  ctx.fillText(fin.escaped ? '★ YOU ESCAPED ★' : 'THE TIDE WINS', 640, y + 68);
  ctx.font = 'italic 19px Georgia'; ctx.fillStyle = '#cfe6dd';
  ctx.fillText(fin.escaped ? `${state.spec.name} — out with ${formatTime(state.tideLeft)} of tide to spare` : (fin.reason || state.spec.name), 640, y + 100);
  if (fin.escaped) { ctx.font = '38px Georgia'; ctx.fillStyle = '#ffd873'; ctx.fillText('★'.repeat(fin.stars) + '☆'.repeat(3 - fin.stars), 640, y + 142); }
  const rows = [
    ['TIME', formatTime(state.time)], ['STEPS', String(state.steps)],
    ['MAP FILLED', `${mapPercent(state)}%`], ['SCORE', String(p.score)],
    ['KEYS ⚷', `${p.keys}/${state.keysNeeded}`], ['RELICS ◆', `${p.relics}/${state.relicsTotal}`],
    ['⇄ SLUICE TURNS', String(state.stats.turns)], ['BRIDGES ═', String(state.stats.bridges)],
  ];
  rows.forEach(([label, value], i) => {
    const col = i % 4, row = (i / 4) | 0;
    const cx = x + 100 + col * 180, cy = y + 186 + row * 72;
    ctx.font = 'bold 13px Georgia'; ctx.fillStyle = '#8fb3a8'; ctx.fillText(label, cx, cy);
    ctx.font = 'bold 34px Georgia'; ctx.fillStyle = '#f3e9d2'; ctx.fillText(value, cx, cy + 38);
  });
  ctx.font = 'bold 18px Georgia'; ctx.fillStyle = '#ffd873'; ctx.textAlign = 'left';
  ctx.fillText(`GOALS ${state.goalsDone.size}/24${fin.gambitLabel ? `  ·  ${fin.gambitLabel}` : fin.escaped && state.echo && !state.echo.finished ? '  ·  ◉ YOU OUTRAN YOUR ECHO +500' : state.echo?.finished ? `  ·  ◉ echo home in ${formatTime(state.echo.finishTime || 0)}` : ''}`, x + 40, y + 348);
  ctx.font = '15px Georgia';
  GOALS.forEach((g, i) => {
    const col = i % 4, row = (i / 4) | 0;
    const done = state.goalsDone.has(g.id);
    ctx.fillStyle = done ? '#7dffb0' : '#5d7a72';
    ctx.fillText(`${done ? '✓' : '·'} ${g.name}`, x + 40 + col * 178, y + 374 + row * 23);
  });
  ui.buttons = [];
  const buttons = fin.escaped && state.mode === 'campaign' && state.levelIndex < CAMPAIGN.length - 1
    ? [['next', '▶ NEXT MAZE'], ['retry', '↻ REPLAY'], ['menu', '☰ MENU']]
    : fin.escaped && state.mode === 'endless'
      ? [['next', '▼ DESCEND DEEPER'], ['retry', '↻ REPLAY'], ['menu', '☰ MENU']]
      : [['retry', '↻ TRY AGAIN'], ['menu', '☰ MENU']];
  buttons.forEach(([action, label], i) => {
    const bw = 210, bx = 640 - (buttons.length * bw + (buttons.length - 1) * 18) / 2 + i * (bw + 18), by = y + h - 70;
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

function wrapTextLeft(ctx, text, x, y, maxW, lineH) {
  const words = text.split(' '); let line = '', yy = y;
  for (const word of words) {
    if (ctx.measureText(`${line} ${word}`).width > maxW && line) { ctx.fillText(line, x, yy); line = word; yy += lineH; }
    else line = line ? `${line} ${word}` : word;
  }
  if (line) ctx.fillText(line, x, yy);
}
