// Word Tide — the rules: what makes a word count, and what it is worth.
import { isWord } from './words.js';

export const MIN_WORD_LENGTH = 3;
export const TIDE_DOUBLE_BONUS = 15;

/**
 * Judge a word the player submitted.
 * `state` holds the tide letter, the previous accepted word, and the words already found.
 * Returns { ok, reason, points } — points only when ok is true.
 */
export function validateWord(word, state) {
  const clean = word.toUpperCase();
  if (clean.length < MIN_WORD_LENGTH) {
    return { ok: false, reason: `Too short — words need at least ${MIN_WORD_LENGTH} letters.`, points: 0 };
  }
  if (!isWord(clean)) {
    return { ok: false, reason: `"${clean}" is not in the word list. Try another.`, points: 0 };
  }
  if (!clean.includes(state.tide)) {
    return { ok: false, reason: `"${clean}" misses the tide letter ${state.tide} — it washes away.`, points: 0 };
  }
  if (state.found.some((entry) => entry.word === clean)) {
    return { ok: false, reason: `"${clean}" was already found this round.`, points: 0 };
  }
  if (state.previousWord) {
    const shares = [...clean].some((letter) => state.previousWord.includes(letter));
    if (!shares) {
      return { ok: false, reason: `"${clean}" shares no letter with "${state.previousWord}" — the chain breaks.`, points: 0 };
    }
  }
  return { ok: true, reason: '', points: scoreWord(clean, state) };
}

/** Points for an accepted word: length pays, the chain multiplies, a double tide letter splashes. */
export function scoreWord(word, state) {
  const lengthPoints = (word.length - 2) * 10;
  const chain = state.chain + 1;
  const tideCount = [...word].filter((letter) => letter === state.tide).length;
  const splash = tideCount >= 2 ? TIDE_DOUBLE_BONUS : 0;
  return lengthPoints * chain + splash;
}

/** The chain multiplier shown in the HUD: ×1 before the first chained word, then rising. */
export function chainMultiplier(state) {
  return state.chain + 1;
}
