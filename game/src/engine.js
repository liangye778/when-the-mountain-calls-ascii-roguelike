// Turn engine: keyboard moves, bump combat, telegraphed enemy intents the
// player can answer (step off the line, brace, throw a stone, ring the
// bell), gear-gated hazards, the changed pass on the return, death and win.

import { makeRng } from './rng.js';
import { W, H, GEAR, ENEMIES } from './data.js';
import { generatePass, tileAt, isSolid } from './world.js';

export function createRun(seedText) {
  const pass = generatePass(seedText);
  const start = pass.regions[0];
  const state = {
    pass, seed: seedText, regionIdx: 0, turn: 0,
    player: {
      x: 2, y: start.westY, hp: 20, maxHp: 20, stamina: 10, maxStamina: 10,
      rations: 2, stones: 3, gear: [], braced: false,
    },
    rng: makeRng(`${seedText}:play`),
    log: [], clueRead: false, objectiveDone: false, returning: false,
    over: null, kills: 0, visited: new Set([0]), cooldowns: { bell: 0, flash: 0 },
    snare: null, gustDir: 1,
  };
  say(state, `Seed ${seedText}. Nine regions east. The clue stone (?) knows your quest.`);
  markExplored(state);
  return state;
}

export function region(state) { return state.pass.regions[state.regionIdx]; }
export function hasGear(state, id) { return state.player.gear.includes(id); }

export function say(state, text) {
  state.log.push(text);
  if (state.log.length > 40) state.log.shift();
}

export function sightRadius(state) {
  const biome = region(state).def.biome;
  if (biome === 'dark') return hasGear(state, 'lantern') ? 10 : 4;
  if (state.returning) return 10;
  return 15;
}

function markExplored(state) {
  const r = region(state), rad = sightRadius(state);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const d = Math.hypot(x - state.player.x, y - state.player.y);
    if (d <= rad) r.explored.add(`${x},${y}`);
  }
}

function enemyAt(state, x, y) {
  return region(state).enemies.find((e) => e.hp > 0 && e.x === x && e.y === y);
}

function damagePlayer(state, amount, cause) {
  const p = state.player;
  let dealt = amount;
  if (p.braced && amount > 0) dealt = Math.max(1, Math.floor(amount / 2));
  p.hp -= dealt;
  if (p.hp <= 0 && !state.over) {
    p.hp = 0;
    state.over = { win: false, cause };
    say(state, `You die: ${cause}. The mountain keeps the pass.`);
  }
  return dealt;
}

function damageEnemy(state, enemy, amount, how) {
  enemy.hp -= amount;
  if (enemy.hp <= 0) {
    state.kills++;
    say(state, `The ${enemy.name} falls (${how}).`);
    if (enemy.kind === 'beast' && !state.objectiveDone) completeObjective(state, 'The Hollow Beast is driven out.');
  } else {
    say(state, `You hit the ${enemy.name} for ${amount} (${how}). HP ${enemy.hp}/${enemy.maxHp}.`);
  }
}

export function completeObjective(state, text) {
  state.objectiveDone = true;
  state.returning = true;
  say(state, text);
  say(state, 'THE PASS CHANGES: storm, avalanche, wolves on your scent. Get back to Region 1 and out the west gate.');
  changePass(state);
}

// The return journey: avalanches bury stretches of trail (a way through
// always remains), ice cracks, and a wolf pack shadows every region.
function changePass(state) {
  for (const r of state.pass.regions) {
    r.changed = true;
    const rng = makeRng(`${state.seed}:return:${r.index}`);
    for (const p of r.path) {
      if (p.x > 10 && p.x < 36 && rng.chance(0.10)) {
        const old = r.tiles[p.y][p.x];
        r.tiles[p.y][p.x] = '#';
        if (!connected(r)) r.tiles[p.y][p.x] = old;
      }
      if (r.tiles[p.y][p.x] === '~' && rng.chance(0.4)) r.tiles[p.y][p.x] = 'x';
    }
    const spot = r.path[Math.floor(r.path.length * 0.8)];
    if (spot && !r.enemies.some((e) => e.x === spot.x && e.y === spot.y)) {
      const def = ENEMIES.wolf;
      r.enemies.push({ id: `return-${r.index}`, kind: 'wolf', glyph: def.glyph,
        name: 'storm wolf', x: spot.x, y: spot.y, hp: def.hp, maxHp: def.hp,
        dmg: def.dmg, intent: null, stunned: 0, fleeing: false });
    }
  }
}

