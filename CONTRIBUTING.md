# Contributing

Thanks for playing along. New games, new drawings and fixes are all welcome.

## Set up

You need Node 22 and Paseo 0.22.4 or later. Clone the repository, and remove a copy you installed from Git first, since both use the same plugin ID.

```bash
npm install
npm run check
paseo plugin install /absolute/path/to/paseo-games
```

After a change, run `paseo plugin reload paseo-games`, then pick the game in Settings → Appearance, and its mode, time and season in the plugin's settings.

`AGENTS.md` says where things are and which rules the code keeps. It is written for people and for coding agents alike.

## Add a game

The core reads your workspaces and agents and lays out the pages. A game only says how things look.

1. Copy `client/games/farm/` to `client/games/<your game>/`.
2. Give it its own `id`, looks, words, icons, working mark and scene (its places, its strip and the backdrop of the New workspace page). `client/core/game.ts` explains each field. No two looks may share a panel colour, since the page is recognised by it.
3. Add it to `client/games.ts`.
4. Run `npm run check`. `test/games.test.ts` holds every listed game to the same rules: readable text, the same words in English and Chinese, drawings that stay inside their frame and stand still when they should.

## Drawings

- Draw your own. Do not trace, copy or closely imitate the art, characters, names, fonts or sounds of an existing game.
- Whole pixels only. To turn or bend something, draw another frame.
- Paint in code, as `client/games/farm/scene/` does. Picture files, and pictures traced from the output of an image model, stay out: their origin and license are hard to check.

## Send a change

- Keep a pull request to one thing, and add a screenshot in a day look and a night look when it changes what people see.
- `npm run check` must pass.
- Contributions are under the MIT license.
