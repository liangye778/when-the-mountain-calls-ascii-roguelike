// Rendering: the whole game is ASCII glyphs on a canvas — map left, a panel
// right that always names the seed, region, quest, true clue and gear, so
// the state of the run reads at a glance (and in a screenshot).

import { W, H, GEAR, TILE_COLORS } from './data.js';
import { region, hasGear, sightRadius, activeIntents, questLine } from './engine.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;
const TILE = 19;
const MAP_X = 14, MAP_Y = 60;
const PANEL_X = 902, PANEL_W = 364;

const CELL_BG = {
  '%': '#3a2430', '~': '#17384a', '=': '#123a5c', 'S': '#2c3648', 'x': '#3a2c22',
  '+': '#2e2440', '>': '#4a3a14', '<': '#4a3a14', '?': '#4a4214',
};

function wrap(ctx, text, maxWidth) {
  const words = String(text).split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) { lines.push(line); line = word; }
    else line = trial;
  }
  if (line) lines.push(line);
  return lines;
}

function panelTitle(ctx, x, y, text, color = '#ffd166') {
  ctx.fillStyle = color;
  ctx.font = 'bold 13px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillText(text, x, y);
  return y + 6;
}

function bar(ctx, x, y, w, frac, color) {
  ctx.fillStyle = '#232b3a'; ctx.fillRect(x, y, w, 10);
  ctx.fillStyle = color; ctx.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, 10);
  ctx.strokeStyle = '#3d4a63'; ctx.strokeRect(x + 0.5, y + 0.5, w, 10);
}

export function draw(ctx, state) {
  const r = region(state), p = state.player;
  ctx.fillStyle = '#0d1220';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Header: title, seed, region, quest — the run in one line.
  ctx.fillStyle = '#f4ecd8';
  ctx.font = 'bold 26px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillText('WHEN THE MOUNTAIN CALLS', 14, 34);
  ctx.fillStyle = '#9fb4d8';
  ctx.font = 'bold 14px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillText('an ASCII roguelike', 452, 34);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 15px ui-monospace, Menlo, Consolas, monospace';
  const chip = `SEED ${state.seed}   REGION ${state.regionIdx + 1}/9 · ${r.def.name.toUpperCase()}${state.returning ? '   ⚠ RETURN: PASS CHANGED' : ''}`;
  ctx.fillText(chip, PANEL_X - ctx.measureText(chip).width + PANEL_W, 34);
  ctx.strokeStyle = '#2c3a55';
  ctx.beginPath(); ctx.moveTo(0, 48); ctx.lineTo(VIEW_W, 48); ctx.stroke();

  drawMap(ctx, state);
  drawPanel(ctx, state);
  drawFooter(ctx, state);
  if (state.over) drawOutcome(ctx, state);
}