function connected(r) {
  const seen = new Set([`1,${r.westY}`]);
  const queue = [{ x: 1, y: r.westY }];
  while (queue.length) {
    const { x, y } = queue.pop();
    if (x === W - 2 && y === r.eastY) return true;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = `${nx},${ny}`;
      if (nx < 1 || ny < 1 || nx >= W - 1 || ny >= H - 1 || seen.has(k)) continue;
      if (isSolid(r, nx, ny)) continue;
      seen.add(k); queue.push({ x: nx, y: ny });
    }
  }
  return false;
}

function pickup(state) {
  const r = region(state), p = state.player;
  const idx = r.items.findIndex((it) => it.x === p.x && it.y === p.y);
  if (idx < 0) return;
  const item = r.items[idx];
  if (item.kind === 'gear') {
    if (p.gear.length >= 7) { say(state, `Your pack is full (7). The ${GEAR[item.gearId].name} stays.`); return; }
    p.gear.push(item.gearId);
    say(state, `GEAR: ${GEAR[item.gearId].name} — ${GEAR[item.gearId].effect}.`);
  } else if (item.kind === 'ration') {
    p.rations++; say(state, 'Picked up a ration. [F] eats one (+6 HP).');
  } else if (item.kind === 'stones') {
    p.stones += 3; say(state, 'Picked up 3 throwing stones. [T] throws: interrupts an intent.');
  } else if (item.kind === 'relic') {
    say(state, 'You lift the Sun Relic. It is warm, and heavier than gold.');
    r.items.splice(idx, 1);
    completeObjective(state, 'Relic recovered.');
    return;
  }
  r.items.splice(idx, 1);
}

function hazardOnEnter(state, dx, dy) {
  const r = region(state), p = state.player;
  const t = tileAt(r, p.x, p.y);
  if (t === '%' && !hasGear(state, 'gaiters')) {
    say(state, 'Thorn-scree tears your legs (-1 HP). Gaiters would stop this.');
    damagePlayer(state, 1, 'bled out on thorn-scree');
  } else if (t === '~' && r.def.biome === 'ice' && !hasGear(state, 'crampons')) {
    say(state, 'Black ice! You slide and cut a hand (-1 HP). Crampons would bite.');
    damagePlayer(state, 1, 'fell through the tarn ice');
    const nx = p.x + dx, ny = p.y + dy;
    if (!isSolid(r, nx, ny) && !enemyAt(state, nx, ny)) { p.x = nx; p.y = ny; }
  } else if (t === 'x' && !hasGear(state, 'crampons')) {
    say(state, 'Cracked ice gives way (-2 HP).');
    damagePlayer(state, 2, 'went through cracked ice on the way back');
  } else if (t === 'S' && !hasGear(state, 'snowshoes')) {
    p.stamina = Math.max(0, p.stamina - 2);
    say(state, 'Waist-deep snow drags at you (-2 stamina). Snowshoes would float.');
    if (p.stamina === 0) damagePlayer(state, 1, 'froze in the high cirque');
  } else if (t === '+' && r.def.biome === 'shrine' && !hasGear(state, 'salt')) {
    p.stamina = Math.max(0, p.stamina - 2);
    say(state, 'Cursed ground drinks your strength (-2 stamina). Salt would guard you.');
  }
}

function crossGate(state, dir) {
  const p = state.player;
  if (dir < 0) {
    if (state.regionIdx === 0) {
      if (state.objectiveDone) {
        state.over = { win: true, cause: 'You came back through the changed pass.' };
        say(state, 'You step out at the trailhead. The mountain lets you go.');
      } else {
        say(state, 'The quest is unfinished. The pass east is the only way.');
      }
      return;
    }
    state.regionIdx--;
    const r = region(state);
    p.x = W - 3; p.y = r.eastY;
  } else {
    if (state.regionIdx === 8) { say(state, 'The summit. No further east — only back.'); return; }
    state.regionIdx++;
    const r = region(state);
    p.x = 2; p.y = r.westY;
  }
  state.visited.add(state.regionIdx);
  const r = region(state);
  say(state, `Region ${state.regionIdx + 1}/9 — ${r.def.name}. ${r.def.blurb}${r.changed ? ' [CHANGED: storm + avalanche]' : ''}`);
}

