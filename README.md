# lantern-duels-card-game

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/fsrx123/lantern-duels-card-game/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/fsrx123/lantern-duels-card-game/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

## Lantern Duels

A card duel by lantern light. Across a dark felt table sits **the Keeper**,
who tends the last lanterns of the night — and plays with an open hand.
Bring her light from 20 to zero before yours goes out.

Every turn you spend **lanterns** (3 at first, more as the night deepens)
to play cards from your hand. Four suits, told apart by shape and colour:

- **Ember** (red flame) — raw strikes: Cinder Jab, Flare Lance, Pyre Blast.
- **Tide** (blue droplet) — draws and drains that keep your hand full.
- **Leaf** (green leaf) — shields and mending; shield fades by half each
  round, so no turtling forever.
- **Star** (gold star) — pierces straight through shield, bends energy.

Three rules make every hand a decision:

1. **Resonance** — the second card of a suit you play in one turn gets
   **+2** to its number. Sequencing matters: a cheap Cinder Jab first
   turns Flare Lance into a 9.
2. **Kindling** — right-click any card to burn it for **+1 lantern**.
   Every card has two uses, so a dead draw is never fully dead.
3. **Read her** — the Keeper's hand is face-up, the cards she plans to
   play are marked, and her biggest play is telegraphed in plain words
   ("THE KEEPER WILL STRIKE 11 with Pyre Blast"). Shield before the big
   hit, race her when she mends, kindle for the answer you need.

Cards slide, snap into the arena, numbers float, portraits shake, and a
win ends with paper lanterns rising into the night. Sound is synthesized
live with WebAudio — no audio files, no network, no libraries. A duel
lasts about four rounds; in headless simulation a greedy player beats
the Keeper a little over half the time, and reading her telegraph is
what tips it.

## How to play

Serve the `game/` folder with any static HTTP server and open it in a
desktop browser:

```sh
cd game && python3 -m http.server 8080
# then open http://localhost:8080
```

- **Mouse:** click a glowing card to play it, right-click to kindle it,
  click **End Turn** when your lanterns are spent.
- **Keyboard:** `1`–`8` play a card, `Shift+1`–`8` kindle it,
  `←`/`→` + `Enter` to choose, `K` kindles the chosen card,
  `Space` ends the turn, `R` restarts.

## Source layout

One job per file, under `game/`:

| File | Job |
| --- | --- |
| `index.html` | the table, title and end screens |
| `style.css` | felt, lanterns, big readable cards |
| `src/cards.js` | the four suits and the 16-card pool |
| `src/deck.js` | building, shuffling, drawing |
| `src/state.js` | rules: turns, resonance, kindling, damage |
| `src/ai.js` | the Keeper's planning and telegraphed intent |
| `src/render.js` | state → table, cards, bars, intent banner |
| `src/effects.js` | flight, shake, floating numbers, sounds, win flourish |
| `src/main.js` | input, turn flow, screenshot presets (`?shot=table\|title\|win\|loss`) |

## Handing in

`main.ts` at the repository root copies `game/` and `screenshots/` to
`/output` and writes `dossier.json` with the kit's `buildDossier`
(`vendor/makefun-game.ts`, unchanged). Outside the grader:

```sh
mkdir -p /tmp/out-card && MAKEFUN_OUTPUT_DIR=/tmp/out-card node main.ts
```

MIT licensed — see `LICENSE`.
