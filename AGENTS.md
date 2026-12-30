# Working on Paseo Games

A Paseo plugin that draws your workspaces and agents as a pixel game. It runs on Paseo 0.22.4 or later and uses the official plugin SDK (`@getpaseo/plugin`).

## Where things are

| Folder | What it holds |
| --- | --- |
| `client/core/game.ts` | The `Game` interface: everything a game brings. Start here. |
| `client/core/world/` | From Paseo's workspaces and agents to the `Place` and `Worker` a game draws. No React where it can be avoided. |
| `client/core/screens/` | The map, the desk, the hall of archived workspaces (`hall.tsx`), the sidebar rows, the strip beside a workspace's tabs. |
| `client/core/chat/` | The steps and the receipt under a chat, and the sounds for finished, failed and waiting agents. |
| `client/core/daily/` | Scheduled tasks (pots and television) above the map, and the daily page. |
| `client/core/skin/` | The style sheet and the shared icons, as plain functions that return CSS. |
| `client/core/skin/brands/` | The marks of model makers, hosts and coding agents, 16 by 16 pixels, as rows of letters. |
| `client/core/web/` | The only code that may touch the browser (`document`, `window`, canvas, `localStorage`). |
| `client/games/<id>/` | One game: looks, words, icons, sprites, and the scene, one file per thing it paints. |
| `client/games.ts` | The list of games. |
| `server/`, `shared/` | The daemon side, and what both sides use: the RPC contracts and a few plain functions. |
| `scripts/` | `preview.ts` paints every scene to PNG files; `icon.ts` paints the plugin's icon; `prove.py` proves that the layouts fit. |
| `assets/` | The icon and the screenshots that `paseo-plugin.json` lists. The pixel font is in `server/fonts/`. |
| `test/` | `games.test.ts` checks every listed game against the same rules; `properties.test.ts` checks what must hold for whatever Paseo hands over. |

Dependencies point one way: games know the core, the core never names a game.

## Rules

- Everything is derived from what Paseo already knows. Do not store what can be read; the daily counts are the one exception, because Paseo does not keep them.
- Do not invent loading states, retry buttons, confirmations or explanations that nobody asked for. When a value cannot be read, leave its mark out.
- States use Paseo's own words: needs input, failed, working, waiting, ready to review, done.
- Every text the reader sees is in `en` and `zh`, through `defineTranslations`. `test/games.test.ts` compares the keys.
- Client code runs on phones too: React Native primitives, no HTML elements, no browser objects outside `client/core/web/`, no `class`. Import only `react`, `react-native`, `zod`, `@tanstack/react-query`, `@getpaseo/plugin`, `/client` and `/client/ui`.
- Pictures are painted on whole pixels. Never rotate, skew or scale a drawing by a fraction; draw another frame instead.
- Page elements move by `transform` with `steps()` only. Canvases move through `client/core/web/clock.ts`, which stops in a hidden page and for readers who ask for less motion. Phones have no canvas: `Picture` shows them the first tick as a PNG (`client/core/picture/png.ts`), one picture at a time, so painting one must stay quick.
- Icons that can stand side by side need drawings of their own, even when they are close in meaning: a mark or another colour on the same drawing is enough (`client/core/skin/icon-variants.ts`).
- To add a maker's mark, put an entry with its `names` and `rows` into a file of `client/core/skin/brands/`; `k` and `K` are the outline and the ink that turn with day and night, other letters are listed in `inks`. If Paseo draws that mark itself, `drawn` says how to recognise its drawing. `test/brands.test.ts` checks that it can be read on every ground, looks like no other, and that its names find it alone.
- Paseo draws a provider that extends another with the icon of the one it extends. A place that tells which provider, agent, profile or task it belongs to says whose mark it wears by setting `--games-mark` in `client/core/skin/brand-css.ts`; the icon inside inherits it. Where the page leaves two makers possible, set nothing, and Paseo's icon stays. Do not guess.
- Paseo fades text out into the colour it gave a place itself (a folded message, the close button of a tab). A rule that lays another background there sets that fade too, with `fades` in `client/core/skin/skin-css.ts`.
- Live events alone do not tell what began before the reader came. Subscribe, then read once, and again after a reconnect, and put what happens in the meantime on top of the answer (`client/core/world/meanwhile.ts`). `test/following.test.ts` lets news and answers cross in every order.
- A new fact about a workspace goes into `Place` or `Worker`, and every game must show it. `test/games.test.ts` paints each one.
- A game is one theme. A plugin cannot pick a theme for the reader, so mode, time and season are settings of the plugin that give the same theme other colours and pictures.
- With the plugin on several connected hosts, the page runs one copy per host. Whatever happens once per page, such as the style sheet or a sound, is done by the first copy to sign up (`client/core/web/`).
- Time and season come in as arguments, from the reader's settings (`useTime`, `useSeason`). A season changes the land; people, plants and every mark of a state look the same in all four.
- The reader has a figure of their own in the strip. It says nothing about an agent, so it must not be taken for one, nor stand before anything that does; where there is no room, it stays away.
- Clicking that figure starts the game's `Pastime`, which takes the strip over. It ends as soon as an agent wants the reader (`callsReader` in `client/core/world/workspaces.ts`), it never takes the focus from what they are writing, and what they win is not kept. It may move by itself, but only by the seconds and the seed it is given.
- Same place, same picture: use `dice(seed)`, never `Math.random()` or the clock. If `scene.moves(place)` is false, the picture must not depend on `tick`.
- `:has()` in the style sheet takes only elements named by a test id, a role, a class or an attribute. A test checks this.
- Do not read a project's files, prompts or replies for a picture, and send nothing anywhere. The box a farmhand speaks in shows the beginning of its last reply as text, read when the pointer rests there and kept nowhere.
- All art is painted in code and all sounds are made for this project; there are no picture files to load. Do not copy any from an existing game.

## Code

- TypeScript, two spaces, double quotes, semicolons. Short functions, few layers, no option nobody uses.
- Comments say what the code cannot: why, and what would go wrong otherwise. One line where one line does.
- Names: a workspace is a `Place`, an agent there is a `Worker` (a `Hand` with its address), an agent's kind of work is an `Action`.

## Checking

```bash
npm run check    # types and tests
npm run icon     # after changing scripts/icon.ts
npm run preview  # paints every state into preview/, to look at after changing a drawing
npm run prove    # after changing how plots, cabinets or the strip are laid out; needs uv
```

To see it: `paseo plugin install /absolute/path/to/paseo-games`, then `paseo plugin reload paseo-games` after each change, pick the game in Settings → Appearance, and its mode, time and season in the plugin's settings.
