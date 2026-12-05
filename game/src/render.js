export function renderAtelier(ctx, state, cover = false, hover = null) {
  const zones = [];
  drawPaper(ctx);
  if (cover) {
    const area = { x: 39, y: 201, w: 727, tile: 94 };
    rule(ctx, 40, 153, 766);
    label(ctx, 'THE WORD ATELIER', 40, 94, 26);
    label(ctx, 'SLATE PREVIEW', 766, 94, 24, muted, 'right');
    label(ctx, state.history.join('  →  '), 41, 174, 28, ink, 'left', true);
    drawSlateAndMold(ctx, state, area, zones, true, hover);
    drawDilemmaPreview(ctx, state, { x: 40, y: 344, w: 365 }, state.selected);
    drawCoverCard(ctx, zones, hover);
  } else if (state.phase === 'END') {
    drawExhibition(ctx, state, zones, hover);
  } else {
    drawHud(ctx, state);
    drawHistory(ctx, state);
    drawSlateAndMold(ctx, state, { x: 300, y: 241, w: 575, tile: 74 }, zones, false, hover);
    if (state.phase === 'CARVE') {
      drawDilemmaPreview(ctx, state, { x: 300, y: 385, w: 575 }, state.selected);
    } else {
      drawStatus(ctx, state, zones, hover);
    }
    drawControls(ctx, state, zones, hover);
  }
  return zones;
}

function drawSlateAndMold(ctx, state, area, zones, cover, hover) {
  const word = currentWord(state);
  const current = state.selected;
  const preview = state.phase === 'CARVE' ? previewCutDilemma(state, current) : null;
  const mold = cover ? { x: 427, y: 465, w: 339, h: 237 } : { x: 898, y: 172, w: 342, h: 477 };
  const tileLeft = area.x + (area.w - word.length * area.tile + 8) / 2;
  plate(ctx, area.x, area.y, area.w, 117, 17, ['#d9cabb', '#aea08f'], '#7c6b56');
  inset(ctx, area.x + 8, area.y + 8, area.w - 16, 99, 12, '#b9a995');
  for (const [index, letter] of [...word].entries()) {
    const x = tileLeft + index * area.tile;
    const active = state.phase === 'CARVE' && current === index;
    const style = active ? (preview?.valid ? 'valid' : 'invalid') : 'stone';
    tile(ctx, letter, x, area.y + 15, area.tile - 8, 82, state.hint === index && state.phase === 'CARVE' ? 'hint' : style, 53);
    if (active && !preview?.valid) crack(ctx, x + area.tile - 29, area.y + 23);
    if (!cover && state.phase === 'CARVE') hit(zones, 'cut', x, area.y + 15, area.tile - 8, 82, index);
  }
  drawMold(ctx, state, mold, zones, cover, hover);
  if (cover || state.flight) {
    const flight = state.flight;
    const origin = cover ? tileLeft + current * area.tile + (area.tile - 8) / 2
      : area.x + (area.w - flight.count * area.tile) / 2 + (flight.index + 0.5) * area.tile;
    const end = mold.x + 25 + (state.shards.length - (cover ? 0 : 1)) * 75 + 32;
    const startY = area.y + 101;
    const endY = mold.y + 111;
    const bend = cover ? origin + 146 : origin + 120;
    ctx.save();
    ctx.strokeStyle = '#a16a24';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    ctx.moveTo(origin, startY);
    ctx.quadraticCurveTo(bend, startY - 12, end, endY);
    ctx.stroke();
    ctx.restore();
    if (cover) {
      tile(ctx, `+${preview.shard}`, end - 27, endY - 20, 54, 49, 'brass', 29);
    } else {
      const t = flight.progress;
      const x = (1 - t) ** 2 * origin + 2 * (1 - t) * t * bend + t ** 2 * end;
      const y = (1 - t) ** 2 * startY + 2 * (1 - t) * t * (startY - 12) + t ** 2 * endY;
      tile(ctx, flight.letter, x - 22, y - 21, 44, 42, 'brass', 28);
    }
  }
}

