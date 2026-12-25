# Messy Manor

A social deduction game in a cluttered manor house. Seven guests tidy up. One of them is a murderer.

The rules, bots, server and drawing are written in [Blood](https://blood-lang.org) 0.0.22. The browser shell is TypeScript.

## Play

```sh
pnpm install
pnpm dev
```

Open http://localhost:8080. Choose "Play with bots" for a local game, or share a room link to play together. Bots fill the empty seats.

| Key            | Action                                            |
| -------------- | ------------------------------------------------- |
| WASD or arrows | Walk                                              |
| E or Space     | Use, start a chore, ring the bell, take a passage |
| R              | Report a body                                     |
| 1, 2, 3        | Answer a puzzle                                   |
| Q              | Strike (murderer)                                 |
| F              | Cut the lights (murderer)                         |

On a phone, drag anywhere to walk and tap the buttons.

### Setup

On a Mac:

```sh
curl -fsSL https://github.com/anomalyco/blood/raw/v0.0.22/tools/install/install.sh | sh -s -- --version 0.0.22
brew install llvm lld node pnpm
```

On Linux, install Clang 19 or later with lld, then set `BLOOD_CC` and `BLOOD_WASM_LD` to `clang` and `wasm-ld`. Node must be 24.2 or later.

## Commands

| Command                      | Purpose                                                                 |
| ---------------------------- | ----------------------------------------------------------------------- |
| `pnpm dev`                   | Build and serve the game. `PORT` changes the port.                      |
| `pnpm check`                 | Run everything CI runs. Add `style`, `rules` or `play` to run one part. |
| `pnpm format`                | Format TypeScript, CSS and Markdown                                     |
| `pnpm stage SCENE [TICKS]`   | Draw a scene as text in the terminal                                    |
| `pnpm stage tournament 500`  | Play 500 evenings with bots and print the balance                       |
| `pnpm shoot desktop roaming` | Save a screenshot of a scene to `build/shots`                           |
| `pnpm measure`               | Measure load time, frame cost and server cost                           |

## Scenes

A scene is a match frozen at a useful moment. Open one with `http://localhost:8080/?scene=corpse`.

Compose new ones in `game/table/gallery.blood`:

```
"corpse" => .Some(calm.stand_off(YOU, .Sink, 2, 0).stand(3, .Sink).kill(3)),
```

The same scenes serve the browser, the terminal, the screenshots and the tests.

## Layout

| Folder           | Contents                                                        |
| ---------------- | --------------------------------------------------------------- |
| `game/house`     | Floor plan, rooms, walking, line of sight, routes               |
| `game/mystery`   | Chores, murder, meetings, winning, and what each player may see |
| `game/table`     | Seats, orders, reports, bots, scenes                            |
| `game/parlour`   | Prediction, drawing, puzzles, heads-up text                     |
| `game/telegraph` | WebSocket messages                                              |
| `apps/server`    | Web server and rooms                                            |
| `apps/browser`   | The WebAssembly module that the page loads                      |
| `apps/stage`     | The terminal stage                                              |
| `web`            | Page, input, WebGL and styles                                   |
| `tools`, `tests` | Build, checks and browser tests                                 |

Packages under `game` hold no capabilities, so they cannot reach the network, files or clock. The check enforces this.

## Where to change things

- **Balance:** `game/mystery/tuning.blood`
- **Floor plan:** `game/house/plan.blood`, with furniture in `fixtures.blood`
- **Chores:** `game/mystery/errands.blood`, with puzzle text in `game/parlour/puzzles.blood`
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
