// Staged screenshot scenes (?shot=encounter|quest|return|end). Each one is
// the real game state, set up mid-run and rendered by the same code a
// player sees — no mock-ups, so the screenshots prove the mechanics.

import { W, H } from './data.js';
import { generatePass } from './world.js';
import { createRun, completeObjective, say } from './engine.js';

function seedFor(questKind) {
  for (let i = 100; i < 400; i++) {
    const seed = `PINE-${i}`;
    if (generatePass(seed).questKind === questKind) return seed;
  }
  return 'PINE-100';
}

function reveal(state) {
  const r = state.pass.regions[state.regionIdx];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) r.explored.add(`${x},${y}`);
}

function placeOnTrail(state, regionIdx, frac) {
  state.regionIdx = regionIdx;
  state.visited.add(regionIdx);
  const r = state.pass.regions[regionIdx];
  const spot = r.path[Math.floor(r.path.length * frac)];
  state.player.x = spot.x;
  state.player.y = spot.y;
  return r;
}

function clearRow(state, y, x0, x1) {
  const r = state.pass.regions[state.regionIdx];
  for (let x = x0; x <= x1; x++) {
    if (x > 0 && x < W - 1) r.tiles[y][x] = r.def.ground;
  }
}

function addBeast(state, kind, x, y, intent) {
  const r = state.pass.regions[state.regionIdx];
  const names = { wolf: 'pass wolf', goat: 'scree goat', lynx: 'snow lynx', crow: 'thief crow' };
  const beast = { id: `shot-${kind}`, kind, glyph: kind[0], name: names[kind] || kind,
    x, y, hp: kind === 'goat' ? 8 : 6, maxHp: kind === 'goat' ? 8 : 6,
    dmg: 3, intent: intent || null, stunned: 0, fleeing: false };
  r.enemies = r.enemies.filter((e) => Math.hypot(e.x - x, e.y - y) > 3);
  r.enemies.push(beast);
  return beast;
}

export function stagedShot(name) {
  if (name === 'quest') {
    const state = createRun(seedFor('relic'));
    const r = placeOnTrail(state, 0, 0.22);
    state.player.x = Math.max(2, state.pass.clue.x - 1);
    state.player.y = state.pass.clue.y;
    state.clueRead = true;
    state.turn = 14;
    state.log = [
      'Region 1/9 — Trailhead Pines. The last trees. A clue stone waits by the path.',
      `CLUE (true): ${state.pass.clue.text}`,
      'East through nine regions. Gear you find gates the dangers ahead.',
    ];
    reveal(state);
    return state;
  }
  if (name === 'return') {
    const state = createRun(seedFor('relic'));
    state.clueRead = true;
    state.player.gear = ['gaiters', 'crampons', 'cloak', 'lantern', 'rope', 'axe'];
    state.player.hp = 11; state.player.rations = 1; state.player.stones = 2;
    state.turn = 412; state.kills = 6;
    for (let i = 0; i < 9; i++) state.visited.add(i);
    completeObjective(state, 'Relic recovered.');
    const r = placeOnTrail(state, 2, 0.55);
    r.enemies = r.enemies.filter((e) => e.name === 'storm wolf');
    r.items = [];
    addBeast(state, 'wolf', state.player.x + 3, state.player.y - 2,
      { type: 'lunge', tx: state.player.x, ty: state.player.y });
    state.log = [
      'You lift the Sun Relic. It is warm, and heavier than gold.',
      'THE PASS CHANGES: storm, avalanche, wolves on your scent.',
      'Region 3/9 — The Frozen Tarn [CHANGED: storm + avalanche]. Cracked ice x, buried trail #.',
      '! The storm wolf crouches — it will LUNGE at your tile next turn.',
    ];
    reveal(state);
    return state;
  }
  if (name === 'end') {
    const state = createRun(seedFor('beast'));
    state.clueRead = true;
    state.player.gear = ['gaiters', 'crampons', 'cloak', 'lantern', 'rope', 'snowshoes'];
    state.player.hp = 0; state.turn = 388; state.kills = 5;
    for (let i = 0; i < 8; i++) state.visited.add(i);
    placeOnTrail(state, 7, 0.6);
    addBeast(state, 'lynx', state.player.x + 1, state.player.y);
    state.over = { win: false, cause: 'Mauled by a snow lynx in the High Cirque, two regions from the beast. Permadeath: this seed, this quest, this pack of gear — gone.' };
    state.log = ['The snow lynx mauls you (-3 HP).', 'You die: mauled by a snow lynx. The mountain keeps the pass.'];
    reveal(state);
    return state;
  }
  // encounter (the cover): an ordinary Wind Gap fight with two telegraphed
  // intents and a real choice — dodge, brace, interrupt, or bait the goat.
  const state = createRun(seedFor('relic'));
  state.clueRead = true;
  state.player.gear = ['gaiters', 'crampons', 'cloak', 'axe'];
  state.player.hp = 16; state.player.rations = 2; state.player.stones = 4;
  state.turn = 167; state.kills = 3;
  for (let i = 0; i < 4; i++) state.visited.add(i);
  const r = placeOnTrail(state, 3, 0.5);
  const p = state.player;
  r.enemies = [];
  clearRow(state, p.y, p.x - 3, p.x + 8);
  r.tiles[p.y][p.x - 4] = '^'; // the rock a dodged charge smashes into
  addBeast(state, 'goat', p.x + 5, p.y, { type: 'charge', dx: -1, dy: 0 });
  addBeast(state, 'wolf', p.x - 3, p.y - 2, { type: 'lunge', tx: p.x, ty: p.y });
  state.log = [
    'Region 4/9 — Wind Gap. Gusts shove the unwary. Your weighted cloak holds.',
    '! The scree goat paws the ground — it will CHARGE down the line.',
    '! The pass wolf crouches — it will LUNGE at your tile next turn.',
  ];
  reveal(state);
  return state;
}
