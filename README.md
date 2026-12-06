[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/CleoGloria/point-and-click-01/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/CleoGloria/point-and-click-01/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

# MUSEUM OF LOST HOURS

**Return the hours the exhibits stole — before dawn, or the museum keeps yours.**

A point-and-click adventure for the make.fun bounty
[best-point-and-click-game-20261206-2000](https://make.fun/bounty/best-point-and-click-game-20261206-2000).
5 painted rooms, 70 hotspots, 12 inventory items, 8 chained puzzles, 2 endings.

## The game

You are Wren, the new night guard at a museum where every exhibit has stolen
one hour from someone's life. At midnight the Great Clock stops; if you don't
return the seven lost hours before dawn, your own last hour becomes an
exhibit. An hour returns when its exhibit lets go: give the cat statue its
hunt, oil the grandfather clock that forgot how to swing, sing the
moonflower open with a lullaby played backwards, restore the founder's name,
trade light to a moth librarian for her star chart, count the falling sand
through the telescope (4–1–7), and repair the Great Clock with a vine belt
and a brass crank. Wind it with all seven hours home for the dawn ending —
or wind it early and take the thin, grey rush ending instead.

- **Rooms:** Entrance Lobby (talking portrait, cat statue, moonwater
  fountain, phonograph), Hall of Clocks (grandfather clock, clockwork toys,
  vine-choked door), the Glasshouse (moonflower, backwards tree, firefly
  jars), the Observatory (great telescope, Madame Moth the librarian), and
  the Vault of Hours (three-dial door, hour-orbs, seven candles, the Great
  Clock) — 14 hotspots per room, every one with examine text.
- **Point and click:** click a hotspot and Wren walks there (animated,
  lantern in hand) and uses it. Select an inventory item, then click where
  it belongs. Hover shows a label tooltip and a pointer cursor; hold **H**
  (or Space) to reveal every hotspot — no pixel-hunting.
- **NPCs who remember you:** E. Vane, the talking portrait (her eyes follow
  you; restore her nameplate and she gives her hour back), and Madame Moth,
  the moth librarian who trades a star chart for a lantern to read by. The
  Curator left a recorded voice in a speaking tube.
- **Systems:** Hours Returned n/7 with a banner and candles that light as
  hours come home, an objective line that always names the next step, a
  journal (**J**) that records clues, three-tier hints (**?**) per puzzle,
  typewriter dialogue with choices, save/continue (localStorage), and an
  ending screen with time, hints used, clicks and a rank title
  (Keeper of the Seventh Hour down to The Museum Keeps a Receipt).
- **Sound:** WebAudio synth — a soft museum tick, clicks, squeaks, snips,
  the reversed lullaby, hour chimes, dawn. **M** mutes. No audio files, no
  images, no network requests at all; every room is drawn in canvas code.

## Play it

Serve `game/` with any static server and open `index.html` in desktop Chrome:

```
node serve.ts   # from the repo root, serves http://localhost:8080
```

## Files

- `main.ts` — hands the entry in: copies `game/` + `screenshots/` to
  `/output` and writes `/output/dossier.json` with the vendored make.fun
  library.
- `game/index.html` — the page and canvas.
- `game/src/` — one job per file: `data` (5 rooms, 70 hotspots, 12 items,
  objectives, 3-tier hints), `state` (every puzzle rule, dialogue, endings,
  save/continue — pure logic, no DOM), `render` (the five painted rooms,
  Wren, HUD, inventory, title/ending screens), `audio` (WebAudio synth),
  `shots` (screenshot scenes), `main` (boot, walking, input, typewriter).
- `screenshots/` — 4 real renders of the game's own code, 1280×720 JPEG:
  `1-start.jpg` (title over the painted lobby: Wren, cat statue, fountain,
  dialogue line, inventory with two objects, rules), `2-hero.jpg` (Hall of
  Clocks mid-game: hotspots revealed, Hours Returned 2/7, objective,
  dialogue, inventory), `3-bloom.jpg` (the moonflower opens — HOUR RETURNED
  3/7 banner in the Glasshouse), `4-results.jpg` (dawn ending: 7/7 hours,
  time, hints, rank).
- `shots.json` — the scenes behind the screenshots (`?shot=` + seed).
- `vendor/makefun-game.ts` — the kit's copy, unchanged.
- `LICENSE` — MIT.

## Verify it

From `../work/` (headless Node + Chromium, not shipped):

```
node logic-test.mjs   # full playthroughs to both endings, order variations, counts
node play-test.mjs    # real mouse: start, walk, take key, dialogue, unlock, enter
node shoot.mjs        # re-render the 4 screenshots
```

See `../BUILD.md` for the build log and verification results.
