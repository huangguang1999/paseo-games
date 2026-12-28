# Paseo Games

[中文](README.zh-CN.md)

Pixel games drawn from your [Paseo](https://paseo.sh) workspaces and agents. The first one is a farm: a project is a piece of land, a workspace a field on it, an agent a plant with its farmhand, and finished work waits in the field until you harvest it.

![The world map: every workspace is a field, every agent a plant](assets/screenshots/map.png)

[OVERVIEW.md](OVERVIEW.md) shows what is in it, which data it reads and what its limits are.

## Install

You need Paseo 0.22.4 or later.

```bash
paseo plugin install git:huangguang1999/paseo-games
```

Pick **Pixel farm** in Settings → Appearance. How much changes (Lite, Standard or Full), day or night, the season, and the interface font are in Settings → Plugins → Paseo Games. With several hosts, install it on each one.

Plugins are trusted code: they run on your machine without a sandbox. Read the source first, as you would with any plugin.

## Beside better-paseo

The two work together. Paseo Games draws the farm and Paseo's icons; [better-paseo](https://github.com/RoundRedDot/better-paseo) adds its timeline, task board and translation. Neither needs the other.

## Make a game

The core reads your workspaces and agents and lays out the pages. A game only says how things look: colours, words, icons and a handful of paint functions. [CONTRIBUTING.md](CONTRIBUTING.md) walks through adding one, and [AGENTS.md](AGENTS.md) explains the code to people and coding agents alike.

## License

MIT; see [LICENSE](LICENSE) and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). This project is not connected to any existing game. All pictures and sounds were made for it.
