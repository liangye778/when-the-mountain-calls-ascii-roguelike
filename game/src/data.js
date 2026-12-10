// Static tables: the nine regions of the pass, the gear that gates its
// dangers, the three quests a seed can set, and the beasts that hunt it.

export const W = 46;
export const H = 25;

export const REGIONS = [
  { name: 'Trailhead Pines', biome: 'pine', ground: '.', deco: [',', "'", 'T'], wall: 'T',
    blurb: 'The last trees. A clue stone waits by the path.' },
  { name: 'Thorn Scree', biome: 'scree', ground: '.', deco: [':', '%', 'o'], wall: '#',
    hazard: '%', gear: 'gaiters', blurb: 'Thorn-scree tears bare legs. Gaiters turn it aside.' },
  { name: 'The Frozen Tarn', biome: 'ice', ground: '.', deco: [',', '~', "'"], wall: '^',
    hazard: '~', gear: 'crampons', blurb: 'Black ice. Crampons bite; boots slide and bleed.' },
  { name: 'Wind Gap', biome: 'wind', ground: '.', deco: [',', '-', "'"], wall: '^',
    hazard: 'wind', gear: 'cloak', blurb: 'Gusts shove the unwary. A weighted cloak holds.' },
  { name: 'Pine Hollow Dark', biome: 'dark', ground: '.', deco: [',', 'T', "'"], wall: 'T',
    hazard: 'dark', gear: 'lantern', blurb: 'Noon is dusk here. A lantern widens your sight.' },
  { name: 'The Broken Ford', biome: 'river', ground: '.', deco: [',', '~', "'"], wall: '#',
    hazard: '=', gear: 'rope', blurb: 'Deep water, no bridge. A rope makes a crossing.' },
  { name: 'Shrine Steps', biome: 'shrine', ground: '.', deco: [',', '+', "'"], wall: '#',
    hazard: 'curse', gear: 'salt', blurb: 'Old prayers, older grudge. Salt keeps it off you.' },
  { name: 'High Cirque', biome: 'snow', ground: '*', deco: ['*', '.', "'"], wall: '^',
    hazard: 'S', gear: 'snowshoes', blurb: 'Waist-deep snow. Snowshoes, or every step costs.' },
  { name: 'Summit Sanctum', biome: 'summit', ground: '.', deco: ['*', '+', "'"], wall: '^',
    blurb: 'The top of the pass. Whatever the seed sent you for is here.' },
];

export const GEAR = {
  gaiters:   { glyph: 'g', name: 'Thorn gaiters',  slot: 'legs',  effect: '% thorn-scree: no bleed' },
  crampons:  { glyph: 'c', name: 'Iron crampons',  slot: 'feet',  effect: '~ ice: no slide, no cut' },
  cloak:     { glyph: 'k', name: 'Weighted cloak', slot: 'back',  effect: 'gusts cannot shove you' },
  lantern:   { glyph: 'L', name: 'Storm lantern',  slot: 'hand',  effect: 'sight 10 dark; flash [3]' },
  rope:      { glyph: 'r', name: 'Climbing rope',  slot: 'pack',  effect: 'cross = water; snare [2]' },
  salt:      { glyph: 's', name: 'Salt pouch',     slot: 'pack',  effect: '+ cursed ground: safe' },
  snowshoes: { glyph: 'w', name: 'Snowshoes',      slot: 'feet',  effect: 'S deep snow: free steps' },
  axe:       { glyph: 'a', name: 'Ice axe',        slot: 'hand',  effect: 'bump hits 4, not 2' },
  bell:      { glyph: 'b', name: 'Pilgrim bell',   slot: 'pack',  effect: 'ring [1]: beasts flinch' },
};

// Where each piece of gear is found: always before the danger it gates.
export const GEAR_HOME = {
  gaiters: 1, crampons: 2, cloak: 3, lantern: 4, rope: 5,
  salt: 6, snowshoes: 7, axe: 3, bell: 6,
};

export const QUESTS = {
  relic: {
    title: 'Recover the relic',
    noun: 'the Sun Relic',
    verb: 'Carry it back to the trailhead',
    clue: (r) => `The Sun Relic sleeps in Region ${r}. Take it, then run the changed pass home.`,
  },
  curse: {
    title: 'Break the curse',
    noun: 'the curse shrine',
    verb: 'Ring the bell at the shrine, then return',
    clue: (r) => `The curse is knotted at the shrine in Region ${r}. Salt guards you; the bell unmakes it.`,
  },
  beast: {
    title: 'Drive out the beast',
    noun: 'the Hollow Beast',
    verb: 'Kill it or drive it off, then return',
    clue: (r) => `The Hollow Beast dens in Region ${r}. Bait its charge into rock; stones and the bell turn it.`,
  },
};

export const ENEMIES = {
  wolf:  { glyph: 'w', name: 'pass wolf',   hp: 6,  dmg: 2, speed: 1, tint: '#e8b4b8',
           tell: 'crouches — it will LUNGE at your tile next turn' },
  goat:  { glyph: 'g', name: 'scree goat',  hp: 8,  dmg: 3, speed: 1, tint: '#f2e3c6',
           tell: 'paws the ground — it will CHARGE down the line' },
  crow:  { glyph: 'c', name: 'thief crow',  hp: 3,  dmg: 1, speed: 1, tint: '#b8c7e8',
           tell: 'eyes your pack — it will SWOOP and steal a ration' },
  lynx:  { glyph: 'l', name: 'snow lynx',   hp: 7,  dmg: 3, speed: 1, tint: '#ffe9a8',
           tell: 'circles wide — it will POUNCE from your flank' },
  marmot:{ glyph: 'm', name: 'marmot',      hp: 4,  dmg: 1, speed: 1, tint: '#d8c8a8',
           tell: 'lifts a pebble — it will THROW if you stay in sight' },
  beast: { glyph: 'B', name: 'Hollow Beast', hp: 22, dmg: 4, speed: 1, tint: '#ff7a6b',
           tell: 'lowers its antlers — CHARGE, and the rocks behind you' },
};

// Which beasts hunt which region (index 0..8).
export const REGION_BEASTS = [
  ['marmot'], ['goat', 'marmot'], ['wolf', 'crow'], ['goat', 'wolf'],
  ['crow', 'lynx'], ['wolf', 'marmot'], ['lynx', 'crow'], ['lynx', 'wolf'],
  ['wolf', 'lynx'],
];

export const TILE_COLORS = {
  '#': '#a8b4c8', '^': '#dbe4f5', 'T': '#55b06a', '.': '#64738e', ',': '#71806f',
  "'": '#7d8a94', ':': '#8a7d63', 'o': '#978a73', '%': '#c26d8f', '~': '#7fd4e8',
  '=': '#3f8fd2', 'S': '#e8eef7', '*': '#dfe7f2', '+': '#b48ce0', '>': '#ffd166',
  '<': '#ffd166', '?': '#ffe9a8', '!': '#ff7a6b', 'x': '#ff9d6b',
};

export const SOLID = new Set(['#', '^', 'T']);
