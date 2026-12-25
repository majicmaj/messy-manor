# Messy Manor

A social deduction game for 4 to 12 people in a cluttered manor house. The guests tidy up. One or two of them are murderers.

The rules, bots, server and drawing are written in [Blood](https://blood-lang.org) 0.0.22. The browser shell is TypeScript.

## Play

```sh
pnpm install
pnpm dev
```

Open http://localhost:8080. Choose "Play with bots" for a local game, or share a room link to play together. Bots fill the empty seats.

| Key            | Action                                                 |
| -------------- | ------------------------------------------------------ |
| WASD or arrows | Walk, or walk away from a chore                        |
| E or Space     | Use, start a chore, ring the bell, slip behind a panel |
| M              | Open or close the map                                  |
| R              | Report a body                                          |
| Q              | Strike (murderer)                                      |
| F              | Cut the lights (murderer)                              |
| G              | Start a kitchen fire (murderer)                        |
| C              | Crawl to the next panel (murderer, while hidden)       |

Play chores with the mouse or a finger. On a phone, drag anywhere to walk and tap the buttons.

### Setup

On a Mac:

```sh
curl -fsSL https://github.com/anomalyco/blood/raw/v0.0.22/tools/install/install.sh | sh -s -- --version 0.0.22
brew install llvm lld node pnpm
```

On Linux, install Clang 19 or later with lld, then set `BLOOD_CC` and `BLOOD_WASM_LD` to `clang` and `wasm-ld`. Node must be 24.2 or later.

## How an evening goes

- **Guests** win when every chore is done or every murderer is banished.
- **Murderers** win when they equal the guests in number, or when the fire burns the manor down.
- **Chores** are short mini-games. They cover much of the screen, so somebody can creep up on you.
- **The fireplace is an alibi.** Only a real guest can light it, and anyone who sees the glow knows that.
- **Cut lights** shrinks what the guests can see until somebody mends the fuse box.
- **A kitchen fire** spreads to the Foyer after 30 seconds. After 30 more it is over. Somebody must beat out each fire.
- **Loose panels** form one loop through the house. A murderer behind a panel is hidden but cannot strike.
- **Meetings** show where and when you last saw each person. Only your own sightings appear.
- **The house grows with the party,** from 6 rooms to 14, so everyone has about the same space. Each size always gets the same plan.

## Commands

| Command                       | Purpose                                                                            |
| ----------------------------- | ---------------------------------------------------------------------------------- |
| `pnpm dev`                    | Build and serve the game. `PORT` changes the port.                                 |
| `pnpm check`                  | Run everything CI runs. Add `style`, `rules`, `balance` or `play` to run one part. |
| `pnpm format`                 | Format TypeScript, CSS and Markdown                                                |
| `pnpm stage SCENE [TICKS]`    | Draw a scene as text in the terminal                                               |
| `pnpm stage tournament 500 8` | Play 500 evenings with 8 bots and print the balance                                |
| `pnpm shoot desktop roaming`  | Save a screenshot of a scene to `build/shots`                                      |
| `pnpm measure`                | Measure load time, frame cost and server cost                                      |

## Scenes

A scene is a match frozen at a useful moment. Open one with `http://localhost:8080/?scene=corpse`.

Compose new ones in `game/table/gallery.blood`:

```
"corpse" => .Some(calm.stand_off(YOU, .Sink, 2, 0).stand(3, .Sink).kill(3)),
```

Every chore has a scene named after its fixture, such as `?scene=FishTank`. Repairs are `fuse` and `flames`.

The same scenes serve the browser, the terminal, the screenshots and the tests.

## Layout

| Folder           | Contents                                                                  |
| ---------------- | ------------------------------------------------------------------------- |
| `game/house`     | Floor plans, rooms, walking, line of sight, routes                        |
| `game/mystery`   | Chores, murder, sabotage, meetings, winning, and what each player may see |
| `game/table`     | Seats, orders, reports, bots, scenes                                      |
| `game/easel`     | Strokes, colours and canvases                                             |
| `game/pastimes`  | The mini-games: rules, layouts and shapes                                 |
| `game/parlour`   | Prediction, drawing, the map, the notebook, heads-up text                 |
| `game/telegraph` | WebSocket messages                                                        |
| `apps/server`    | Web server and rooms                                                      |
| `apps/browser`   | The WebAssembly module that the page loads                                |
| `apps/stage`     | The terminal stage                                                        |
| `web`            | Page, input, WebGL and styles                                             |
| `tools`, `tests` | Build, checks and browser tests                                           |

Packages under `game` hold no capabilities, so they cannot reach the network, files or clock. The check enforces this.

## Where to change things

- **Balance:** `game/mystery/tuning.blood`, with one row for each party size
- **Floor plans:** `game/house/plan.blood`, with one line for each party size and one letter for each room
- **Furniture:** `game/house/fixtures.blood`
- **Chores:** a row in `STEPS` in `game/mystery/errands.blood`, plus a row in `game/pastimes/plans.blood`
- **Mini-game art:** `game/pastimes/shapes.blood`, a table of rounded shapes for each object
- **Colours in the house:** `game/parlour/theme.blood`
- **Colours and type in the interface:** the variables at the top of `web/base.css`
- **Shapes:** `game/parlour/painter.blood` and `backdrop.blood`

## Limits

The limits live in `tools/quality/limits.mjs` and apply to Blood, TypeScript and the tools.

| Limit                 | Value             |
| --------------------- | ----------------- |
| File length           | 200 lines         |
| Function length       | 40 lines          |
| Nesting               | 3 levels          |
| Cyclomatic complexity | 10                |
| Cognitive complexity  | 10                |
| Parameters            | 6                 |
| Line width            | 120               |
| Comments              | none              |
| Download              | 100 KB compressed |
| CI job                | 1 minute          |
