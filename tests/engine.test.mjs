// Logic tests (node --test tests/): seeded generation, connectivity, the
// tactical intent answers, gear gating, the changed return, death and win.
import test from 'node:test';
import assert from 'node:assert/strict';
import { generatePass, isSolid } from '../game/src/world.js';
import { createRun, tryMove, act, completeObjective } from '../game/src/engine.js';
import { W, H } from '../game/src/data.js';

function reachable(region) {
  const seen = new Set([`1,${region.westY}`]);
  const queue = [{ x: 1, y: region.westY }];
  while (queue.length) {
    const { x, y } = queue.pop();
    if (x === W - 2 && y === region.eastY) return true;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = `${nx},${ny}`;
      if (nx < 1 || ny < 1 || nx >= W - 1 || ny >= H - 1 || seen.has(k)) continue;
      if (isSolid(region, nx, ny)) continue;
      seen.add(k); queue.push({ x: nx, y: ny });
    }
  }
  return false;
}

test('every seed: nine connected regions, one quest, gear before its gate', () => {
  const quests = new Set();
  for (let i = 0; i < 60; i++) {
    const pass = generatePass(`SEED-${i}`);
    quests.add(pass.questKind);
    assert.equal(pass.regions.length, 9);
    for (const region of pass.regions) assert.ok(reachable(region), `region ${region.index} seed ${i}`);
    assert.ok(pass.clue.text.length > 20);
    const gearHomes = pass.regions.flatMap((r) => r.items.filter((it) => it.kind === 'gear').map((it) => it.gearId));
    assert.equal(new Set(gearHomes).size, 9);
  }
  assert.deepEqual([...quests].sort(), ['beast', 'curse', 'relic']);
});

test('same seed, same pass', () => {
  const a = generatePass('PINE-137');
  const b = generatePass('PINE-137');
  assert.equal(a.questKind, b.questKind);
  assert.deepEqual(a.regions[4].tiles, b.regions[4].tiles);
});

test('a goat charge can be baited into rock', () => {
  const state = createRun('PINE-137');
  state.regionIdx = 3;
  const r = state.pass.regions[3];
  r.enemies = [];
  state.player.x = 20; state.player.y = 12;
  for (let x = 18; x <= 27; x++) { r.tiles[11][x] = '.'; r.tiles[12][x] = '.'; }
  r.tiles[12][18] = '^';
  const goat = { id: 'g', kind: 'goat', glyph: 'g', name: 'scree goat', x: 25, y: 12,
    hp: 8, maxHp: 8, dmg: 3, intent: { type: 'charge', dx: -1, dy: 0 }, stunned: 0, fleeing: false };
  r.enemies.push(goat);
  tryMove(state, 0, -1); // step off the line
  assert.equal(goat.hp, 5);
  assert.ok(goat.stunned > 0);
  assert.equal(state.player.hp, 20);
});

test('throwing a stone interrupts a telegraphed intent', () => {
  const state = createRun('PINE-137');
  const r = state.pass.regions[0];
  r.enemies = [];
  const wolf = { id: 'w', kind: 'wolf', glyph: 'w', name: 'pass wolf',
    x: state.player.x + 3, y: state.player.y, hp: 6, maxHp: 6, dmg: 2,
    intent: { type: 'lunge', tx: state.player.x, ty: state.player.y }, stunned: 0, fleeing: false };
  r.enemies.push(wolf);
  act(state, 'throw');
  assert.equal(wolf.intent, null);
  assert.equal(wolf.hp, 3);
  assert.equal(state.player.hp, 20);
});

test('deep water gates on the rope', () => {
  const state = createRun('PINE-137');
  state.regionIdx = 5;
  const r = state.pass.regions[5];
  r.enemies = [];
  state.player.x = 20; state.player.y = 12;
  r.tiles[12][21] = '=';
  assert.equal(tryMove(state, 1, 0), false);
  state.player.gear.push('rope');
  assert.equal(tryMove(state, 1, 0), true);
  assert.equal(state.player.x, 21);
});

test('return journey changes every region but keeps it connected', () => {
  const state = createRun('PINE-137');
  completeObjective(state, 'done');
  assert.equal(state.returning, true);
  for (const region of state.pass.regions) {
    assert.equal(region.changed, true);
    assert.ok(reachable(region), `changed region ${region.index}`);
    assert.ok(region.enemies.some((e) => e.name === 'storm wolf'));
  }
});

test('death ends the run; coming home after the quest wins', () => {
  const dead = createRun('PINE-137');
  dead.player.hp = 1;
  const r = dead.pass.regions[0];
  r.enemies = [{ id: 'w', kind: 'wolf', glyph: 'w', name: 'pass wolf',
    x: dead.player.x + 1, y: dead.player.y, hp: 6, maxHp: 6, dmg: 5,
    intent: null, stunned: 0, fleeing: false }];
  act(dead, 'wait');
  assert.equal(dead.over.win, false);

  const home = createRun('PINE-137');
  completeObjective(home, 'done');
  home.regionIdx = 0;
  home.player.x = 1; home.player.y = home.pass.regions[0].westY;
  tryMove(home, -1, 0);
  assert.equal(home.over.win, true);
});
