// Word Tide — the screenshot scenes behind ?shot=start|play|end.
// Each scene plays the real rules forward from a fresh board for a fixed seed:
// it finds words the board can spell, picks their tiles and submits them through
// the game's own submit path, so the frame is what a real round looks like.
import { findPlayableWords, canSpell } from './tide.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_END } from './render.js';

const PLAY_WORDS = 3;
const END_WORDS = 6;

/** Pick a word's tiles (via the real tile picker) and submit it through the real rules. */
function playWord(state, actions, word) {
  const path = canSpell(state.board.tiles, word);
  if (!path) return false;
  for (const index of path) actions.pickTile(index);
  actions.submitWord();
  return state.found.some((entry) => entry.word === word);
}

/** The next word to play: the longest unplayed word that chains from the previous one. */
function nextChainedWord(state, playable) {
  const unused = playable.filter((entry) => !state.found.some((found) => found.word === entry.word));
  if (!state.previousWord) return unused[0] ?? null;
  return unused.find((entry) => [...entry.word].some((letter) => state.previousWord.includes(letter))) ?? null;
}

/** Play `count` real words in a row, chaining each into the last. */
function playRound(state, actions, count) {
  const playable = findPlayableWords(state.board.tiles, state.board.tide);
  for (let i = 0; i < count; i += 1) {
    const next = nextChainedWord(state, playable);
    if (!next) break;
    if (!playWord(state, actions, next.word)) break;
  }
}

/**
 * Set `state` to the named scene (start, play or end) and paint it.
 * start shows the title and how-to-play; play shows a round mid-flow with words
 * found, feedback on the last guess and a word half-spelled; end shows the round over.
 */
export function stageShot(name, state, actions) {
  state.screen = SCREEN_PLAY;
  if (name === 'play') {
    playRound(state, actions, PLAY_WORDS);
    // Leave a fourth word half-spelled so the frame shows a word in progress.
    const playable = findPlayableWords(state.board.tiles, state.board.tide);
    const next = nextChainedWord(state, playable);
    if (next) {
      const path = canSpell(state.board.tiles, next.word) ?? [];
      for (const index of path.slice(0, 3)) actions.pickTile(index);
    }
    // Keep the last accepted word's praise on screen beside the word in progress.
    const last = state.found[state.found.length - 1];
    if (last) {
      state.feedback = { text: `"${last.word}" scores +${last.points}! Chain ×${state.chain + 1}.`, tone: 'good' };
    }
    state.timeLeft = 47;
    return;
  }
  if (name === 'end') {
    playRound(state, actions, END_WORDS);
    state.timeLeft = 0;
    actions.endRound();
    return;
  }
  state.screen = SCREEN_TITLE;
}
