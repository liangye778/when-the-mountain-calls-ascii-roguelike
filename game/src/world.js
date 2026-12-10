// World generation: a seeded pass of nine connected regions. Each region is
// a switchback trail from its west gate to its east gate, with the biome's
// hazard laid across the trail and the gear that answers it placed before.

import { makeRng } from './rng.js';
import { W, H, REGIONS, GEAR_HOME, QUESTS, ENEMIES, REGION_BEASTS, SOLID } from './data.js';

const key = (x, y) => `${x},${y}`;

function blankRegion(def, rng) {
  const tiles = [];
  for (let y = 0; y < H; y++) {
    const row = [];
    for (let x = 0; x < W; x++) {
      const edge = x === 0 || y === 0 || x === W - 1 || y === H - 1;
      row.push(edge ? def.wall : (rng.chance(0.30) ? rng.pick(def.deco) : def.ground));
    }
    tiles.push(row);
  }
  return tiles;
}

// Carve a guaranteed west->east trail: a wandering path the player can
// always walk, so hazards gate by cost and danger, never by dead end.
function carveTrail(tiles, rng, def) {
  let y = rng.int(6, H - 7);
  const westY = y;
  const path = [];
  for (let x = 1; x < W - 1; x++) {
    tiles[y][x] = def.ground;
    path.push({ x, y });
    const drift = rng.int(-1, 1);
    const ny = Math.max(2, Math.min(H - 3, y + drift));
    if (ny !== y) {
      tiles[ny][x] = def.ground;
      path.push({ x, y: ny });
      y = ny;
    }
  }
  return { path, westY, eastY: y };
}

function scatter(tiles, rng, def, pathSet) {
  const density = def.biome === 'pine' || def.biome === 'dark' ? 0.22 : 0.18;
  for (let y = 1; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
      if (pathSet.has(key(x, y))) continue;
      if (rng.chance(density)) tiles[y][x] = rng.chance(0.7) ? def.wall : rng.pick(def.deco);
    }
  }
}

// Lay the biome hazard in a band across the trail, mid-region.
function layHazard(tiles, rng, def, path) {
  if (!def.hazard || def.hazard.length > 1) return;
  const cx = rng.int(24, 32);
  for (let y = 1; y < H - 1; y++) {
    for (let x = cx; x < cx + 4 && x < W - 1; x++) {
      if (!SOLID.has(tiles[y][x]) || path.some((p) => p.x === x && p.y === y)) {
        if (rng.chance(0.85)) tiles[y][x] = def.hazard;
      }
    }
  }
  // The trail itself always crosses the hazard: gear, or pay the price.
  for (const p of path) {
    if (p.x >= cx && p.x < cx + 4) tiles[p.y][p.x] = def.hazard;
  }
}

function openSpot(tiles, rng, path, nearX) {
  const cands = path.filter((p) => Math.abs(p.x - nearX) <= 6);
  for (let tries = 0; tries < 60; tries++) {
    const p = rng.pick(cands.length ? cands : path);
    const dx = rng.int(-2, 2), dy = rng.int(-2, 2);
    const x = p.x + dx, y = p.y + dy;
    if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1) continue;
    if (SOLID.has(tiles[y][x])) continue;
    return { x, y };
  }
  return path[Math.floor(path.length / 2)];
}

function makeEnemy(kind, x, y, id) {
  const def = ENEMIES[kind];
  return { id, kind, glyph: def.glyph, name: def.name, x, y, hp: def.hp, maxHp: def.hp,
           dmg: def.dmg, intent: null, stunned: 0, fleeing: false };
}

export function generatePass(seedText) {
  const rng = makeRng(seedText);
  const questKind = rng.pick(Object.keys(QUESTS));
  const questRegion = questKind === 'curse' ? rng.pick([7, 9]) : rng.pick([8, 9]);
  const regions = [];

  for (let i = 0; i < 9; i++) {
    const def = REGIONS[i];
    const tiles = blankRegion(def, rng);
    const { path, westY, eastY } = carveTrail(tiles, rng, def);
    const pathSet = new Set(path.map((p) => key(p.x, p.y)));
    scatter(tiles, rng, def, pathSet);
    layHazard(tiles, rng, def, path);
    tiles[westY][0] = '<';
    tiles[eastY][W - 1] = '>';
    tiles[westY][1] = def.ground;
    tiles[eastY][W - 2] = def.ground;

    const region = {
      index: i, def, tiles, path, westY, eastY,
      items: [], enemies: [], explored: new Set(), changed: false,
    };

    // Gear that gates a later (or this region's) danger, placed before it.
    for (const [gearId, home] of Object.entries(GEAR_HOME)) {
      if (home === i + 1) {
        const spot = openSpot(tiles, rng, path, gearId === 'axe' || gearId === 'bell' ? 18 : 10);
        region.items.push({ kind: 'gear', gearId, x: spot.x, y: spot.y });
      }
    }
    if (i % 2 === 0) {
      const spot = openSpot(tiles, rng, path, 20);
      region.items.push({ kind: 'ration', x: spot.x, y: spot.y });
    }
    const stoneSpot = openSpot(tiles, rng, path, 14);
    region.items.push({ kind: 'stones', x: stoneSpot.x, y: stoneSpot.y });

    const beastKinds = REGION_BEASTS[i];
    const count = i === 0 ? 1 : rng.int(2, 3);
    for (let n = 0; n < count; n++) {
      const spot = openSpot(tiles, rng, path, rng.int(18, 38));
      region.enemies.push(makeEnemy(rng.pick(beastKinds), spot.x, spot.y, `${i}-${n}`));
    }
    regions.push(region);
  }

  // The clue stone stands in Region 1, beside the trail.
  const r0 = regions[0];
  const clueSpot = openSpot(r0.tiles, rng, r0.path, 8);
  r0.tiles[clueSpot.y][clueSpot.x] = '?';
  const clue = { x: clueSpot.x, y: clueSpot.y, text: QUESTS[questKind].clue(questRegion) };

  // The objective waits in the quest region.
  const qr = regions[questRegion - 1];
  const objSpot = openSpot(qr.tiles, rng, qr.path, 36);
  let objective = null;
  if (questKind === 'relic') {
    objective = { kind: 'relic', x: objSpot.x, y: objSpot.y, region: questRegion - 1 };
    qr.items.push({ kind: 'relic', x: objSpot.x, y: objSpot.y });
  } else if (questKind === 'curse') {
    objective = { kind: 'shrine', x: objSpot.x, y: objSpot.y, region: questRegion - 1 };
    qr.tiles[objSpot.y][objSpot.x] = '+';
  } else {
    objective = { kind: 'beast', region: questRegion - 1 };
    qr.enemies.push(makeEnemy('beast', objSpot.x, objSpot.y, 'beast'));
  }

  return { seed: seedText, questKind, questRegion, clue, objective, regions };
}

export function tileAt(region, x, y) {
  if (x < 0 || y < 0 || x >= W || y >= H) return '#';
  return region.tiles[y][x];
}

export function isSolid(region, x, y) {
  return SOLID.has(tileAt(region, x, y));
}
