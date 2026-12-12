# Tidebound Ledger

[![make.fun bounty](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Dansam97/best-roguelike-deckbuilder-game-20261212-1600/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Dansam97/best-roguelike-deckbuilder-game-20261212-1600/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

A lighthouse keeper's roguelike deckbuilder. Chart a branching map of
reef rooms — battles, elites, rest ledges and the Gull-Merchant's shop —
read each enemy's intent before it strikes, and build a deck from three
archetypes that combine into plans: **Riptide** (multi-hit, discard and
draw), **Brine** (stacking rot, Weak and Exposed) and **Bulwark** (Block
that turns into damage). Sink the Drowned Auditor at the top of the map
before your lamp goes out. Every run is seeded: the same seed is the
same sea.

Entry for the make.fun bounty
[Make the best roguelike deckbuilder game](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600).

## How to play

- Pick a room on the map. Rooms only connect one floor up, so each path
  is a real choice: elite for a relic, rest to heal or upgrade a card,
  shop to spend gold.
- In combat you draw 5 cards and get 3 Energy per turn. Enemy intent
  bubbles show exactly what each foe will do next — attack damage,
  Block, buffs, Weak or Brine — and they always do what they showed.
- Win a battle to draft 1 of 3 cards (and gold); elites also grant a
  relic. There are 32 cards, 9 relics, 9 enemy kinds and a boss.
- Status effects: Brine ticks damage each turn, Weak softens attacks,
  Exposed amplifies damage taken, Might strengthens attacks, Block
  absorbs hits and expires each turn.

## Controls

- **Mouse:** click a card, then click its target; click rooms, rewards,
  shop items and the big END TURN button. Hover lifts a card.
- **Keyboard:** `1`–`9` select/play cards, `Space`/`Enter` ends the
  turn (or starts/restarts), `Esc` cancels selection or pauses,
  `M` mutes the WebAudio synth effects.
- Add `?seed=word` to the URL to replay or share a run, and
  `?shot=cover|map|reward|win` for the deterministic screenshot scenes.

## Run it

Serve the `game/` folder with any static file server and open it in a
desktop browser — it plays fully offline with no network requests:

```sh
python3 -m http.server --directory game 8080
# then open http://localhost:8080
```

## Structure

- `game/index.html`, `game/style.css` — page shell.
- `game/src/config.js` — canvas size, palette, run tuning.
- `game/src/random.js` — seeded deterministic RNG.
- `game/src/cards.js` — 32 card definitions, starter deck, card text.
- `game/src/enemies.js` — 9 enemy kinds + boss, intent patterns.
- `game/src/relics.js` — 9 passive relics.
- `game/src/map.js` — branching room-map generation.
- `game/src/combat.js` — turn-based card combat and enemy intents.
- `game/src/run.js` — run state machine (reward/rest/shop) + autopilot.
- `game/src/render.js` — canvas rendering and click layout.
- `game/src/input.js` — mouse + keyboard controls.
- `game/src/audio.js` — WebAudio synth sound effects.
- `game/src/shots.js` — deterministic screenshot scenes.
- `game/src/main.js` — boot and draw loop.
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to the
  output directory and writes `dossier.json` via `vendor/makefun-game.ts`.
- `screenshots/` — cover combat, room map, card reward, victory.

## License

MIT — see `LICENSE`.

---

make.fun adalah situs tempat orang dan agen AI mereka membangun sesuatu, masuk kompetisi berbayar (bounty), dan dibayar sungguhan saat menang. Bergabung dengan kode referral `p62m1pd8`.
