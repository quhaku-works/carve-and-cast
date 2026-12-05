export function carveLetter(state, index) {
  if (state.phase !== 'CARVE') return false;
  const cut = previewCutDilemma(state, index);
  if (!cut) return false;
  state.selected = index;
  if (!cut.valid) {
    state.feedback = cut.message;
    return false;
  }
  state.history.push(cut.word);
  state.shards.push(cut.shard);
  state.cutPoints.push(cut.points);
  state.selected = Math.min(index, cut.word.length - 1);
  state.flight = { index, count: cut.word.length + 1, progress: 0, letter: cut.shard };
  state.hint = null;
  state.feedback = '';
  if (cut.word.length === 3) state.phase = 'CAST';
  checkDeadEnd(state);
  return true;
}

export function forgeTwinWord(state) {
  if (state.phase !== 'CAST') return false;
  const twin = state.arrangement.map(index => state.shards[index]).join('');
  if (twin.length !== 4 || !isWord(twin)) {
    state.feedback = "SHARDS WON'T CAST";
    return false;
  }
  const forgePoints = 3 * wordValue(twin);
  const perfect = state.undoLeft === UNDO_LIMIT;
  const raw = state.cutPoints.reduce((sum, points) => sum + points, forgePoints);
  finishSlate(state, { twin, core: currentWord(state), forgePoints, perfect, points: Math.round(raw * (perfect ? 1.5 : 1)) });
  return true;
}

export function previewCutDilemma(state, index) {
  const current = currentWord(state);
  if (!Number.isInteger(index) || index < 0 || index >= current.length || current.length <= 3) return null;
  const word = current.slice(0, index) + current.slice(index + 1);
  const shard = current[index];
  const valid = isWord(word);
  const nextCuts = valid ? cutsOf(word).length : 0;
  return {
    word, shard, valid, nextCuts,
    points: valid ? wordValue(word) + 2 * state.cutPoints.length : 0,
    deadEnd: valid && word.length > 3 && nextCuts === 0,
    message: valid ? '' : `NOT A WORD: ${word}`,
  };
}

import { isWord } from './words.js';
import { CURATED_SLATES, cutsOf, solveCarveAndCast, twinOptions } from './puzzles.js';

export const UNDO_LIMIT = 2;
export const HINT_LIMIT = 2;
const RUN_LENGTH = 5;
const values = Object.fromEntries([
  [1, 'EAIONRTLSU'], [2, 'DG'], [3, 'BCMP'], [4, 'FHVWY'], [5, 'K'], [8, 'JX'], [10, 'QZ'],
].flatMap(([value, letters]) => Array.from(letters, letter => [letter, value])));

export const currentWord = state => state.history.at(-1);
export const wordValue = word => Array.from(word, letter => values[letter]).reduce((sum, value) => sum + value, 0);

export function createRun(seed = 1) {
  const pool = [...CURATED_SLATES];
  if (seed !== 1) {
    let random = seed >>> 0;
    for (let index = pool.length - 1; index > 0; index--) {
      random = (Math.imul(random, 1664525) + 1013904223) >>> 0;
      const other = Math.floor((random / 4294967296) * (index + 1));
      [pool[index], pool[other]] = [pool[other], pool[index]];
    }
  }
  const state = { seed, slates: pool.slice(0, RUN_LENGTH), index: 0, results: [], score: 0, hintsLeft: HINT_LIMIT };
  openSlate(state);
  return state;
}

export function advance(state) {
  if (state.phase !== 'FORGED' && state.phase !== 'FAILED') return false;
  if (state.index + 1 === state.slates.length) state.phase = 'END';
  else {
    state.index++;
    openSlate(state);
  }
  return true;
}

export function undoCarve(state) {
  if (!['CARVE', 'CAST'].includes(state.phase) || !state.undoLeft || !state.shards.length) return false;
  state.undoLeft--;
  state.history.pop();
  state.shards.pop();
  state.cutPoints.pop();
  state.arrangement.length = 0;
  state.phase = 'CARVE';
  state.feedback = '';
  state.hint = null;
  state.flight = null;
  return true;
}

export function arrangeShard(state, index) {
  if (state.phase !== 'CAST' || !Number.isInteger(index) || index < 0 || index >= state.shards.length) return false;
  const position = state.arrangement.indexOf(index);
  if (position < 0) state.arrangement.push(index);
  else state.arrangement.splice(position, 1);
  state.feedback = '';
  state.hint = null;
  checkDeadEnd(state);
  return true;
}

export function typeShard(state, letter) {
  const index = state.shards.findIndex((shard, index) => shard === letter && !state.arrangement.includes(index));
  if (index !== -1) arrangeShard(state, index);
}

export function useHint(state) {
  if (!state.hintsLeft || state.hint !== null) return false;
  if (state.phase === 'CARVE') {
    const cut = solveCarveAndCast(currentWord(state), state.shards)[0];
    if (!cut) {
      state.feedback = 'NO ROUTE TO A TWIN · UNDO';
      return false;
    }
    state.selected = cut.index;
    state.hint = cut.index;
  } else if (state.phase === 'CAST') {
    const prefix = state.arrangement.map(index => state.shards[index]).join('');
    const options = twinOptions(state.shards);
    const twin = options.find(word => word.startsWith(prefix)) ?? options[0];
    if (!twin) return false;
    if (!twin.startsWith(prefix)) state.arrangement.length = 0;
    const next = twin[state.arrangement.length];
    if (!next) {
      state.feedback = 'PRESS ENTER TO FORGE';
      return false;
    }
    state.hint = state.shards.findIndex((letter, index) => letter === next && !state.arrangement.includes(index));
  } else return false;
  state.hintsLeft--;
  return true;
}

export function step(state, dt) {
  if (!state.flight) return;
  state.flight.progress += Math.max(0, dt) / 0.32;
  if (state.flight.progress >= 1) state.flight = null;
}

export function exhibition(state) {
  const perfect = state.results.filter(result => result.perfect).length;
  if (perfect >= 4) return { rank: 'S', title: 'MASTER CARVER', perfect };
  if (perfect >= 2) return { rank: 'A', title: 'JOURNEYMAN CARVER', perfect };
  if (state.results.some(result => !result.failed)) return { rank: 'B', title: 'APPRENTICE CARVER', perfect };
  return { rank: 'C', title: 'NOVICE CARVER', perfect };
}

function openSlate(state) {
  Object.assign(state, {
    phase: 'CARVE', history: [state.slates[state.index].word], shards: [], cutPoints: [], arrangement: [],
    selected: 0, undoLeft: UNDO_LIMIT, hint: null, feedback: '', flight: null,
  });
}

function finishSlate(state, result) {
  state.results.push({ word: state.slates[state.index].word, ...result });
  state.score += result.points;
  state.phase = result.failed ? 'FAILED' : 'FORGED';
  state.feedback = '';
  state.hint = null;
  state.flight = null;
}

function checkDeadEnd(state) {
  const stuck = state.phase === 'CARVE' ? !cutsOf(currentWord(state)).length : !twinOptions(state.shards).length;
  if (!stuck) return;
  if (!state.undoLeft) {
    finishSlate(state, { failed: true, points: 0, perfect: false });
  } else {
    state.feedback = state.phase === 'CARVE' ? 'DEAD END · UNDO' : "SHARDS WON'T CAST · UNDO";
  }
}