function drawMap(ctx, state) {
  const r = region(state), p = state.player;
  const rad = sightRadius(state);
  ctx.fillStyle = '#111827';
  ctx.fillRect(MAP_X - 4, MAP_Y - 4, W * TILE + 8, H * TILE + 8);
  ctx.strokeStyle = '#2c3a55';
  ctx.strokeRect(MAP_X - 4.5, MAP_Y - 4.5, W * TILE + 8, H * TILE + 8);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const trail = new Set(r.path.map((pt) => `${pt.x},${pt.y}`));
  const intents = activeIntents(state);
  const chargeCells = new Set();
  for (const e of intents) {
    if (e.intent.type === 'charge') {
      let x = e.x, y = e.y;
      for (let i = 0; i < 8; i++) { x += e.intent.dx; y += e.intent.dy; chargeCells.add(`${x},${y}`); }
    }
  }

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const cx = MAP_X + x * TILE + TILE / 2;
      const cy = MAP_Y + y * TILE + TILE / 2;
      const seen = Math.hypot(x - p.x, y - p.y) <= rad;
      const explored = r.explored.has(`${x},${y}`);
      if (!seen && !explored) {
        ctx.fillStyle = '#0a0f1a';
        ctx.fillRect(MAP_X + x * TILE, MAP_Y + y * TILE, TILE, TILE);
        continue;
      }
      const t = r.tiles[y][x];
      if (seen && (x + y) % 2 === 0) {
        ctx.fillStyle = '#131c2e';
        ctx.fillRect(MAP_X + x * TILE, MAP_Y + y * TILE, TILE, TILE);
      }
      if (trail.has(`${x},${y}`) && seen) {
        ctx.fillStyle = '#1b2740';
        ctx.fillRect(MAP_X + x * TILE, MAP_Y + y * TILE, TILE, TILE);
      }
      if (CELL_BG[t]) {
        ctx.fillStyle = CELL_BG[t];
        ctx.fillRect(MAP_X + x * TILE, MAP_Y + y * TILE, TILE, TILE);
      }
      if (chargeCells.has(`${x},${y}`)) {
        ctx.fillStyle = 'rgba(255,70,60,0.35)';
        ctx.fillRect(MAP_X + x * TILE, MAP_Y + y * TILE, TILE, TILE);
      }
      ctx.globalAlpha = seen ? 1 : 0.38;
      ctx.fillStyle = TILE_COLORS[t] || '#8a93a6';
      ctx.font = (t === '#' || t === '^' || t === 'T' || t === '>' || t === '<' || t === '?')
        ? 'bold 16px ui-monospace, Menlo, Consolas, monospace'
        : '15px ui-monospace, Menlo, Consolas, monospace';
      ctx.fillText(t, cx, cy + 1);
      ctx.globalAlpha = 1;
    }
  }

  // Items and the objective.
  for (const item of r.items) {
    const cx = MAP_X + item.x * TILE + TILE / 2;
    const cy = MAP_Y + item.y * TILE + TILE / 2;
    if (Math.hypot(item.x - p.x, item.y - p.y) > rad && !r.explored.has(`${item.x},${item.y}`)) continue;
    ctx.fillStyle = item.kind === 'relic' ? '#ffd700' : '#1d2b1d';
    ctx.beginPath(); ctx.arc(cx, cy, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = item.kind === 'gear' ? '#8be28b' : item.kind === 'relic' ? '#3a2c00' : '#e8d8a8';
    ctx.font = 'bold 14px ui-monospace, Menlo, Consolas, monospace';
    const glyph = item.kind === 'gear' ? GEAR[item.gearId].glyph
      : item.kind === 'relic' ? '★' : item.kind === 'ration' ? 'f' : 'o';
    ctx.fillText(glyph, cx, cy + 1);
  }
  if (state.snare && state.snare.region === state.regionIdx) {
    ctx.strokeStyle = '#e8d8a8';
    ctx.beginPath();
    ctx.arc(MAP_X + state.snare.x * TILE + TILE / 2, MAP_Y + state.snare.y * TILE + TILE / 2, 7, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Beasts, with intent marks.
  for (const e of r.enemies) {
    if (e.hp <= 0) continue;
    if (Math.hypot(e.x - p.x, e.y - p.y) > rad) continue;
    const cx = MAP_X + e.x * TILE + TILE / 2;
    const cy = MAP_Y + e.y * TILE + TILE / 2;
    ctx.fillStyle = e.intent ? '#5c1f1a' : '#2a2030';
    ctx.beginPath(); ctx.arc(cx, cy, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = e.kind === 'beast' ? '#ff7a6b' : '#f0c8c8';
    ctx.font = 'bold 16px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillText(e.glyph, cx, cy + 1);
    if (e.intent) {
      ctx.fillStyle = '#ff5147';
      ctx.font = 'bold 15px ui-monospace, Menlo, Consolas, monospace';
      ctx.fillText('!', cx + 9, cy - 9);
      if (e.intent.tx !== undefined) {
        ctx.strokeStyle = '#ff5147';
        const tx = MAP_X + e.intent.tx * TILE + TILE / 2;
        const ty = MAP_Y + e.intent.ty * TILE + TILE / 2;
        ctx.beginPath();
        ctx.moveTo(tx - 6, ty - 6); ctx.lineTo(tx + 6, ty + 6);
        ctx.moveTo(tx + 6, ty - 6); ctx.lineTo(tx - 6, ty + 6);
        ctx.stroke();
      }
    }
    if (e.stunned > 0) {
      ctx.fillStyle = '#ffe9a8';
      ctx.font = 'bold 12px ui-monospace, Menlo, Consolas, monospace';
      ctx.fillText('✦', cx - 9, cy - 9);
    }
    // HP pips
    ctx.fillStyle = '#3d4a63';
    ctx.fillRect(cx - 8, cy + 9, 16, 3);
    ctx.fillStyle = '#e05a4e';
    ctx.fillRect(cx - 8, cy + 9, 16 * Math.max(0, e.hp / e.maxHp), 3);
  }

  // The adventurer.
  const px = MAP_X + p.x * TILE + TILE / 2;
  const py = MAP_Y + p.y * TILE + TILE / 2;
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(px, py, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#20160a';
  ctx.font = 'bold 17px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillText('@', px, py + 1);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

function drawPanel(ctx, state) {
  const r = region(state), p = state.player;
  let y = MAP_Y + 16;
  const x = PANEL_X;
  ctx.fillStyle = '#121a2c';
  ctx.fillRect(x - 10, MAP_Y - 4, PANEL_W + 20, H * TILE + 8);
  ctx.strokeStyle = '#2c3a55';
  ctx.strokeRect(x - 10.5, MAP_Y - 4.5, PANEL_W + 20, H * TILE + 8);

  y = panelTitle(ctx, x, y, 'QUEST');
  ctx.fillStyle = '#f4ecd8';
  ctx.font = 'bold 14px ui-monospace, Menlo, Consolas, monospace';
  for (const line of wrap(ctx, questLine(state), PANEL_W)) { y += 17; ctx.fillText(line, x, y); }
  y += 8;
  ctx.fillStyle = '#9fb4d8';
  ctx.font = '12px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillText(r.def.blurb.slice(0, 58), x, y + 12);
  y += 24;

  y = panelTitle(ctx, x, y, 'TRUE CLUE');
  ctx.fillStyle = state.clueRead ? '#ffe9a8' : '#7d8aa5';
  ctx.font = 'italic 13px ui-monospace, Menlo, Consolas, monospace';
  const clueText = state.clueRead ? `“${state.pass.clue.text}”` : 'Unread — step on the ? stone in Region 1.';
  for (const line of wrap(ctx, clueText, PANEL_W)) { y += 16; ctx.fillText(line, x, y); }

  y += 20;
  y = panelTitle(ctx, x, y, `ADVENTURER @   TURN ${state.turn}`);
  y += 6;
  ctx.fillStyle = '#e8eef7'; ctx.font = 'bold 13px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillText(`HP ${p.hp}/${p.maxHp}`, x, y + 10);
  bar(ctx, x + 76, y, 140, p.hp / p.maxHp, p.hp > 7 ? '#5fc26e' : '#e05a4e');
  ctx.fillText(`STAM ${p.stamina}`, x + 228, y + 10);
  y += 20;
  ctx.fillStyle = '#e8d8a8';
  ctx.fillText(`Rations [F] ×${p.rations}   Stones [T] ×${p.stones}   Kills ${state.kills}`, x, y + 4);

  y += 24;
  y = panelTitle(ctx, x, y, `GEAR — decides the pass (${p.gear.length}/7)`);
  if (!p.gear.length) {
    ctx.fillStyle = '#7d8aa5'; ctx.font = '13px ui-monospace, Menlo, Consolas, monospace';
    y += 16; ctx.fillText('Empty pack. Green letters are gear.', x, y);
  }
  for (const id of p.gear) {
    const g = GEAR[id];
    y += 16;
    ctx.fillStyle = '#8be28b'; ctx.font = 'bold 13px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillText(`${g.glyph} ${g.name}`, x, y);
    ctx.fillStyle = '#9fb4d8'; ctx.font = '11px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillText(g.effect, x + 172, y);
  }

  // The tactical-choice box: what is telegraphed, and the answers to it.
  y += 22;
  const intents = activeIntents(state);
  const boxH = 96;
  ctx.fillStyle = intents.length ? '#2c1714' : '#16202f';
  ctx.fillRect(x - 4, y - 15, PANEL_W + 8, boxH);
  ctx.strokeStyle = intents.length ? '#ff5147' : '#2c3a55';
  ctx.strokeRect(x - 4.5, y - 15.5, PANEL_W + 8, boxH);
  y = panelTitle(ctx, x, y, intents.length ? '⚠ ENCOUNTER — CHOOSE' : 'ENCOUNTER', intents.length ? '#ff8a7a' : '#9fb4d8');
  ctx.font = '12px ui-monospace, Menlo, Consolas, monospace';
  if (!intents.length) {
    ctx.fillStyle = '#c8d4ea';
    const lines = wrap(ctx, 'Beasts telegraph (!) one turn before they strike. Then step off the red line, BRACE [B], throw a stone [T] to interrupt, ring the bell [1], or bait a charge into rock.', PANEL_W);
    for (const line of lines) { y += 15; ctx.fillText(line, x, y); }
  } else {
    for (const e of intents.slice(0, 2)) {
      ctx.fillStyle = '#ffd9d4';
      const tell = { lunge: 'will LUNGE at the red ✕', charge: 'will CHARGE down the red line',
                     swoop: 'will SWOOP and steal a ration', pounce: 'will POUNCE at the red ✕',
                     throw: 'will THROW a pebble' }[e.intent.type];
      y += 15; ctx.fillText(`! ${e.name} ${tell}.`, x, y);
    }
    ctx.fillStyle = '#ffe9a8';
    const answers = ['Move: dodge, or bait it into rock (+3, stun)',
                     '[B] Brace half dmg · [T] Stone interrupts',
                     hasGear(state, 'bell') ? '[1] Bell: break it off · [.] Wait: +stamina' : '[.] Wait: +stamina, let it commit'];
    for (const line of answers) { y += 15; ctx.fillText(line, x, y); }
  }

  // Credits, where a screenshot can show them.
  ctx.fillStyle = '#7d8aa5';
  ctx.font = '11px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillText('Art: original ASCII glyphs in code — no external assets.', x, MAP_Y + H * TILE - 14);
  ctx.fillText('Libraries: none · @ you · ! intent · > east gate', x, MAP_Y + H * TILE - 1);
}

// The nine regions as a strip: home, where you are, where the quest waits.
function drawRegionStrip(ctx, state) {
  const y0 = MAP_Y + H * TILE + 14;
  const names = ['Trailhead', 'Thorn Scree', 'Frozen Tarn', 'Wind Gap', 'Pine Dark',
                 'Broken Ford', 'Shrine Steps', 'High Cirque', 'Summit'];
  const bw = (VIEW_W - 20) / 9;
  ctx.font = 'bold 12px ui-monospace, Menlo, Consolas, monospace';
  for (let i = 0; i < 9; i++) {
    const x = 10 + i * bw;
    const here = i === state.regionIdx;
    const questHere = i === state.pass.questRegion - 1 && !state.objectiveDone;
    ctx.fillStyle = here ? '#4a3a14' : state.visited.has(i) ? '#1a2740' : '#101827';
    ctx.fillRect(x + 2, y0, bw - 4, 40);
    ctx.strokeStyle = here ? '#ffd166' : '#2c3a55';
    ctx.strokeRect(x + 2.5, y0 + 0.5, bw - 4, 40);
    ctx.fillStyle = here ? '#ffd166' : '#c8d4ea';
    ctx.fillText(`${i + 1} ${names[i]}`, x + 10, y0 + 17);
    ctx.fillStyle = '#8fa3c4';
    ctx.font = '11px ui-monospace, Menlo, Consolas, monospace';
    const tag = here ? '@ YOU ARE HERE' : i === 0 ? '< home / exit' : questHere ? '★ QUEST HERE' : state.visited.has(i) ? 'crossed' : 'ahead';
    ctx.fillText(tag, x + 10, y0 + 33);
    ctx.font = 'bold 12px ui-monospace, Menlo, Consolas, monospace';
    if (i < 8) { ctx.fillStyle = '#ffd166'; ctx.fillText('›', x + bw - 7, y0 + 24); }
  }
}

function drawFooter(ctx, state) {
  drawRegionStrip(ctx, state);
  const y0 = MAP_Y + H * TILE + 70;
  ctx.fillStyle = '#121a2c';
  ctx.fillRect(10, y0 - 16, VIEW_W - 20, 92);
  ctx.strokeStyle = '#2c3a55';
  ctx.strokeRect(10.5, y0 - 16.5, VIEW_W - 20, 92);
  ctx.font = '13px ui-monospace, Menlo, Consolas, monospace';
  const lines = state.log.slice(-3);
  lines.forEach((line, i) => {
    ctx.fillStyle = i === lines.length - 1 ? '#f4ecd8' : '#8fa3c4';
    ctx.fillText(line.slice(0, 128), 22, y0 + 4 + i * 18);
  });
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 12px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillText('Move arrows/WASD/vi (bump = fight) · [.] wait · [B] brace · [T] stone · [F] ration · [1] bell · [2] snare · [3] flash · [E] shrine · [R] restart · [N] new seed', 22, y0 + 64);
}

function drawOutcome(ctx, state) {
  const p = state.player;
  ctx.fillStyle = 'rgba(5,8,16,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const bw = 660, bh = 372, bx = (VIEW_W - bw) / 2, by = (VIEW_H - bh) / 2;
  ctx.fillStyle = '#141d31';
  ctx.fillRect(bx, by, bw, bh);
  ctx.strokeStyle = state.over.win ? '#ffd166' : '#ff5147';
  ctx.lineWidth = 2;
  ctx.strokeRect(bx, by, bw, bh);
  ctx.lineWidth = 1;
  ctx.textAlign = 'center';
  ctx.fillStyle = state.over.win ? '#ffd166' : '#ff8a7a';
  ctx.font = 'bold 40px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillText(state.over.win ? 'THE MOUNTAIN LETS YOU GO' : 'DEATH ENDS THE RUN', VIEW_W / 2, by + 64);
  ctx.fillStyle = '#f4ecd8';
  ctx.font = '17px ui-monospace, Menlo, Consolas, monospace';
  const lines = wrap(ctx, state.over.cause, bw - 80);
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, by + 104 + i * 24));
  ctx.fillStyle = '#c8d4ea';
  ctx.font = '15px ui-monospace, Menlo, Consolas, monospace';
  const stats = [
    `Seed ${state.seed} · Quest: ${questLine(state)}`,
    `Turns ${state.turn} · Regions reached ${Math.max(...state.visited) + 1}/9 · Beasts felled ${state.kills}`,
    `Gear carried: ${p.gear.map((id) => GEAR[id].name).join(', ') || 'none'}`,
    state.objectiveDone ? 'Objective done — the changed pass was crossed.' : 'Objective unfinished.',
  ];
  let sy = by + 168;
  for (const line of stats) {
    for (const part of wrap(ctx, line, bw - 90)) { ctx.fillText(part, VIEW_W / 2, sy); sy += 24; }
  }
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 16px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillText('[R] same seed again    [N] new seed, new quest', VIEW_W / 2, by + bh - 34);
  ctx.textAlign = 'left';
}