export function tryMove(state, dx, dy) {
  if (state.over) return false;
  const r = region(state), p = state.player;
  const nx = p.x + dx, ny = p.y + dy;
  const foe = enemyAt(state, nx, ny);
  if (foe) {
    const dmg = hasGear(state, 'axe') ? 4 : 2;
    damageEnemy(state, foe, dmg, hasGear(state, 'axe') ? 'ice axe' : 'bare hands');
    return endTurn(state);
  }
  const t = tileAt(r, nx, ny);
  if (t === '<') { crossGate(state, -1); return endTurn(state); }
  if (t === '>') { crossGate(state, 1); return endTurn(state); }
  if (t === '=' && !hasGear(state, 'rope')) {
    say(state, 'Deep water, fast and black. Without a rope you cannot cross.');
    return false;
  }
  if (isSolid(r, nx, ny)) return false;
  p.x = nx; p.y = ny;
  if (state.snare && state.snare.x === nx && state.snare.y === ny) state.snare = null;
  pickup(state);
  hazardOnEnter(state, dx, dy);
  if (tileAt(r, p.x, p.y) === '?' && !state.clueRead) {
    state.clueRead = true;
    say(state, `CLUE (true): ${state.pass.clue.text}`);
  }
  return endTurn(state);
}

export function act(state, action) {
  if (state.over) return false;
  const p = state.player;
  if (action === 'wait') {
    p.stamina = Math.min(p.maxStamina, p.stamina + 2);
    say(state, 'You wait, breath steady. (+2 stamina)');
    return endTurn(state);
  }
  if (action === 'brace') {
    p.braced = true;
    say(state, 'You BRACE: half damage this turn, and attackers take 2 back.');
    return endTurn(state);
  }
  if (action === 'ration') {
    if (p.rations <= 0) { say(state, 'No rations left.'); return false; }
    p.rations--; p.hp = Math.min(p.maxHp, p.hp + 6);
    say(state, `You eat a ration. HP ${p.hp}/${p.maxHp}.`);
    return endTurn(state);
  }
  if (action === 'throw') {
    if (p.stones <= 0) { say(state, 'No stones. Pick up more (o piles).'); return false; }
    const targets = region(state).enemies
      .filter((e) => e.hp > 0 && dist(e, p) <= 6)
      .sort((a, b) => dist(a, p) - dist(b, p));
    if (!targets.length) { say(state, 'No beast within stone range (6).'); return false; }
    p.stones--;
    const t = targets[0];
    if (t.intent) { say(state, `Your stone cracks the ${t.name} mid-intent — INTERRUPTED!`); t.intent = null; t.stunned = 1; }
    damageEnemy(state, t, 3, 'thrown stone');
    return endTurn(state);
  }
  if (action === 'bell') {
    if (!hasGear(state, 'bell')) { say(state, 'You have no pilgrim bell yet (Region 6).'); return false; }
    if (state.cooldowns.bell > 0) { say(state, `The bell needs breath (${state.cooldowns.bell} turns).`); return false; }
    state.cooldowns.bell = 6;
    let n = 0;
    for (const e of region(state).enemies) {
      if (e.hp > 0 && dist(e, p) <= 6) { e.intent = null; e.stunned = Math.max(e.stunned, 1); e.fleeing = true; n++; }
    }
    say(state, `You ring the pilgrim bell. ${n} beast(s) flinch and break off.`);
    // At the curse shrine, the bell is the unmaking.
    const obj = state.pass.objective;
    if (state.pass.questKind === 'curse' && !state.objectiveDone &&
        state.regionIdx === obj.region && Math.hypot(p.x - obj.x, p.y - obj.y) <= 2) {
      completeObjective(state, 'The bell note unmakes the curse. The shrine goes quiet.');
    }
    return endTurn(state);
  }
  if (action === 'snare') {
    if (!hasGear(state, 'rope')) { say(state, 'No rope for a trip-line yet (Region 5).'); return false; }
    state.snare = { x: p.x, y: p.y, region: state.regionIdx };
    say(state, 'You set a rope trip-line here. A beast entering this tile is stunned.');
    return endTurn(state);
  }
  if (action === 'flash') {
    if (!hasGear(state, 'lantern')) { say(state, 'No storm lantern yet (Region 4).'); return false; }
    if (state.cooldowns.flash > 0) { say(state, `The lantern is dim (${state.cooldowns.flash} turns).`); return false; }
    state.cooldowns.flash = 5;
    let n = 0;
    for (const e of region(state).enemies) {
      if (e.hp > 0 && dist(e, p) <= 3) { e.intent = null; e.stunned = Math.max(e.stunned, 1); n++; }
    }
    say(state, `Lantern flash! ${n} beast(s) blinded for a turn.`);
    return endTurn(state);
  }
  if (action === 'interact') {
    const obj = state.pass.objective;
    if (state.pass.questKind === 'curse' && state.regionIdx === obj.region &&
        Math.hypot(p.x - obj.x, p.y - obj.y) <= 1 && !state.objectiveDone) {
      if (hasGear(state, 'bell')) return act(state, 'bell');
      say(state, 'The curse shrine hums. The clue said: salt guards, the bell unmakes. You need the bell.');
      return false;
    }
    say(state, 'Nothing to use here. Gates < > change region; ? is the clue stone.');
    return false;
  }
  return false;
}

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function endTurn(state) {
  state.turn++;
  for (const k of Object.keys(state.cooldowns)) {
    if (state.cooldowns[k] > 0) state.cooldowns[k]--;
  }
  enemyTurn(state);
  windGust(state);
  state.player.braced = false;
  if (state.turn % 6 === 0) {
    state.player.stamina = Math.min(state.player.maxStamina, state.player.stamina + 1);
  }
  markExplored(state);
  return true;
}

