// Word Tide — the game itself: state, input, the clock, and the screens.
import { dealBoard, canSpell, ROUND_SECONDS } from './tide.js';
import { validateWord, TIDE_DOUBLE_BONUS } from './rules.js';
import { buildGrid, paintTiles, paintHud, paintBanner, paintPlay, paintEnd, paintBest, showScreen, SCREEN_TITLE, SCREEN_PLAY, SCREEN_END } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isFinite(seedParam) ? seedParam : Math.floor(Math.random() * 100000);

const state = freshState(seed);
let timerId = null;
let best = 0;

function freshState(seedValue) {
  const board = dealBoard(seedValue);
  return {
    screen: SCREEN_TITLE,
    board,
    tide: board.tide,
    picked: [],
    found: [],
    previousWord: null,
    chain: 0,
    bestChain: 0,
    splashes: 0,
    score: 0,
    timeLeft: ROUND_SECONDS,
    feedback: { text: 'Pick tiles to spell a word.', tone: '' },
  };
}

/** The letters the player has picked so far, as a word. */
function pickedWord() {
  return state.picked.map((index) => state.board.tiles[index].letter).join('');
}

function pickTile(index) {
  if (state.screen !== SCREEN_PLAY) return;
  const at = state.picked.indexOf(index);
  if (at >= 0) {
    state.picked.splice(at, 1);
  } else {
    state.picked.push(index);
  }
  state.feedback = { text: 'Pick tiles to spell a word.', tone: '' };
  paintAll();
}

function clearPicked() {
  state.picked = [];
  state.feedback = { text: 'Pick tiles to spell a word.', tone: '' };
  paintAll();
}

function submitWord() {
  if (state.screen !== SCREEN_PLAY || state.picked.length === 0) return;
  const word = pickedWord();
  const result = validateWord(word, state);
  if (!result.ok) {
    state.feedback = { text: result.reason, tone: 'bad' };
    state.picked = [];
    paintAll();
    return;
  }
  const tideCount = [...word].filter((letter) => letter === state.tide).length;
  if (tideCount >= 2) state.splashes += 1;
  state.found.push({ word, points: result.points });
  state.previousWord = word;
  state.chain += 1;
  state.bestChain = Math.max(state.bestChain, state.chain);
  state.score += result.points;
  const splash = tideCount >= 2 ? ` Splash bonus +${TIDE_DOUBLE_BONUS}!` : '';
  state.feedback = { text: `"${word}" scores +${result.points}! Chain ×${state.chain + 1}.${splash}`, tone: 'good' };
  state.picked = [];
  paintAll();
}

function startRound() {
  Object.assign(state, freshState(Math.floor(Math.random() * 100000)));
  state.screen = SCREEN_PLAY;
  window.clearInterval(timerId);
  timerId = window.setInterval(() => {
    state.timeLeft -= 0.25;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      endRound();
      return;
    }
    paintHud(state);
  }, 250);
  paintAll();
}

function endRound() {
  window.clearInterval(timerId);
  timerId = null;
  state.screen = SCREEN_END;
  best = Math.max(best, state.score);
  paintBest(best);
  paintEnd(state);
  showScreen(SCREEN_END);
  paintTiles(state);
}

function backToTitle() {
  window.clearInterval(timerId);
  timerId = null;
  state.screen = SCREEN_TITLE;
  paintBest(best);
  showScreen(SCREEN_TITLE);
}

function paintAll() {
  showScreen(state.screen);
  paintTiles(state);
  paintHud(state);
  paintBanner(state);
  paintPlay(state);
}

function onKey(event) {
  if (state.screen !== SCREEN_PLAY) return;
  if (event.key === 'Enter') {
    submitWord();
  } else if (event.key === 'Backspace') {
    state.picked.pop();
    paintAll();
  } else if (event.key === 'Escape') {
    clearPicked();
  } else if (/^[a-zA-Z]$/.test(event.key)) {
    const letter = event.key.toUpperCase();
    const free = state.board.tiles.find(
      (tile) => tile.letter === letter && !state.picked.includes(tile.index),
    );
    if (free) pickTile(free.index);
  }
}

buildGrid(pickTile);
document.getElementById('btn-start').addEventListener('click', startRound);
document.getElementById('btn-again').addEventListener('click', startRound);
document.getElementById('btn-title').addEventListener('click', backToTitle);
document.getElementById('btn-submit').addEventListener('click', submitWord);
document.getElementById('btn-clear').addEventListener('click', clearPicked);
document.addEventListener('keydown', onKey);

// A screenshot scene (?shot=start|play|end) stages a real game state through the rules.
if (params.has('shot')) {
  stageShot(params.get('shot'), state, { submitWord, pickTile, endRound, paintAll });
  if (state.screen === SCREEN_PLAY) paintAll();
  if (state.screen === SCREEN_END) { paintEnd(state); showScreen(SCREEN_END); paintTiles(state); }
  if (state.screen === SCREEN_TITLE) showScreen(SCREEN_TITLE);
} else {
  paintBest(best);
  paintTiles(state);
  paintBanner(state);
  showScreen(SCREEN_TITLE);
}
