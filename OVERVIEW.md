Paseo Games turns your workspaces and agents into a pixel game. The first game is a farm: every project is a piece of land, every workspace a field on it, and every agent a plant with its own farmhand. Work that is waiting for you is a plant ready to harvest.

## What you see

- **World map**: all your hosts, projects and workspaces as one farm. A project with several workspaces has land of its own; projects with a single workspace share one. A workspace that an agent started stands beside the one it came from, joined by a boardwalk.
- **Plants**: each agent grows one of 24 plants, and keeps it. Out of 100 agents about 60 grow a common one such as a parsnip, 25 an uncommon one, 12 a rare one, and 3 one of the three that exist only here. A new agent is a sprout, one at work has buds, one waiting for your review is ripe, one you have looked at has only leaves, and one that failed is withered. The longer finished work waits, the more weeds there are.
- **A strip beside the tabs**: the field of the workspace in front, with who is doing what, how much context each agent has left, and what is still running after a turn. An agent's task list hangs on the notice board, messages that wait for the end of a turn lie in the mailbox, and an agent whose tools failed three times or more in a row works in a mine, with its latest error beside it. Rest the pointer on a farmhand to see how its last reply begins; click to open that agent. The one in the straw hat and the teal shirt is you: you walk in when you open a workspace from the map.
- **Fishing**: click your figure and the strip turns into a pond. Click again when the float goes under. The field comes back when an agent finishes or needs you, or when you click your figure once more.
- **Harvest desk**: finished work in one list, with its changes and the last reply. Open it, mark it read, or archive it.
- **In a chat**: the tools of the current turn as a row of steps, and a receipt when the turn ends.
- **Morning television and greenhouse pots**: what your scheduled tasks brought in, and when they run next.
- **Daily shipments**: turns, changed lines, output tokens and archived workspaces for each day.
- **Plant hall**: every archived workspace as a potted plant, in a cabinet for its project. The pot holds the rarest plant that grew there, and a number when there were several. Rest the pointer on one for its name; click to open the workspace, where Paseo offers to restore it. The button is on the map, beside the daily shipments.
- **Seasons**: spring blossom, autumn leaves and winter snow follow the month, or stay on the season you pick.
- Pixel icons, frames and marks across Paseo.
- **Makers' marks in pixels**: about 200 model makers, hosts and coding agents, from Claude, Codex and Gemini to Kimi, GLM and OpenRouter, in colours that can be read by day and by night. They take the place of the icons Paseo draws itself. A provider of yours that extends another one wears that one's icon in Paseo; here it gets the mark of the maker that its ID or its name says, wherever Paseo's page tells which provider, agent, profile or scheduled task a place belongs to: in the model picker, on tabs, on the model button, on agent profiles, in the provider settings, and in the lists of subagents, archived agents, scheduled tasks and sessions to import. An icon you set yourself stays as it is. Not on phones.

## Looks

Pick **Pixel farm** in Settings → Appearance. The mode, day or night (or by the clock), the season, the interface font (pixel or system) and whether you have a figure of your own are in the plugin's own settings; each device keeps its own.

| Mode | What it changes |
| --- | --- |
| Lite | Light background, Paseo's own font, hardly any movement |
| Standard | Wooden frames, pixel font unless you pick the system font, moving pictures |
| Full | Standard, with more movement |

Under any other theme Paseo looks as it always does. The map, the desk, the daily page and the plant hall stay available from the sidebar, the map and the Command Center.

## Requirements

Paseo 0.22.4 or later on the host and in the app. It is made for the desktop app and the browser. No account, token or other tool is needed.

With several hosts, install the same version on each one.

## Data

Everything drawn comes from what Paseo already knows. The plugin sends nothing to any service and does not add prompts or tools to your agents. It writes one file of its own, `plugin-data/paseo-games/ledger.json` in the Paseo home, with counts per day: turns (also per provider), changed lines, output tokens, new agents and archived workspaces. It holds no messages, file names or code.

The strip reads the chats of agents at work to know what they are doing, how far their task list is and which error came last, and it reads the last reply of the farmhand you rest the pointer on. It shows them and keeps none of it.

To give agent profiles, archived agents and scheduled tasks the right mark, the plugin reads the ID and the provider of each. For the profiles it asks Paseo for its settings and uses nothing else of the answer.

The plugin SDK has no call for scheduled tasks, for marking work as read or for listing what is archived. For these three the plugin opens a short connection to the same Paseo daemon on the same machine, with the daemon's own client, and closes it afterwards.

Sounds for finished, failed and waiting agents are off until you turn them on in the plugin's settings.

## Limits

- On phones the map, the harvest desk, the daily page and the plant hall work, with their pixel icons and with pictures that stand still. Paseo's own icons and shapes stay as they are there: the phone app gives plugins no way to change them. Appearance lists the colours of standard mode there, by day and by night.
- Paseo takes the colours from the host you picked **Pixel farm** on. While that host is offline, a new mode or time is saved, but the look changes only when the host is back or when you remove it from Paseo.
- There is no fishing on phones, and the plant hall shows no names there until you open a workspace. Fishing also needs your figure, so it is not there in lite mode, where the strip has no room for you, or while your device asks for less motion.
- The daily page counts from the day you install the plugin, and only for the host it is on. The plant hall also shows one host, with everything archived there before you installed the plugin.
- Archiving from the harvest desk takes one click. If a workspace holds work that would be lost, the desk lists it and waits for your decision.
- Where Paseo's page does not tell the provider, one that extends another keeps the icon of the one it extends: on agents listed under a workspace in the Command Center, on the button that says who sent a message, and on subagents that a coding agent started without Paseo. The same goes for two providers of different makers whose names or models cannot be told apart.
- A few of Paseo's own marks can only be redrawn through its page structure, so a new Paseo version may show some of its original icons until the plugin is updated.
