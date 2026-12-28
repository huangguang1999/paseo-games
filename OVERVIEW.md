Paseo Games turns your workspaces and agents into a pixel game. The first game is a farm: every workspace is a plot of land, every agent is a farmhand, and work that is waiting for you is a field ready to harvest.

## What you see

- **World map**: all your hosts, projects and workspaces as farms. A farm shows whether its agents are working, stuck, waiting for you or done, and how long finished work has been waiting: the weeds grow. Workspaces that an agent started stand beside the one they came from, joined by a path.
- **A strip beside the tabs**: the farm of the workspace in front, with who is doing what, how much context each agent has left, and what is still running after a turn. Click a farmhand to open that agent.
- **Harvest desk**: finished work in one list, with its changes and the last reply. Open it, mark it read, or archive it.
- **In a chat**: the tools of the current turn as a row of steps, and a receipt when the turn ends.
- **Morning television and greenhouse pots**: what your scheduled tasks brought in, and when they run next.
- **Daily shipments**: turns, changed lines, output tokens and archived workspaces for each day.
- Pixel icons, frames and marks across Paseo.

## Looks

Pick **Pixel farm** in Settings → Appearance. The mode, day or night, and the interface font (pixel or system) are in the plugin's own settings; each device keeps its own.

| Mode | What it changes |
| --- | --- |
| Lite | Light background, Paseo's own font, hardly any movement |
| Standard | Wooden frames, pixel font unless you pick the system font, moving pictures |
| Full | Standard, with more movement |

Under any other theme Paseo looks as it always does. The map, the desk and the daily page stay available from the sidebar and the Command Center.

## Requirements

Paseo 0.22.4 or later on the host and in the app. It is made for the desktop app and the browser. No account, token or other tool is needed.

With several hosts, install the same version on each one.

## Data

Everything drawn comes from what Paseo already knows. The plugin sends nothing to any service and does not add prompts or tools to your agents. It writes one file of its own, `plugin-data/paseo-games/ledger.json` in the Paseo home, with counts per day: turns (also per provider), changed lines, output tokens, new agents and archived workspaces. It holds no messages, file names or code.

The plugin SDK has no call for scheduled tasks or for marking work as read. For these two the plugin opens a short connection to the same Paseo daemon on the same machine, with the daemon's own client, and closes it afterwards.

Sounds for finished, failed and waiting agents are off until you turn them on in the plugin's settings.

## Limits

- On phones the map, the harvest desk and the daily page work, with their pixel icons and with pictures that stand still. Paseo's own icons and shapes stay as they are there: the phone app gives plugins no way to change them. Appearance lists the colours of standard mode there, by day and by night.
- Paseo takes the colours from the host you picked **Pixel farm** on. While that host is offline, a new mode or time is saved, but the look changes only when the host is back or when you remove it from Paseo.
- The daily page counts from the day you install the plugin, and only for the host it is on.
- Archiving from the harvest desk takes one click. If a workspace holds work that would be lost, the desk lists it and waits for your decision.
- A few of Paseo's own marks can only be redrawn through its page structure, so a new Paseo version may show some of its original icons until the plugin is updated.
