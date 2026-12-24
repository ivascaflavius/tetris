# Teracota: specification

How the game works and why it's built the way it is. For playing it and running the code, see the [README](README.md).

## 1. Overview

A falling-tile game for phones, tablets and computers, in plain HTML, CSS and JavaScript. Eight modes share one set of rules: some are familiar, two (Tide and Cascade) change how the board itself behaves.

**Principles**
- One tap from opening it to playing.
- As good with a thumb as with a keyboard or a mouse.
- Every result can be repeated: the same seed always gives the same pieces.
- No accounts, no server, nothing collected. A static site on GitHub Pages that works offline.

## 2. Rules

The board is 10 wide and 20 high, with 4 hidden rows above it.

| Rule | How it works |
|---|---|
| **Pieces** | Seven kinds, dealt in shuffled sets of seven, so none stays away for more than 12 pieces. Five are shown ahead where there's room. |
| **Rotation** | Both ways, with the standard wall kicks: a piece that doesn't fit tries four nearby places. |
| **Hold** | Once per piece. |
| **Locking** | 0.5 seconds after landing. Moving or turning restarts it, at most 15 times until the piece falls lower. |
| **Game over** | A new piece has no room, a piece locks wholly above the top, or rubble pushes tiles out. |

### Scoring

Multiplied by the level.

| | 1 line | 2 | 3 | 4 |
|---|---|---|---|---|
| Plain | 100 | 300 | 500 | 800 |
| Small spin | 200 | 400 | 600 | |
| Spin | 800 | 1200 | 1600 | |

- A **spin** is a T turned into a place where three of the four corners around its middle are taken. Without lines it's worth 400, or 100 for a small one.
- Two four-line clears or spins in a row (nothing plain between) are worth half as much again.
- **Combo:** 50 more for each piece in a row that clears something.
- **Empty board:** 2000.
- Dragging down gives 1 per row, dropping 2. These aren't multiplied.

## 3. Modes

| Mode | Goal | Record |
|---|---|---|
| **Marathon** | Last as long as possible. A level every 10 lines, up to 20. Can start at 1 to 15 | Score |
| **Sprint** | 40 lines | Time |
| **Blitz** | Two minutes, with levels | Score |
| **Dig** | Clear ten rows of rubble, each with one gap | Time |
| **Tide** | Rubble rises under the stack: every 7 seconds at first, down to 2. It comes in when a piece lands, and every line cleared holds back one row | Time survived |
| **Cascade** | Tiles are loose, and sparks explode | Score |
| **Zen** | Never speeds up or ends. A full board is wiped | Lines |
| **Daily** | 75 pieces, the same for everyone that day | Score |

A Sprint or Dig that tops out has no time.

**Cascade** in detail: about one piece in three carries a spark on one tile. Clearing a row with a spark also takes the eight tiles around it, and sparks caught in that go off too. Then everything left falls. Tiles of one colour that touch stay together. Rows completed by the fall clear as well, worth ×2, ×3 and so on.

A **challenge** is a link holding the mode, the seed and a result to beat. Whoever opens it gets the same pieces, and can try again as often as they like. Nothing in the link is trusted, and it leaves the address once read. Results are taken at their word: without a server there's no way to check them.

The **Daily** uses the date on the device as its seed. Finishing it on consecutive days builds a streak. A game counts for the day it began, even when it ends after midnight. A challenge counts only on its own day.

## 4. Controls

| | Touch | Mouse | Keyboard |
|---|---|---|---|
| Move | Drag sideways | Move over the board | ← → or A D |
| Down | Drag down | | ↓ or S |
| Rotate | Tap the right or left half | Right-click, wheel | ↑ X W, and Z Ctrl |
| Drop | Flick down | Click | Space |
| Hold | Swipe up, or tap Hold | Click Hold | C or Shift |
| Pause | Button | Button | P or Esc |

- **Touch buttons** under or beside the board are on by default on touch screens. Gestures work with or without them.
- A finger still pulling down when a piece lands doesn't push the next one.
- Mouse aiming stops as soon as a key is used, so a nudged mouse never spoils a keyboard game.
- How soon a held key repeats has three settings.

## 5. Screens

- **Menu:** pick a mode, then Play. Behind the fire door the computer plays the chosen mode, so it shows what it's like. Only that one: eight at once would be tiny, restless and hard on the battery. It stops behind a dialog, after 45 seconds without a touch, and with reduced motion. A game left halfway is saved after pausing or leaving, and offered as Continue.
- **Playing:** Hold, the numbers that matter in this mode, the board, Next. They sit beside the board or above it, whichever leaves room for bigger tiles.
- **Pause:** when asked, and when the page is hidden. Not on `blur`, which also fires for a select or the developer tools. Resuming counts down from three.
- **Result:** the number that counts, how it compares, achievements earned, and Challenge a friend.
- **Records, Achievements, Settings, How to play, About.** How to play also opens by itself before the first game.
- Back on Android pauses, resumes, closes a dialog or returns to the menu, whichever fits.