function windGust(state) {
  const r = region(state);
  if (r.def.biome !== 'wind' || state.over) return;
  if (state.turn % 4 !== 0) return;
  if (hasGear(state, 'cloak')) { say(state, 'A gust hits your weighted cloak and slides off.'); return; }
  const p = state.player;
  const nx = p.x + state.gustDir;
  if (!isSolid(r, nx, p.y) && !enemyAt(state, nx, p.y)) {
    p.x = nx;
    say(state, `WIND GUST shoves you ${state.gustDir > 0 ? 'east' : 'west'}! A weighted cloak would hold you.`);
    pickup(state);
  }
  state.gustDir = -state.gustDir;
}

// --- Enemy intents: telegraphed one turn, executed the next. The choice
// --- they offer (dodge / brace / interrupt / bait) is the game.

function decideIntent(state, e) {
  const p = state.player, d = dist(e, p);
  if (e.kind === 'wolf' && d <= 3.5 && d > 1.2) {
    e.intent = { type: 'lunge', tx: p.x, ty: p.y };
  } else if ((e.kind === 'goat' || e.kind === 'beast') &&
             (e.x === p.x || e.y === p.y) && d >= 2 && d <= 7) {
    e.intent = { type: 'charge', dx: Math.sign(p.x - e.x), dy: Math.sign(p.y - e.y) };
  } else if (e.kind === 'crow' && d <= 4 && p.rations > 0) {
    e.intent = { type: 'swoop', tx: p.x, ty: p.y };
  } else if (e.kind === 'lynx' && d <= 4 && d > 1.2) {
    e.intent = { type: 'pounce', tx: p.x, ty: p.y };
  } else if (e.kind === 'marmot' && d <= 6 && d > 1.2) {
    e.intent = { type: 'throw', tx: p.x, ty: p.y };
  }
  if (e.intent) say(state, `! The ${e.name} ${ENEMIES[e.kind].tell}.`);
}

