# Pony Munch!

In **Classic**, click Blossom or Skye to choose your pony. Collect every treat in each of the three mazes. Use the side tunnels to escape storm clouds. A gold star turns your pony into a unicorn for seven seconds. Catch clouds while the power lasts.

| Action | Control |
| --- | --- |
| Start moving or turn | Arrow keys, WASD, swipe, or tap an arrow |
| Pause or resume | Space or P |
| Restart | R |
| Toggle sound | M |

You can queue a turn before a junction. Reverse at any time. In Classic and Best Friends, each cleared maze restores one life, up to three.

## Two players on one device

Select **2P Rivals** or **2P Best Friends**. Both players must choose a direction to start each maze. Ponies turn automatically at bends with only one way forward. Switching between maze modes starts a new game.

| Pony | Move | Use trick in Rivals |
| --- | --- | --- |
| Blossom (pink) | WASD | Shift |
| Skye (blue) | Arrow keys | Enter |

On touchscreens, start a swipe on the left half of the maze for Blossom or the right half for Skye. Tap the matching trick button to use it.

**Rivals:** The highest total score across three rounds wins. Each round ends after 60 seconds or when the last treat is gone. Cloud hits cost up to 50 points. Only the pony that picks up a star can catch clouds. Simultaneous pickups split the points.

Carry one trick at a time. After using it, collect fruit or 10 treats to get the next one. Fruit returns with 30 and 10 seconds left.

| Trick | Effect |
| --- | --- |
| Bubble | Trap your rival for 2 seconds. |
| Magnet | Collect nearby dots and fruit. |
| Banana | Drop a peel that makes your rival spin. |
| Mischief | Reverse your rival's controls for 4 seconds. |
| Shield | Block sabotage for 6 seconds. |
| Whistle | Send clouds after your rival for 5 seconds. |

**Best Friends:** Clear all three mazes together. Share points and three hearts. Fruit restores a heart. Both ponies get brief protection after a hit. Stars and the final 10 treats trigger seven seconds of shared unicorn power. Unicorns pull in nearby dots.

## Dungeons: Starfall Keep

Select **Dungeons**, then **Solo** or **Co-op**. You can also open `/#dungeon`. Find the golden star key and enter the gate on each randomly generated floor. Choose a permanent blessing for the run at each gate. Defeat the Dream Eater on floor five. If the whole party falls, the run ends.

| Action | Control |
| --- | --- |
| Move one tile or strike an adjacent monster | WASD or arrows |
| Walk toward a tile (up to 3 steps outside combat) | Click or tap the map |
| Inspect a tile | Hover or press and hold |
| Bolt / Frost / Blink | 1 / 2 / 3, then click a lit target or use arrows and Enter |
| Cancel aiming | Esc or select the spell again |
| Guard and recover MP | Space or 4 |
| Saddlebags / adventure log / guide | B / L / H |
| New run, change solo pony, replay seed or enable Eclipse | R |

Each pony takes one action before the monsters move. Red tiles show where the next hits will land. Step just outside a blast to regain MP. Hoof strikes also restore MP. Bolt hits one foe, Frost interrupts and freezes a group, and Blink teleports you onto a free tile or loot.

In **local co-op**, share the controls and take turns as Blossom and Skye. Hit the same foe in succession for a +2 damage bonus. Guard also covers an adjacent friend. Step into your partner to swap places or revive them once per floor. Either pony can take the party through the gate.

Open chests to equip a weapon or charm. Replaced gear, potions and bombs go into the shared saddlebags. Using an item or equipping spare gear costs an action. Springs heal the party. **Eclipse** adds tougher enemies and reduces healing between floors.

The current tab saves unfinished runs after each action when session storage is available. A refresh restores the run. Closing the tab or starting a new run discards it.

## Run locally

Use Node.js 24 or newer. Run `npm ci`, then `npm run dev`. Open the URL Vite prints.

`npm test` runs the gameplay tests. `npm run build` checks the TypeScript and builds the static site in `dist/`.
