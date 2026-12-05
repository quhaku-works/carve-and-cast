export function stageDeterministicShot(shot, seed = 1) {
  const cover = shot === 'cover';
  const state = createRun(cover ? 1 : seed);
  if (cover) {
    const slate = state.slates[0];
    carvePath(state, slate, 2);
    state.selected = pathIndex(state, slate, 2);
    return { state, cover };
  }
  const limit = shot === 'play' ? 2 : state.slates.length;
  for (let index = 0; index < limit; index++) {
    const slate = state.slates[index];
    carvePath(state, slate, slate.carved.length);
    for (const letter of slate.twin) typeShard(state, letter);
    if (!forgeTwinWord(state)) throw new Error(`Invalid staged twin: ${slate.twin}`);
    if (shot !== 'play' || index + 1 < limit) advance(state);
  }
  return { state, cover };
}

import { advance, carveLetter, createRun, currentWord, forgeTwinWord, step, typeShard } from './engine.js';

function pathIndex(state, slate, move) {
  const word = currentWord(state);
  return [...word].findIndex((letter, index) =>
    letter === slate.carved[move] && word.slice(0, index) + word.slice(index + 1) === slate.path[move + 1]);
}

function carvePath(state, slate, count) {
  for (let move = 0; move < count; move++) {
    if (!carveLetter(state, pathIndex(state, slate, move))) throw new Error(`Invalid staged cut: ${slate.word}`);
    step(state, 0.32);
  }
}