function drawDilemmaPreview(ctx, state, area, selected) {
  const preview = previewCutDilemma(state, selected);
  if (!preview) return;
  const { x, y, w } = area;
  const color = preview.valid ? green : red;
  panel(ctx, x, y, w, 263);
  label(ctx, 'NOW', x + 21, y + 33, 24, muted);
  if (preview.valid) {
    label(ctx, preview.word, x + 21, y + 63, 49, color, 'left', true);
    label(ctx, `+${preview.points} PT`, x + w - 20, y + 78, 26, color, 'right');
  } else {
    label(ctx, preview.message, x + 21, y + 75, 27, red);
    crack(ctx, x + w - 42, y + 77);
  }
  rule(ctx, x + 21, y + 130, x + w - 20);
  label(ctx, 'LATER', x + 21, y + 146, 24, muted);
  if (preview.valid) {
    const next = preview.deadEnd ? '0 NEXT CUTS · DEAD END'
      : preview.word.length === 3 ? 'CORE READY TO CAST'
        : `${preview.nextCuts} NEXT ${preview.nextCuts === 1 ? 'CUT' : 'CUTS'}`;
    label(ctx, next, x + 21, y + 179, 25, preview.deadEnd ? red : green);
    label(ctx, `+${preview.shard} → Mold`, x + 21, y + 215, 26, bronze);
  }
}

import { currentWord, exhibition, HINT_LIMIT, previewCutDilemma, UNDO_LIMIT } from './engine.js';

const ink = '#2a2622';
const muted = '#645348';
const green = '#1f7a68';
const red = '#a53229';
const bronze = '#744813';
const serif = 'Georgia, "Palatino Linotype", serif';

function drawPaper(ctx) {
  const paper = ctx.createRadialGradient(614, 319, 175, 614, 350, 758);
  paper.addColorStop(0, '#faf3e7');
  paper.addColorStop(0.72, '#f4ede0');
  paper.addColorStop(1, '#e8decb');
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, 1280, 800);
  ctx.fillStyle = '#6d4a2b12';
  for (let index = 0; index < 2100; index++) {
    const x = (index * 32719 % 12803) / 10;
    const y = (index * index * 157 % 7999) / 10;
    ctx.fillRect(x, y, 1 + index % 3, 1);
  }
  ctx.strokeStyle = '#98734f65';
  ctx.lineWidth = 1;
  ctx.strokeRect(18.5, 18.5, 1243, 763);
  ctx.strokeStyle = '#98734f35';
  ctx.strokeRect(24.5, 24.5, 1231, 751);
}

function drawCoverCard(ctx, zones, hover) {
  plate(ctx, 796, 49, 442, 692, 18, ['#fff9ed', '#f1e2cd'], '#b49167');
  inset(ctx, 808, 61, 418, 663, 12, '#ba976f');
  label(ctx, 'CARVE', 1017, 82, 95, ink, 'center', true);
  label(ctx, '& CAST', 1017, 166, 95, ink, 'center', true);
  rule(ctx, 831, 278, 1203);
  const rules = [
    ['Carve one letter at a time.', 'Keep a real word down to 3.'],
    ['Save all four shards.', 'Drop them into the mold.'],
    ['Cast a second word.', 'Rearrange all four shards.'],
  ];
  for (const [index, [title, detail]] of rules.entries()) {
    const y = 298 + index * 78;
    ctx.fillStyle = ['#1f7a68', '#a96f25', '#a96f25'][index];
    ctx.fillRect(832, y + 4, 4, 47);
    label(ctx, title, 850, y, 27, ink, 'left', true);
    label(ctx, detail, 850, y + 31, 24, muted);
  }
  rule(ctx, 831, 532, 1203);
  label(ctx, 'Click or ← → + Enter to carve', 1017, 545, 24, ink, 'center');
  label(ctx, 'Type to cast · Z Undo · H Hint', 1017, 578, 24, muted, 'center');
  button(ctx, zones, hover, 'start', 'START 5-SLATE RUN (ENTER)', 827, 633, 380, 62);
}

function drawHud(ctx, state) {
  label(ctx, 'CARVE & CAST', 40, 40, 46, ink, 'left', true);
  label(ctx, `SLATE ${state.index + 1}/${state.slates.length}`, 40, 106, 27);
  label(ctx, `SCORE  ${state.score}`, 306, 106, 27);
  label(ctx, `UNDO  ${state.undoLeft}/${UNDO_LIMIT}`, 760, 106, 27);
  label(ctx, `HINT  ${state.hintsLeft}/${HINT_LIMIT}`, 1240, 106, 27, ink, 'right');
  rule(ctx, 40, 151, 1240);
  const phase = state.phase === 'FORGED' || state.phase === 'CAST' ? 'CAST' : 'CARVE';
  label(ctx, phase, 300, 181, 32, green);
  label(ctx, `${state.shards.length} / ${state.slates[state.index].carved.length} CUTS`, 875, 184, 24, muted, 'right');
}