The name is Romanian for the glazed tiles of old stoves (properly *teracotă*), and stays the same in both languages.

English and Romanian. Light, dark and automatic themes.

## 6. Achievements and tile styles

28 achievements, from clearing a first line to a Sprint in under a minute. They're listed with their conditions in `js/awards.js`, and checked each time a piece locks, so they show up in the moment they're earned.

Their number unlocks tile styles: Painted at 4 (cream slip and brushwork, in the spirit of Horezu pottery), Raw clay at 8, Lustre at 13 (metallic glazes and gold lines, after Timișoara's Secession façades) and Mended at 20 (broken, and repaired with gold). Styles change nothing but looks.

## 7. Look, motion and sound

The screen is an old tiled stove, and the game is played behind its fire door.

- **Pieces** are moulded clay under a thick glaze, in the colours of old stoves: copper green, cobalt, honey, cream, turquoise, oxblood and aubergine. The palette and the title stay away from the bright rainbow of other falling-block games on purpose.
- **Motifs:** wheat, heart, sun, rosette, spiral, tulip and diamond, one per kind, so nothing depends on colour alone. They're the same in every style.
- **Rubble** is dull broken pottery. A **spark** is a live coal burning through its tile.
- **The wall** is bare terracotta on level 1 and takes a new glaze with each level. The light theme has a pale wall. Inside the stove it's dark in both.
- **Modes** on the menu are bare clay tiles, and the chosen one is glazed. When a game is lost, the glaze goes from the board.
- Everything is painted in code by `js/clay.js`, once per size. No pictures are loaded.

- **Motion follows the rules and never delays them.** The next piece is already falling while the cleared row shatters. Rows above hang for a tenth of a second, then drop. Only Cascade waits, because there the fall decides what clears next.
- Cleared rows break into sherds, with embers rising from them.
- Dropping leaves a streak and nudges the board. Four lines, sparks and spins add rings and a bigger push.
- What happened is called out over the board: Double, Quad, Spin, Combo, Back to back, Chain, Level.
- The top of the board glows red when the stack is within five rows of it.
- **Reduced motion** keeps the flashes and the words, and leaves out shaking, flying and sliding.
- All sound is made in the browser: clay knocks and ceramic clinks. Music plays only during a game, gets faster with the level and fuller from level 6. Zen has its own slower, thinner version.

## 8. Code

| File | What's in it |
|---|---|
| `js/rules.js` | The whole game, without screen, clock or `Math.random()` |
| `js/session.js` | The loop: input, time, drawing |
| `js/input.js` | Touch, mouse and keys, turned into the same few actions |
| `js/bot.js`, `js/preview.js` | A computer player, and the menu's preview that uses it |
| `js/view.js`, `js/tiles.js`, `js/clay.js` | The canvas, one tile of each kind and style, and how clay and glaze are painted |
| `js/effects.js`, `js/backdrop.js`, `js/title.js` | What flies and flashes, the wall behind, the name on the menu |
| `js/records.js` | Best results and totals |
| `js/awards.js`, `js/challenge.js` | Achievements and unlocks, challenge links |
| `js/main.js`, `js/dom.js` | Screens and dialogs |
| `js/text.js`, `js/text/` | All wording |
| `js/audio.js`, `js/phone.js`, `js/navigation.js`, `js/updates.js`, `sw.js` | Sound, screen lock, Back, updates and offline |

- The rules change the state they're given, and list what happened in `state.events`. The view and the sounds only react to those.
- The state is plain data, so a saved game is the state as JSON. `restore()` checks it as if a stranger wrote it.
- The game was first published as Tetris. `bringAlong()` in `js/settings.js` moves what players saved under that name.
- One canvas covers the screen. The page's own elements say where the board, Hold and Next go, so layout stays in CSS.
- Three random streams (pieces, sparks, rubble) come from one seed, so how someone plays never changes which pieces they get.

## 9. Tests

- `npm test`: the rules, records, achievements, links, languages and the release itself. The computer player plays whole games in every mode, and each state along the way has to survive being saved.
- `npm run test:browser`: the real page at ten sizes, from 320 x 568 to 2560 x 1080, in both languages: nothing cut off, covered or under 44 px. Also real touches, mouse, Back, a resumed game, a copied challenge and playing offline.
- Both run on every push. `main` is published only if they pass.
- Not covered: how it sounds, vibration, the screen lock and installing need a real phone.
