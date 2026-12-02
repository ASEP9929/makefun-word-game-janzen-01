// Word Tide — the screen: every pixel the player sees, drawn from the game state.
import { chainMultiplier } from './rules.js';
import { GRID_SIZE, ROUND_SECONDS } from './tide.js';

const $ = (id) => document.getElementById(id);

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_END = 'end';

/** Build the 5x5 tile buttons once; `onPick` fires with the tile index. */
export function buildGrid(onPick) {
  const grid = $('grid');
  grid.innerHTML = '';
  for (let index = 0; index < GRID_SIZE * GRID_SIZE; index += 1) {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'tile';
    tile.dataset.index = String(index);
    tile.addEventListener('click', () => onPick(index));
    grid.appendChild(tile);
  }
}

/** Paint the tiles' letters and tide glow from the board. */
export function paintTiles(state) {
  const tiles = document.querySelectorAll('#grid .tile');
  state.board.tiles.forEach((tile, index) => {
    const el = tiles[index];
    el.textContent = tile.letter;
    el.classList.toggle('tide', tile.isTide);
    el.classList.toggle('picked', state.picked.includes(index));
    el.disabled = state.screen !== SCREEN_PLAY;
  });
}

/** Show one screen and hide the others. */
export function showScreen(name) {
  $('screen-title').hidden = name !== SCREEN_TITLE;
  $('screen-play').hidden = name !== SCREEN_PLAY;
  $('screen-end').hidden = name !== SCREEN_END;
  $('hud').hidden = name !== SCREEN_PLAY;
}

/** The score / chain / clock strip, and the shrinking time bar. */
export function paintHud(state) {
  $('hud-score').textContent = String(state.score);
  $('hud-chain').textContent = `×${chainMultiplier(state)}`;
  const timeLeft = Math.max(0, Math.ceil(state.timeLeft));
  $('hud-time').textContent = String(timeLeft);
  $('hud-time').classList.toggle('low', timeLeft <= 10);
  const fill = $('timebar-fill');
  fill.style.width = `${(state.timeLeft / ROUND_SECONDS) * 100}%`;
  fill.classList.toggle('low', timeLeft <= 10);
}

/** The tide banner: the glowing letter and the word the next one must link to. */
export function paintBanner(state) {
  $('tide-letter').textContent = state.board.tide;
  $('prev-word').textContent = state.previousWord ?? '—';
}

/** The word being spelled, the feedback line, and the found-words list. */
export function paintPlay(state) {
  $('current-word').textContent = state.picked.length > 0
    ? state.picked.map((index) => state.board.tiles[index].letter).join('')
    : '\u00a0';
  const feedback = $('feedback');
  feedback.textContent = state.feedback.text;
  feedback.className = `feedback ${state.feedback.tone}`;
  $('found-count').textContent = `(${state.found.length})`;
  const list = $('found-list');
  list.innerHTML = '';
  for (const entry of [...state.found].reverse()) {
    const item = document.createElement('li');
    const word = document.createElement('span');
    word.textContent = entry.word;
    const points = document.createElement('span');
    points.className = 'pts';
    points.textContent = `+${entry.points}`;
    item.append(word, points);
    list.appendChild(item);
  }
}

/** The end-of-round summary: score, stats and every word found. */
export function paintEnd(state) {
  $('end-score').textContent = String(state.score);
  $('end-words').textContent = String(state.found.length);
  const best = state.found.reduce((top, entry) => (entry.word.length > top.length ? entry.word : top), '');
  $('end-best').textContent = best || '—';
  $('end-chain').textContent = `×${state.bestChain + 1}`;
  $('end-bonus').textContent = String(state.splashes);
  const list = $('end-list');
  list.innerHTML = '';
  for (const entry of [...state.found].sort((a, b) => b.points - a.points)) {
    const item = document.createElement('li');
    const word = document.createElement('span');
    word.textContent = entry.word;
    const points = document.createElement('span');
    points.className = 'pts';
    points.textContent = `+${entry.points}`;
    item.append(word, points);
    list.appendChild(item);
  }
}

/** The best-score line on the title screen. */
export function paintBest(best) {
  $('best-line').hidden = best <= 0;
  $('best-score').textContent = String(best);
}
