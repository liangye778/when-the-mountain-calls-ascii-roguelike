// Boot: read ?seed= / ?shot=, run the turn loop, redraw after every turn.
// No network, no assets — the game is these files and a monospace font.

import { createRun, tryMove, act } from './engine.js';
import { draw, VIEW_W, VIEW_H } from './render.js';
import { keyToCommand, clickToCommand } from './input.js';
import { stagedShot } from './shots.js';
import { randomSeedText } from './rng.js';

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
let seed = (params.get('seed') || 'PINE-137').toUpperCase();
let state = params.get('shot') ? stagedShot(params.get('shot')) : createRun(seed);
seed = state.seed;

function render() { draw(ctx, state); }

function restart(newSeed) {
  seed = newSeed;
  state = createRun(seed);
  history.replaceState(null, '', `?seed=${encodeURIComponent(seed)}`);
  render();
}

window.addEventListener('keydown', (event) => {
  const cmd = keyToCommand(event);
  if (!cmd) return;
  event.preventDefault();
  if (cmd.type === 'restart') return restart(seed);
  if (cmd.type === 'new-seed') return restart(randomSeedText());
  if (cmd.type === 'move') tryMove(state, cmd.dx, cmd.dy);
  if (cmd.type === 'action') act(state, cmd.action);
  render();
});

canvas.addEventListener('click', (event) => {
  const rect = canvas.getBoundingClientRect();
  const scaleX = VIEW_W / rect.width;
  const scaleY = VIEW_H / rect.height;
  const px = (event.clientX - rect.left) * scaleX;
  const py = (event.clientY - rect.top) * scaleY;
  const tileX = Math.floor((px - 14) / 19);
  const tileY = Math.floor((py - 60) / 19);
  const cmd = clickToCommand(state, tileX, tileY);
  if (!cmd) return;
  if (cmd.type === 'move') tryMove(state, cmd.dx, cmd.dy);
  if (cmd.type === 'action') act(state, cmd.action);
  render();
});

render();
