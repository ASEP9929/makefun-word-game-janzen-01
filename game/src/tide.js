// Word Tide — the board: a seeded 5x5 letter grid and the round's tide letter.
import { WORDS, isWord } from './words.js';

export const GRID_SIZE = 5;
export const ROUND_SECONDS = 90;

/** Small deterministic random generator (mulberry32) so a seed always deals the same board. */
export function seededRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

// Letter frequency roughly matching English text, so boards spell real words.
const LETTER_BAG =
  'EEEEEEEEEEEEAAAAAAAAAIIIIIIIIOOOOOOOOONNNNNNRRRRRRTTTTTTLLLLSSSSUUUUDDDDGGGBBCCMMPPFFHHVVWWYYKJXQZ';

/** Pick `count` letters from the bag with `rand`. */
function drawLetters(rand, count) {
  const letters = [];
  for (let i = 0; i < count; i += 1) {
    letters.push(LETTER_BAG[Math.floor(rand() * LETTER_BAG.length)]);
  }
  return letters;
}

/**
 * Deal a fresh board: 25 tiles, and a tide letter that appears on at least three tiles
 * and in at least one known word the board can spell.
 */
export function dealBoard(seed) {
  const rand = seededRandom(seed);
  for (let attempt = 0; attempt < 200; attempt += 1) {
    const letters = drawLetters(rand, GRID_SIZE * GRID_SIZE);
    const counts = {};
    for (const letter of letters) counts[letter] = (counts[letter] ?? 0) + 1;
    const candidates = Object.keys(counts).filter((letter) => counts[letter] >= 3);
    const tide = candidates[Math.floor(rand() * candidates.length)];
    if (!tide) continue;
    const tiles = letters.map((letter, index) => ({
      index,
      letter,
      row: Math.floor(index / GRID_SIZE),
      col: index % GRID_SIZE,
      isTide: letter === tide,
    }));
    if (findPlayableWords(tiles, tide, 1).length > 0) return { tiles, tide };
  }
  // Fallback board: a hand-built one that always plays.
  const letters = 'SEATROINLSEATROINLSEATRO'.split('');
  const tiles = letters.map((letter, index) => ({
    index,
    letter,
    row: Math.floor(index / GRID_SIZE),
    col: index % GRID_SIZE,
    isTide: letter === 'E',
  }));
  return { tiles, tide: 'E' };
}

/** Every tile index whose letter is `letter`, except those already used. */
function tilesWithLetter(tiles, letter, used) {
  return tiles.filter((tile) => tile.letter === letter && !used.has(tile.index));
}

/** True when `word` can be spelled from free tiles (each tile once). */
export function canSpell(tiles, word) {
  const used = new Set();
  for (const letter of word) {
    const free = tilesWithLetter(tiles, letter, used);
    if (free.length === 0) return null;
    used.add(free[0].index);
  }
  return [...used];
}

/**
 * Known words the board can spell that hold the tide letter, longest first.
 * Used by the screenshot autopilot to play real words forward.
 */
export function findPlayableWords(tiles, tide, minLength = 3) {
  const found = [];
  for (const word of WORDS) {
    if (word.length < minLength || word.length > 8) continue;
    if (!word.includes(tide.toLowerCase())) continue;
    const path = canSpell(tiles, word.toUpperCase());
    if (path) found.push({ word: word.toUpperCase(), path });
  }
  found.sort((a, b) => b.word.length - a.word.length || a.word.localeCompare(b.word));
  return found;
}