function drawHistory(ctx, state) {
  label(ctx, 'CARVE HISTORY', 40, 183, 24, muted);
  for (const [index, word] of state.history.entries()) {
    const y = 230 + index * 79;
    const active = index === state.history.length - 1;
    plate(ctx, 40 + index * 5, y, 229 - index * 5, 67, 9,
      active ? ['#e9efe3', '#c6d8c5'] : ['#fcf8f0', '#e3d6c5'], active ? green : '#8f7c69');
    label(ctx, word, 58 + index * 5, y + 11, 36, active ? green : ink, 'left', true);
  }
}

function drawMold(ctx, state, box, zones, cover, hover) {
  const { x, y, w, h } = box;
  plate(ctx, x, y, w, h, 19, ['#f3d18b', '#d9a95c', '#e4ba73'], '#80541f');
  inset(ctx, x + 9, y + 9, w - 18, h - 23, 13, '#8a591e');
  for (const dx of [15, w - 15]) {
    for (const dy of [15, h - 19]) rivet(ctx, x + dx, y + dy);
  }
  label(ctx, 'BRASS MOLD', x + w / 2, y + 29, 29, '#573714', 'center', true);
  for (let index = 0; index < 4; index++) {
    const sx = x + 25 + index * 75;
    recess(ctx, sx, y + 79, 64, 67);
    if (state.shards[index] && !state.arrangement.includes(index)) {
      const hot = state.hint === index || (hover?.action === 'shard' && hover.index === index);
      tile(ctx, state.shards[index], sx + 3, y + 82, 58, 57, hot ? 'hint' : 'brass', 38);
    } else if (state.arrangement.includes(index)) {
      label(ctx, state.shards[index], sx + 32, y + 91, 35, '#f5dba9', 'center', true);
    }
    if (state.phase === 'CAST' && state.shards[index]) hit(zones, 'shard', sx, y + 79, 64, 67, index);
  }
  if (cover) {
    label(ctx, 'SHARDS → TWIN WORD', x + w / 2, y + 173, 24, '#573714', 'center');
    return;
  }
  rule(ctx, x + 24, y + 177, x + w - 24);
  label(ctx, 'TWIN RELIC', x + w / 2, y + 201, 28, '#573714', 'center', true);
  for (let index = 0; index < 4; index++) {
    const sx = x + 25 + index * 75;
    const shardIndex = state.arrangement[index];
    recess(ctx, sx, y + 251, 64, 74);
    if (shardIndex !== undefined) {
      tile(ctx, state.shards[shardIndex], sx + 3, y + 254, 58, 65, state.phase === 'FORGED' ? 'valid' : 'brass', 41);
      if (state.phase === 'CAST') hit(zones, 'shard', sx, y + 251, 64, 74, shardIndex);
    }
  }
  if (state.phase === 'CAST') button(ctx, zones, hover, 'forge', 'FORGE (ENTER)', x + 24, y + 364, w - 48, 61);
  else label(ctx, state.phase === 'FORGED' ? 'CAST IN BRASS' : 'COLLECT FOUR SHARDS', x + w / 2, y + 381, 24, '#573714', 'center');
}

