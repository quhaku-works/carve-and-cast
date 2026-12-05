export function bindAtelierInput(canvas, session) {
  function target(event) {
    const bounds = canvas.getBoundingClientRect();
    const x = (event.clientX - bounds.left) * canvas.width / bounds.width;
    const y = (event.clientY - bounds.top) * canvas.height / bounds.height;
    return session.zones.find(zone => x >= zone.x && x <= zone.x + zone.w && y >= zone.y && y <= zone.y + zone.h) ?? null;
  }
  canvas.addEventListener('pointermove', event => {
    session.hover = target(event);
    if (session.hover?.action === 'cut') session.state.selected = session.hover.index;
    canvas.style.cursor = session.hover ? 'pointer' : '';
  });
  canvas.addEventListener('pointerleave', () => {
    session.hover = null;
    canvas.style.cursor = '';
  });
  canvas.addEventListener('click', event => {
    const zone = target(event);
    if (zone?.action === 'cut') session.state.selected = zone.index;
    if (zone) act(session, zone.action, zone.index);
  });
  window.addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const state = session.state;
    const key = event.key.toUpperCase();
    if (session.cover && key !== 'ENTER') return;
    if (key === 'ENTER') {
      event.preventDefault();
      if (event.repeat) return;
      if (session.cover) act(session, 'start');
      else if (state.phase === 'CARVE') act(session, 'cut');
      else if (state.phase === 'CAST') act(session, 'forge');
      else if (state.phase === 'END') act(session, 'restart');
      else act(session, 'advance');
    } else if (state.phase === 'CARVE' && ['ARROWLEFT', 'ARROWRIGHT'].includes(key)) {
      event.preventDefault();
      const length = currentWord(state).length;
      state.selected = (state.selected + length + (key === 'ARROWLEFT' ? -1 : 1)) % length;
      session.hover = null;
    } else if (key === 'Z' && !event.shiftKey) {
      if (!event.repeat) act(session, 'undo');
    } else if (key === 'H' && !event.shiftKey) {
      if (!event.repeat) act(session, 'hint');
    }
    else if (state.phase === 'CAST' && key === 'BACKSPACE') {
      event.preventDefault();
      act(session, 'shard', state.arrangement.at(-1));
    } else if (state.phase === 'CAST' && /^[A-Z]$/.test(key)) {
      typeShard(state, key);
      session.hover = null;
    }
  });
}

import { advance, arrangeShard, carveLetter, createRun, currentWord, forgeTwinWord, typeShard, undoCarve, useHint } from './engine.js';

function act(session, action, index) {
  const state = session.state;
  session.hover = null;
  switch (action) {
    case 'start':
      session.state = createRun(session.seed);
      session.cover = false;
      break;
    case 'restart':
      session.state = createRun(state.seed + 1);
      break;
    case 'cut': carveLetter(state, state.selected); break;
    case 'shard': arrangeShard(state, index); break;
    case 'forge': forgeTwinWord(state); break;
    case 'advance': advance(state); break;
    case 'undo': undoCarve(state); break;
    case 'hint': useHint(state); break;
  }
}
