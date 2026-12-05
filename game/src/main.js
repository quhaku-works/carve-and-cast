import { step } from './engine.js';
import { bindAtelierInput } from './input.js';
import { renderAtelier } from './render.js';
import { stageDeterministicShot } from './shots.js';

const canvas = document.querySelector('canvas');
const context = canvas.getContext('2d');
const query = new URLSearchParams(location.search);
const seed = Number(query.get('seed') ?? 1);
const shot = query.get('shot');
const still = ['cover', 'play', 'end'].includes(shot);
const session = {
  ...stageDeterministicShot(still ? shot : 'cover', seed),
  seed,
  hover: null,
  zones: [],
};

function draw() {
  session.zones = renderAtelier(context, session.state, session.cover, session.hover);
}

draw();
if (!still) {
  bindAtelierInput(canvas, session);
  let previous = performance.now();
  function frame(now) {
    step(session.state, (now - previous) / 1000);
    previous = now;
    draw();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
