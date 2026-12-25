# Working on Messy Manor

- Run `pnpm check` before you finish. Run `pnpm check rules` while you work on Blood code.
- Say it with a picture. Room names on the open map are the only words drawn in the house. The page uses one word at most. Guest names show only in the lobby.
- Give a thick outline only to things the player can use now.
- Keep the house quiet. The backdrop is muted in `web/src/renderer.ts`, and only people and usable things get full colour. People get a white rim and one colour from head to hat. Usable things get a gold rim.
- Make every mini-game work with a thumb. Things move with the finger from wherever it lands, targets are forgiving, and the hand shows the first move.
- Set every mini-game in its room. Its backdrop and props are rows in `game/pastimes/settings.blood`. Finished things sparkle and stay in sight for a moment before the board closes.
- Write no comments. Rename or split until the code explains itself.
- Never raise a limit in `tools/quality/limits.mjs` to make a change pass.
- Put rules in `game`. Keep `web` to input, WebGL and DOM.
- Give players only what `Match.view_for` returns. Bots read the same view.
- Keep positions in whole numbers so every machine agrees.
- Put new numbers for balance in `game/mystery/tuning.blood`, then run `pnpm run stage tournament 500 8`.
- Add a scene to `game/table/gallery.blood` for each new situation, then look at it with `pnpm shoot`.
- To add a chore, add a fixture, a `STEPS` row and a `BOARD_PLANS` row. Prefer an existing `Rule`.
- The browser plays the mini-game and the table checks place and time. Never let a mini-game decide anything else.
- Pushing `main` deploys. Never add GitHub Actions or skip the hook. Keep the whole check under 30 seconds.
- When a `Deed` changes, change `apps/browser/exports.blood` and `web/src/manor.ts` together.
- Look up Blood syntax with `blood guide <topic>`. It is pre-alpha and changes often.