function executeIntent(state, e) {
  const r = region(state), p = state.player, it = e.intent;
  e.intent = null;
  if (it.type === 'lunge' || it.type === 'pounce') {
    const near = { x: it.tx, y: it.ty };
    if (p.x === near.x && p.y === near.y) {
      const dealt = damagePlayer(state, e.dmg, `torn down by a ${e.name}`);
      say(state, `The ${e.name} ${it.type === 'lunge' ? 'lunges' : 'pounces'} onto you (-${dealt} HP).`);
      if (p.braced) damageEnemy(state, e, 2, 'brace counter');
    } else {
      say(state, `The ${e.name} ${it.type === 'lunge' ? 'lunges' : 'pounces'} at empty snow — you read it and stepped away.`);
    }
    stepToward(state, e, near.x, near.y);
  } else if (it.type === 'charge') {
    let x = e.x, y = e.y, hitWall = false, hitPlayer = false;
    for (let i = 0; i < 8; i++) {
      const nx = x + it.dx, ny = y + it.dy;
      if (nx === p.x && ny === p.y) { hitPlayer = true; break; }
      if (isSolid(r, nx, ny)) { hitWall = true; break; }
      x = nx; y = ny;
    }
    e.x = x; e.y = y;
    if (hitPlayer) {
      const dealt = damagePlayer(state, e.dmg, `gored by a ${e.name}`);
      say(state, `The ${e.name} charges into you (-${dealt} HP)!`);
      if (p.braced) damageEnemy(state, e, 2, 'brace counter');
    } else if (hitWall) {
      e.stunned = 2;
      damageEnemy(state, e, 3, 'baited into rock');
      say(state, `BAITED! The ${e.name} smashes into rock and reels, stunned 2 turns. Free hits!`);
    } else {
      say(state, `The ${e.name} charges past where you stood.`);
    }
  } else if (it.type === 'swoop') {
    if (dist(e, p) <= 2.5 && p.rations > 0) {
      p.rations--;
      say(state, `The thief crow swoops and steals a ration! (${p.rations} left)`);
    } else {
      say(state, 'The crow swoops at your pack and misses — you moved.');
    }
    stepToward(state, e, p.x, p.y);
  } else if (it.type === 'throw') {
    if (dist(e, p) <= 6) {
      const dealt = damagePlayer(state, 1, 'pebbled to death by a marmot, somehow');
      say(state, `A marmot pebble cracks your brow (-${dealt} HP). Break its line or close in.`);
    }
  }
}

function stepToward(state, e, tx, ty) {
  const r = region(state);
  const options = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]
    .map(([dx, dy]) => ({ x: e.x + dx, y: e.y + dy }))
    .filter((c) => !isSolid(r, c.x, c.y) && tileAt(r, c.x, c.y) !== '=' &&
                   !(c.x === state.player.x && c.y === state.player.y) &&
                   !enemyAt(state, c.x, c.y))
    .sort((a, b) => Math.hypot(a.x - tx, a.y - ty) - Math.hypot(b.x - tx, b.y - ty));
  if (options.length && Math.hypot(options[0].x - tx, options[0].y - ty) < Math.hypot(e.x - tx, e.y - ty)) {
    e.x = options[0].x; e.y = options[0].y;
    if (state.snare && state.snare.region === state.regionIdx &&
        e.x === state.snare.x && e.y === state.snare.y) {
      e.stunned = 2; e.intent = null; state.snare = null;
      say(state, `TRIP-LINE! The ${e.name} goes down in your rope, stunned 2 turns.`);
    }
  }
}

function enemyTurn(state) {
  if (state.over) return;
  const p = state.player;
  for (const e of region(state).enemies) {
    if (e.hp <= 0 || state.over) continue;
    if (e.stunned > 0) { e.stunned--; continue; }
    if (e.intent) { executeIntent(state, e); continue; }
    const d = dist(e, p);
    if (e.fleeing) {
      e.fleeing = false;
      stepToward(state, e, e.x + (e.x - p.x), e.y + (e.y - p.y));
      continue;
    }
    decideIntent(state, e);
    if (!e.intent) {
      if (d <= 9 && d > 1.2) stepToward(state, e, p.x, p.y);
      else if (d <= 1.2) {
        const dealt = damagePlayer(state, e.dmg, `mauled by a ${e.name}`);
        say(state, `The ${e.name} mauls you (-${dealt} HP).`);
        if (p.braced) damageEnemy(state, e, 2, 'brace counter');
      }
    }
  }
}

export function activeIntents(state) {
  return region(state).enemies.filter((e) => e.hp > 0 && e.intent);
}

export function questLine(state) {
  const q = state.pass.questKind;
  if (state.objectiveDone) return 'RETURN: reach Region 1, exit west <';
  if (q === 'relic') return `Recover the Sun Relic (Region ${state.pass.questRegion}), then return`;
  if (q === 'curse') return `Break the curse at the shrine (Region ${state.pass.questRegion}): bell [1] beside it`;
  return `Drive out the Hollow Beast (Region ${state.pass.questRegion}), then return`;
}
