export function solveCarveAndCast(word, shards = []) {
  word = word.toUpperCase();
  if (!isWord(word) || word.length + shards.length !== 7) return [];
  return cutsOf(word).map(cut => ({
    ...cut,
    continuations: countSolutions(cut.word, [...shards, cut.shard]),
  })).filter(cut => cut.continuations > 0);
}
export const CURATED_SLATES = [
  { word: 'MANAGER', path: ['MANAGER', 'MANGER', 'MANGE', 'MANE', 'MAN'], carved: ['A', 'R', 'G', 'E'], twin: 'GEAR' },
  { word: 'BARKING', path: ['BARKING', 'BARING', 'BRING', 'RING', 'RIG'], carved: ['K', 'A', 'B', 'N'], twin: 'BANK' },
  { word: 'FORAGED', path: ['FORAGED', 'FORGED', 'FORGE', 'FORE', 'FOE'], carved: ['A', 'D', 'G', 'R'], twin: 'DRAG' },
  { word: 'GAMBLED', path: ['GAMBLED', 'GABLED', 'ABLED', 'BLED', 'BED'], carved: ['M', 'G', 'A', 'L'], twin: 'GLAM' },
  { word: 'PLANNED', path: ['PLANNED', 'PLANED', 'PLANE', 'PANE', 'PAN'], carved: ['N', 'D', 'L', 'E'], twin: 'LEND' },
  { word: 'FAUCETS', path: ['FAUCETS', 'FACETS', 'FACTS', 'ACTS', 'ACT'], carved: ['U', 'E', 'F', 'S'], twin: 'FUSE' },
  { word: 'PLANETS', path: ['PLANETS', 'PLANTS', 'PANTS', 'PANS', 'PAN'], carved: ['E', 'L', 'T', 'S'], twin: 'LEST' },
  { word: 'STATUES', path: ['STATUES', 'STATES', 'STATS', 'STAT', 'SAT'], carved: ['U', 'E', 'S', 'T'], twin: 'SUET' },
  { word: 'BLOWING', path: ['BLOWING', 'LOWING', 'OWING', 'WING', 'WIN'], carved: ['B', 'L', 'O', 'G'], twin: 'GLOB' },
  { word: 'CREATED', path: ['CREATED', 'CRATED', 'RATED', 'RATE', 'RAT'], carved: ['E', 'C', 'D', 'E'], twin: 'CEDE' },
  { word: 'ELAPSED', path: ['ELAPSED', 'LAPSED', 'LAPSE', 'LAPS', 'LAP'], carved: ['E', 'D', 'E', 'S'], twin: 'SEED' },
  { word: 'HEATERS', path: ['HEATERS', 'HATERS', 'HATES', 'HATS', 'HAS'], carved: ['E', 'R', 'E', 'T'], twin: 'TREE' },
  { word: 'LIFTERS', path: ['LIFTERS', 'LITERS', 'LITER', 'LITE', 'LIT'], carved: ['F', 'S', 'R', 'E'], twin: 'SERF' },
  { word: 'LITTERS', path: ['LITTERS', 'LITERS', 'LITER', 'LITE', 'LIT'], carved: ['T', 'S', 'R', 'E'], twin: 'REST' },
  { word: 'LOITERS', path: ['LOITERS', 'LITERS', 'LITER', 'LITE', 'LIE'], carved: ['O', 'S', 'R', 'T'], twin: 'SORT' },
  { word: 'LOUNGED', path: ['LOUNGED', 'LUNGED', 'LUNGE', 'LUGE', 'LUG'], carved: ['O', 'D', 'N', 'E'], twin: 'DONE' },
  { word: 'LOUNGES', path: ['LOUNGES', 'LUNGES', 'LUNGS', 'LUNG', 'LUG'], carved: ['O', 'E', 'S', 'N'], twin: 'NOSE' },
  { word: 'METEORS', path: ['METEORS', 'METERS', 'METER', 'METE', 'MET'], carved: ['O', 'S', 'R', 'E'], twin: 'SORE' },
  { word: 'ORANGES', path: ['ORANGES', 'RANGES', 'RANGE', 'RAGE', 'RAG'], carved: ['O', 'S', 'N', 'E'], twin: 'NOSE' },
  { word: 'PALACES', path: ['PALACES', 'PLACES', 'LACES', 'LACE', 'ACE'], carved: ['A', 'P', 'S', 'L'], twin: 'SLAP' },
  { word: 'PALATES', path: ['PALATES', 'PLATES', 'PLATE', 'LATE', 'ATE'], carved: ['A', 'S', 'P', 'L'], twin: 'SLAP' },
];

import { isWord, wordsOfLength } from './words.js';

const signatures = new Map();
for (const word of wordsOfLength(4)) {
  const key = signature(word);
  if (!signatures.has(key)) signatures.set(key, []);
  signatures.get(key).push(word);
}

export function cutsOf(word) {
  if (word.length <= 3) return [];
  return Array.from(word, (shard, index) => ({
    index, shard, word: word.slice(0, index) + word.slice(index + 1),
  })).filter(cut => isWord(cut.word));
}

export function twinOptions(shards) {
  return signatures.get(signature(shards)) ?? [];
}

function signature(letters) {
  return [...letters].sort().join('');
}

function countSolutions(word, shards) {
  if (word.length === 3) return twinOptions(shards).length;
  const distinct = new Map(cutsOf(word).map(cut => [cut.word, cut]));
  return [...distinct.values()].reduce((sum, cut) =>
    sum + countSolutions(cut.word, [...shards, cut.shard]), 0);
}
