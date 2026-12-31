# Messy Manor

A social deduction game for 4 to 12 people in a cluttered manor house. The guests tidy up. One or two of them are murderers.

**Play at https://messymanor.hobbyhood.app**

The rules, bots and drawing are written in [Blood](https://blood-lang.org) 0.0.22 and run as WebAssembly in the browser and on Cloudflare. The page and the room host are thin TypeScript shells.

## Play without a server

- **On a phone or computer that has opened the site once,** it opens again with no connection. Solo works, sounds and all. **Host** and codes need a connection, and **Nearby** does not.
- **With friends on a hotspot or any Wi-Fi, no internet needed:** everybody opens the site once while online. Later, one phone shares its hotspot and the others join it. The host taps **Nearby**, **Host**, then the envelope, which shows a code. Each friend taps **Nearby**, **Join** and points their camera at it. Their phone answers with a code of its own, and the host points their camera at that. Then the next friend scans the new code. The host keeps the game open on their phone, because it runs the evening. If somebody drops out, an envelope appears so the host can let them back in to the same seat.
- **From one file:** download https://messymanor.hobbyhood.app/messy-manor and open it in a browser on a computer. It holds the whole game and never touches the network. `pnpm build` writes it to `dist/site/messy-manor.html`.

## Play

- **Host a game with friends** gives you a link, such as `messymanor.hobbyhood.app/ABCD`. Up to 12 people can join, and the lobby shows every free place. Friends who open the link join straight away. If an evening is underway and no bot can give up a seat, they wait at the door and come in when it ends.
- **Add bots or play without them.** A new room has 3 bots. Use the − and + beside the robot to choose from none to 11. Friends join alongside the bots. A game needs 4 players, so an empty seat waits for a friend or a bot.
- **A friend who arrives late** takes over from a bot.
- **Only the host can start.** The host is whoever opened the room. If they are gone for two minutes, the next guest takes over.
- **Names** show under each hat in the lobby. Set yours on the menu, or tap your own portrait. Bots have a robot badge instead.
- **If you drop out,** the page reconnects by itself. If you closed it, open the link or the site again in the same browser. A bot covers for you meanwhile.
- **If everybody leaves,** the evening pauses. The room is kept for 12 hours.

To run it on your own machine:

```sh
pnpm install
pnpm dev
```

Open http://localhost:8080. One browser holds one seat, so use a private window to play a second guest.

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
| H              | Wail (ghost)                                           |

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
- **Doors** slam shut at once but take a second and a half to creak open, and you must stand beside one to work it. Close one behind you to slow whoever is chasing you. Nobody can see or strike through a closed door.
- **Lamps** start dark in every room except the Foyer. Guests see about half as far in a dark room, and cannot see far into one. Anybody can switch a lamp on or off. Murderers see just as well in the dark.
- **Thick outlines** mark the things you can use now. Everything else has a thin outline and muted colours.
- **Cut lights** shrinks what the guests can see until somebody mends the fuse box.
- **A kitchen fire** spreads to the Foyer after 30 seconds. After 30 more it is over. Somebody must beat out each fire.
- **Loose panels** form one loop through the house. A murderer behind a panel is hidden but cannot strike.
- **Chores are shared out** so that one guest mows, one vacuums, few guests hold any other chore together and nobody starts on the same one, which splits the party up.
- **The house grows** one wing at a time from 4 guests to 12, always on the same floor plan, with long corridors, blind alleys and rooms with a single door.
- **Murderous bots** work through a chore list of their own and spend as long on each chore as a guest would. Their chores never fill the bar.
- **A murder** plays a two-second scene for the victim, who learns who did it. Anybody who sees it gets a burst and a flying hat. Nobody else is told.
- **Votes** take one tap and can be changed until the meeting closes, four seconds after the last person votes.
- **Meetings** show where and when you last saw each person. Only your own sightings appear. Once voting ends, everyone sees who voted for whom.
- **Ghosts** see everything, including who holds the mallet, and drift through walls a quarter faster than anyone walks. Only other ghosts can see them. They finish their chores, mend the fuse and beat out fires. They can also work doors and lamps, even from inside a wall, to get in the way of a murderer, but must rest 6 seconds after each. They cannot ring the bell. Their **wail** scares everybody nearby, murderers too: for two and a half seconds the living drop what they are doing and run away half as fast again as they can walk. A ghost can wail once in twice the time a murderer waits between kills.
- **The lawn** runs along the back of the house, with doors from the bottom row of rooms. It is open, so people can see you from afar.
- **The house grows with the party,** from 6 rooms to 14, so everyone has about the same space. Each size always gets the same plan.

## Commands

| Command                           | Purpose                                                                         |
| --------------------------------- | ------------------------------------------------------------------------------- |
| `pnpm dev`                        | Build and serve the game. `PORT` changes the port.                              |
| `pnpm ship`                       | Check the current commit and put it live                                        |
| `pnpm check`                      | Run every check. Add `style`, `rules`, `balance` or `play` for one part.        |
| `pnpm format`                     | Format TypeScript, CSS and Markdown                                             |
| `pnpm run stage SCENE [TICKS]`    | Draw a scene as text in the terminal                                            |
| `pnpm run stage tournament 500 8` | Play 500 evenings with 8 bots and print the balance                             |
| `pnpm shoot desktop roaming`      | Save a screenshot of a scene to `build/shots`                                   |
| `pnpm film phone ambush@0.4`      | Save a cutscene as a strip of frames to `build/film`. The number picks the luck |
| `pnpm measure`                    | Measure load time, frame cost and room cost                                     |

## Going live

Pushing `main` puts it live. The `pre-push` hook runs `pnpm check`, deploys to Cloudflare, then lets the push through. A failed check stops both. There is no hosted CI.

`pnpm install` sets up the hook. Log in once with `pnpm wrangler login`. A push from a computer without the hook, or an edit on GitHub, does not deploy.

The game file is named after its contents, so a page can never load the wrong one. If the right one is not there yet, the page reloads until it is.

Deploying reconnects everybody. Rooms are saved every two seconds, so evenings carry on. If a change alters the shape of `Keepsake` or anything inside it, open rooms start again in the lobby.

## Scenes

A scene is a match frozen at a useful moment. Open one with `http://localhost:8080/?scene=corpse`.

Compose new ones in `game/table/gallery.blood`:

```
"corpse" => .Some(calm.stand_off(YOU, .Sink, 2, 0).stand(3, .Sink).kill(3)),
```

Every chore has a scene named after its fixture, such as `?scene=FishTank`. Repairs are `fuse` and `flames`.

The same scenes serve the browser, the terminal, the screenshots and the tests.

## Layout

| Folder           | Contents                                                                                        |
| ---------------- | ----------------------------------------------------------------------------------------------- |
| `game/house`     | Floor plans, rooms, walking, line of sight, routes                                              |
| `game/mystery`   | Chores, murder, sabotage, meetings, winning, and what each player may see                       |
| `game/table`     | Seats, orders, reports, bots, scenes                                                            |
| `game/easel`     | Strokes, colours and canvases                                                                   |
| `game/pastimes`  | The mini-games: rules, layouts and shapes                                                       |
| `game/parlour`   | Prediction, drawing, the map, the notebook, heads-up text                                       |
| `apps/room`      | The WebAssembly module that hosts one room                                                      |
| `offline`        | The service worker that keeps the last edition for play without a connection                    |
| `host`           | The Cloudflare Worker, with one Durable Object for each room                                    |
| `shared`         | What the page and the host agree on, and the round table that both a server and a phone can run |
| `apps/browser`   | The WebAssembly module that the page loads                                                      |
| `apps/stage`     | The terminal stage                                                                              |
| `web`            | Page, input, WebGL and styles                                                                   |
| `tools`, `tests` | Build, checks and browser tests                                                                 |

Packages under `game` hold no capabilities, so they cannot reach the network, files or clock. The check enforces this.

## Where to change things

- **Balance:** `game/mystery/tuning.blood`, with one row for each party size
- **Floor plans:** `game/house/plan.blood`, with one line for each party size and one letter for each room
- **Where usable things stand:** `game/house/fixtures.blood`, measured from a side wall or the middle of the room (`perches.blood`), so a row works in a room of any width
- **Chores:** a row in `STEPS` in `game/mystery/errands.blood`, plus a row in `game/pastimes/plans.blood`
- **The comic style itself:** `web/src/stroke-shaders.ts`. It draws the ink outlines, shading, wood, marble, carpet and wallpaper on the GPU, so new art is only a few numbers and nothing is downloaded as a picture
- **Icons and portraits in the interface:** `game/parlour/pictures.blood`, drawn once at the start from the same art
- **The hand that shows how a mini-game works:** `game/pastimes/coaching.blood`
- **Mini-game art:** `game/pastimes/shapes.blood`, a table of rounded shapes for each object. `fittings.blood` holds the furniture and `costumes.blood` the people and their hats. Their eyes are in `faces.blood`, and their noses, mouths and moustaches in `muzzles.blood`
- **Cutscenes:** `web/src/theatre`, one file for each. `programme.ts` decides which one plays, `stage.ts` puts characters and props on the screen, `timing.ts` holds the easing. Words over them are in `captions.ts`
- **How people walk:** `game/parlour/gaits.blood`. Falling is in `falls.blood` beside it
- **Doors, lamps and dark rooms:** `game/parlour/doorways.blood` and `household.blood`. Their rules are in `game/mystery/household.blood`
- **Floors, rugs and colours in the house:** `game/parlour/theme.blood`, with one row for each room
- **Chores done on foot:** mowing and vacuuming are rows in `game/house/trails.blood`. Everybody can see who is pushing the mower
- **What stands behind a mini-game:** `game/pastimes/settings.blood`, one wall and surface for each chore plus a list of props. `props.blood` holds the shapes
- **What the pictures on the wall show:** `game/pastimes/photos.blood`, a few rows for each pose. The guests in them come from the evening being played
- **What each chore looks like in the house:** `game/parlour/furniture.blood`, arranged from the same art as the mini-games
- **Beds, sofas, plants and other ornaments:** `game/parlour/ornaments.blood`, with one row for each piece, placed the same way. Their shapes are in `game/pastimes/furnishings.blood`
- **Wails:** `game/mystery/haunting.blood` holds the rules, `game/house/fleeing.blood` picks where people run, and `game/parlour/wailing.blood` draws the ghost
- **Colours and type in the interface:** the variables at the top of `web/base.css`
- **Walls and windows:** `game/parlour/masonry.blood`
- **People and what is drawn when:** `game/parlour/cast.blood`, `painter.blood` and `backdrop.blood`

## Limits

The limits live in `tools/quality/limits.mjs` and apply to Blood, TypeScript and the tools.

| Limit                 | Value                |
| --------------------- | -------------------- |
| File length           | 200 lines            |
| Function length       | 40 lines             |
| Nesting               | 3 levels             |
| Cyclomatic complexity | 10                   |
| Cognitive complexity  | 10                   |
| Parameters            | 6                    |
| Line width            | 120                  |
| Comments              | none                 |
| Download              | 100 KB compressed    |
| Whole check           | 30 seconds (warning) |