function drawStatus(ctx, state, zones, hover) {
  panel(ctx, 300, 385, 575, 263);
  if (state.phase === 'FORGED') {
    const result = state.results.at(-1);
    inset(ctx, 312, 397, 551, 235, 10, '#1f7a6880');
    label(ctx, 'TWIN FORGED!', 327, 417, 28, green);
    label(ctx, `${result.core} + ${result.twin}`, 327, 464, 57, green, 'left', true);
    label(ctx, `+${result.points} PT`, 843, 485, 35, green, 'right');
    rule(ctx, 327, 541, 848);
    label(ctx, `FORGE +${result.forgePoints} PT`, 327, 562, 24, bronze);
    if (result.perfect) label(ctx, 'PERFECT ×1.5', 846, 562, 24, green, 'right');
  } else if (state.phase === 'FAILED') {
    label(ctx, 'SLATE FAILED', 324, 417, 32, red);
    label(ctx, 'No route forward. Undo exhausted.', 324, 475, 27, muted);
    label(ctx, `+${state.results.at(-1).points} PT`, 324, 523, 28, red);
  } else {
    label(ctx, 'CAST YOUR TWIN', 324, 424, 32, bronze);
    label(ctx, 'Click or type the shards in order.', 324, 483, 27);
    label(ctx, 'Backspace removes the last shard.', 324, 526, 25, muted);
    if (state.shards.some(letter => letter === 'H' || letter === 'Z') && state.hint === null) {
      label(ctx, 'Use Shift to type H or Z.', 324, 582, 25, muted);
    }
    if (state.hint !== null) label(ctx, `HINT · TRY ${state.shards[state.hint]} NEXT`, 324, 582, 25, green);
  }
  if (state.phase === 'FORGED' || state.phase === 'FAILED') {
    const title = state.index + 1 === state.slates.length ? 'EXHIBITION (ENTER)' : 'NEXT SLATE (ENTER)';
    button(ctx, zones, hover, 'advance', title, 898, 679, 342, 55);
  }
}

function drawControls(ctx, state, zones, hover) {
  rule(ctx, 40, 665, 1240);
  if (['FORGED', 'FAILED'].includes(state.phase)) return;
  button(ctx, zones, hover, 'undo', 'UNDO (Z)', 40, 683, 171, 55, !state.shards.length || !state.undoLeft);
  button(ctx, zones, hover, 'hint', 'HINT (H)', 225, 683, 167, 55, !state.hintsLeft);
  const warning = state.feedback || (state.phase === 'CARVE' && state.hint !== null ? `HINT · CARVE ${currentWord(state)[state.hint]}` : '');
  if (warning) label(ctx, warning, 420, 695, 24, warning.startsWith('HINT') ? green : red);
  else label(ctx, state.phase === 'CAST' ? 'TYPE OR CLICK SHARDS' : 'CLICK OR USE ← → + ENTER', 420, 695, 24, muted);
}

function drawExhibition(ctx, state, zones, hover) {
  const { rank, title, perfect } = exhibition(state);
  label(ctx, 'CARVE & CAST', 44, 48, 26, bronze, 'left', true);
  label(ctx, 'The Exhibition', 40, 97, 83, ink, 'left', true);
  label(ctx, title, 44, 203, 27, green);
  plate(ctx, 1057, 69, 179, 166, 16, ['#f5d998', '#d8a04d'], '#8d591d');
  inset(ctx, 1066, 78, 161, 144, 10, '#9b691f');
  label(ctx, 'RANK', 1147, 88, 25, bronze, 'center');
  label(ctx, rank, 1147, 111, 96, '#5b3a15', 'center', true);
  rule(ctx, 44, 262, 1236);
  for (const [index, result] of state.results.entries()) {
    const x = 44 + index * 241;
    const center = x + 114;
    plate(ctx, x, 312, 228, 279, 13, ['#faf6ee', '#ded1be'], '#877563');
    inset(ctx, x + 8, 320, 212, 255, 8, '#9f8d77');
    label(ctx, result.word, center, 342, 33, ink, 'center', true);
    if (result.failed) {
      label(ctx, 'FAILED', center, 439, 32, red, 'center');
    } else {
      label(ctx, result.core, center, 397, 48, green, 'center', true);
      plate(ctx, x + 20, 459, 188, 56, 7, ['#f5d998', '#d8a04d'], '#8d591d');
      label(ctx, result.twin, center, 465, 40, '#593812', 'center', true);
    }
    label(ctx, `${result.points} PT`, center, 524, 25, result.perfect ? green : muted, 'center');
    if (result.perfect) label(ctx, 'PERFECT', center, 553, 24, green, 'center');
  }
  rule(ctx, 44, 620, 1236);
  label(ctx, 'TOTAL SCORE', 45, 646, 25, muted);
  label(ctx, String(state.score), 43, 674, 56, ink, 'left', true);
  label(ctx, 'PERFECT SLATES', 307, 646, 25, muted);
  label(ctx, `${perfect} / ${state.slates.length}`, 307, 674, 56, green, 'left', true);
  button(ctx, zones, hover, 'restart', 'PLAY AGAIN (ENTER)', 884, 660, 352, 68);
}

