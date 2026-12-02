# Word Tide

[![Bounty](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![Rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/ASEP9929/makefun-word-game-janzen-01/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![Reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/ASEP9929/makefun-word-game-janzen-01/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

An entry for [Build a Word Game People Want to Play](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) on make.fun.

## The game

**Word Tide** is a 90-second word race on a 5×5 letter grid. Click tiles to spell words — but every word must hold the round's glowing **tide letter**, and after your first word, each new word must share at least one letter with the word before it, so you are chaining words into each other while the clock runs out. Chained words raise your multiplier; using the tide letter twice earns a splash bonus.

## How to play

1. Click letter tiles to spell a word, then press **Enter** or **Submit**. Each tile can be used once per word.
2. Every word must contain the **tide letter** (the glowing tile). Words without it wash away.
3. **Chain your words:** each new word must share a letter with the previous word. Every chained word raises your multiplier.
4. Longer words score more; a word using the tide letter twice earns a splash bonus.
5. You have **90 seconds**. When the tide goes out, the round ends — then play again.

**Controls:** mouse — click tiles, Submit, Clear · keyboard — type letters to pick matching tiles, Enter to submit, Backspace to undo a tile, Esc to clear.

## Play it

Serve `game/` with any static server and open `index.html` — no install, no network:

```sh
cd game && python3 -m http.server 8080
# open http://localhost:8080
```

Screenshot scenes: `index.html?shot=start|play|end&seed=7`.

## Files

- `game/index.html` — the page
- `game/styles.css` — the sea-and-sand look
- `game/src/words.js` — the word list the game checks guesses against
- `game/src/tide.js` — the seeded 5×5 board and tide letter
- `game/src/rules.js` — what makes a word count, and what it is worth
- `game/src/render.js` — everything the player sees
- `game/src/shots.js` — the deterministic screenshot scenes
- `game/src/game.js` — state, input, the clock, the screens
- `main.ts` — hands the game in (copies `game/` + `screenshots/`, writes `dossier.json`)
- `screenshots/` — 3 real renders of the game in a browser
