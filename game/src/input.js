// Keyboard and mouse input: arrows / WASD / vi-keys move one turn (bump a
// beast to fight it), single keys for the tactical answers to an intent.

const MOVES = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
  k: [0, -1], j: [0, 1], h: [-1, 0], l: [1, 0],
  y: [-1, -1], u: [1, -1], b: [-1, 1], n: [1, 1],
  q: [-1, -1], e: [1, -1], z: [-1, 1], c: [1, 1],
};

const ACTIONS = {
  '.': 'wait', ' ': 'wait', B: 'brace', T: 'throw', t: 'throw',
  F: 'ration', f: 'ration', 1: 'bell', 2: 'snare', 3: 'flash', E: 'interact',
};

export function keyToCommand(event) {
  const key = event.key;
  if (key === 'R') return { type: 'restart' };
  if (key === 'N') return { type: 'new-seed' };
  if (ACTIONS[key]) return { type: 'action', action: ACTIONS[key] };
  // Lowercase b/n/e are vi moves; their capitals are brace/new/interact.
  if (MOVES[key]) return { type: 'move', dx: MOVES[key][0], dy: MOVES[key][1] };
  return null;
}

// Clicking a neighbouring tile steps (or bumps) that way; clicking @ waits.
export function clickToCommand(state, tileX, tileY) {
  const dx = Math.sign(tileX - state.player.x);
  const dy = Math.sign(tileY - state.player.y);
  if (dx === 0 && dy === 0) return { type: 'action', action: 'wait' };
  if (Math.abs(tileX - state.player.x) <= 1 && Math.abs(tileY - state.player.y) <= 1) {
    return { type: 'move', dx, dy };
  }
  return null;
}