function label(ctx, text, x, y, size, color = ink, align = 'left', classic = false) {
  ctx.font = `bold ${size}px ${classic ? serif : 'system-ui, sans-serif'}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'top';
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function shape(ctx, x, y, w, h, radius) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
}

function gradient(ctx, y, h, colors) {
  const fill = ctx.createLinearGradient(0, y, 0, y + h);
  colors.forEach((color, index) => fill.addColorStop(index / (colors.length - 1), color));
  return fill;
}

function plate(ctx, x, y, w, h, radius, colors, edge) {
  ctx.save();
  ctx.shadowColor = '#50381c36';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 5;
  shape(ctx, x, y + 4, w, h, radius);
  ctx.fillStyle = edge;
  ctx.fill();
  ctx.restore();
  shape(ctx, x, y, w, h, radius);
  ctx.fillStyle = gradient(ctx, y, h, colors);
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = edge;
  ctx.stroke();
}

function inset(ctx, x, y, w, h, radius, edge) {
  shape(ctx, x, y, w, h, radius);
  ctx.lineWidth = 1;
  ctx.strokeStyle = edge;
  ctx.stroke();
  shape(ctx, x + 1, y + 1, w - 2, h - 2, radius);
  ctx.strokeStyle = '#fff7e6a0';
  ctx.stroke();
}

function panel(ctx, x, y, w, h) {
  plate(ctx, x, y, w, h, 14, ['#fff9ef', '#f1e4d3'], '#b69977');
}

function recess(ctx, x, y, w, h) {
  shape(ctx, x, y, w, h, 8);
  ctx.fillStyle = gradient(ctx, y, h, ['#70471e', '#9b6531', '#be8c4f']);
  ctx.fill();
  inset(ctx, x, y, w, h, 8, '#734716');
}

function rivet(ctx, x, y) {
  ctx.beginPath();
  ctx.arc(x, y, 4, 0, Math.PI * 2);
  ctx.fillStyle = '#9d6929';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x - 1, y - 1, 1.5, 0, Math.PI * 2);
  ctx.fillStyle = '#ffe4a4';
  ctx.fill();
}

function tile(ctx, letter, x, y, w, h, style, size) {
  const palettes = {
    stone: ['#faf6ee', '#e7ddd0', ink],
    valid: ['#eef6e9', '#c1dbcb', green],
    invalid: ['#fff0e9', '#eac0ae', red],
    hint: ['#ffebac', '#edc175', '#9c5d11'],
    brass: ['#f9df98', '#d5a04d', '#7c4f10'],
  };
  const [top, bottom, edge] = palettes[style];
  plate(ctx, x, y, w, h, 8, [top, bottom], edge);
  inset(ctx, x + 4, y + 4, w - 8, h - 8, 5, '#72593d55');
  label(ctx, letter, x + w / 2, y + (h - size) / 2, size, edge, 'center', true);
}

function rule(ctx, x, y, end) {
  ctx.fillStyle = '#95755580';
  ctx.fillRect(x, y, end - x, 1);
  ctx.fillStyle = '#fff9eecc';
  ctx.fillRect(x, y + 1, end - x, 1);
}

function crack(ctx, x, y) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - 8, y + 10);
  ctx.lineTo(x + 4, y + 15);
  ctx.lineTo(x - 4, y + 26);
  ctx.strokeStyle = red;
  ctx.lineWidth = 2.5;
  ctx.stroke();
}

function hit(zones, action, x, y, w, h, index) {
  zones.push({ action, x, y, w, h, index });
}

function button(ctx, zones, hover, action, title, x, y, w, h, disabled = false) {
  const active = hover?.action === action;
  const colors = disabled ? ['#e2d7c6', '#cbbba5'] : active ? ['#ffe9aa', '#e8af55'] : ['#f3cd7c', '#d69b47'];
  plate(ctx, x, y, w, h, 9, colors, disabled ? '#a7957d' : '#7c4f10');
  inset(ctx, x + 5, y + 5, w - 10, h - 10, 6, '#845a353f');
  label(ctx, title, x + w / 2, y + (h - 30) / 2, 24, disabled ? muted : '#4b2d0f', 'center');
  if (!disabled) hit(zones, action, x, y, w, h);
}
