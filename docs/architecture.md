# Architecture of Outpost

Outpost is a real-time strategy game for the browser. Players open one file, `outpost_base.html`.
The sources are small files in `src/`, and `build.mjs` joins them into that one file.

## Build, test and play

1. Edit the files in `src/`. Do not edit `outpost_base.html`: the next build overwrites it.
2. Build the game with `node build.mjs`.
3. Run the tests with `node --test`. They read `outpost_base.html`, so build first.
4. To play, open `outpost_base.html` in a browser.
5. Commit the changed sources together with `outpost_base.html`.

The build and the tests need Node 20.1 or later, and no packages.
When a branch made after the split has a conflict in `outpost_base.html`, solve the conflicts in `src/` and build again.

A branch from before the split has its changes in `outpost_base.html` and not in `src/`. Git can merge such a branch without a conflict, but the next build deletes its changes.
Merge the main branch into that branch. If `outpost_base.html` has a conflict, solve it in that file and keep the changes of both branches. Then move each change that `git diff main -- outpost_base.html` shows into `src/`, and build.

## Directories and files

```
build.mjs               joins the files of src/ into outpost_base.html
outpost_base.html       the built game, the file that players open
.gitattributes          keeps the same line endings on each system
src/
  index.html            markup of the page, and the load order of all other files
  style.css             styles of the page
  main.js               main loop, window size, load of a saved game, start of the page
  vendor/               code of other authors
    peerjs.js           PeerJS, the library for the direct connection
  core/                 data and helpers that all parts use
    data.js             map sizes, units, buildings, upgrades, difficulty levels
    state.js            shared variables: canvases, game, camera, selection, input
    helpers.js          entity lookup, tiles, distances, supply, costs
  world/                the map and the entities on it
    map.js              map list, map generator, new entities, start of a new game
    pathfinding.js      paths, and the movement of a unit along its path
  rules/                the rules of the game
    orders.js           set, queue and finish an order, choose a mine or a tree
    combat.js           choice of a target, strikes, damage, retaliation
    simulation.js       one time step of all units, buildings and shots
    production.js       train, research, cancel, demolish, place a building
    ai.js               the computer player
  graphics/             everything that the canvas shows
    model.js            materials, 3D shapes, and the renderer that makes sprites
    buildings.js        colors of the two sides, models and sprites of buildings, model of the mine
    units.js            models and sprites of units
    nature.js           sprites of trees and crags
    terrain.js          the painted ground, stumps, rubble, noise
    drawing.js          one frame: fog, water, units, effects, selection, minimap
  ui/                   what the player sees around the map, and what the player does
    sound.js            sound effects, and the short message above the map
    commands.js         what a click on the map orders, which entities are visible
    camera.js           scroll, zoom, selection, army, idle workers
    command-card.js     buttons for the selection, its information, top bar numbers
    menus.js            start, pause and result cards, autosave, top bar buttons
    input.js            mouse, touch, minimap and keyboard
  net/                  the game for two players
    protocol.js         player orders, and packets with the game state
    direct.js           direct connection for the downloaded file
    lobby.js            connection, lobby, start and end of a match, time steps of the host
tests/
  load-game.mjs         loads the built game into Node with a stub page
  outpost.test.mjs      tests of the rules, the maps, saves and packets
  build.test.mjs        tests that the built game is up to date and complete
```

## Load order

A line `@include <path>` in `src/index.html` stands where the build puts that file.
The list of these lines is the only definition of the load order.

The files are classic scripts that share one scope: each name at the top level of a file is visible in all files, so it must be unique.
The project follows one convention: code at the top level of a file uses only names from earlier files.
Code inside a function can use names from all files, because almost all functions run only after the page has loaded. A function that top-level code calls, such as `mat()`, can use only the names that are available at that call.

To add a file, create it with a header comment that says what it does, add its `@include` line and build.
A test fails when a file in `src/` has no `@include` line.

## Shared state

| Variable | Declared in | Content |
|---|---|---|
| `G` | `core/state.js` | The current game: entities, terrain, resources, upgrades, time, speed. Autosave stores it as JSON, so it holds only plain data. |
| `sel` | `core/state.js` | The ids of the selected entities. |
| `cam` | `core/state.js` | The camera: the map point in the top left corner, and the zoom. |
| `NET` | `net/protocol.js` | The match for two players: the role, the other player, and the orders that wait for confirmation. |

## One frame

The browser calls `frame()` in `main.js` for each frame. It does these steps:

1. It scrolls the camera when an arrow key is down or the mouse is at the edge of the map view.
2. It moves the game forward in one of three ways:
   - Against the computer, it calls `update()` (`rules/simulation.js`) in steps of 1/30 second. It does not do this while the game is paused or a card is open.
   - On the host, it calls `hostStep()` (`net/lobby.js`), which calls `update()` in the same steps.
   - On the guest, it calls `guestStep()` (`net/protocol.js`), which advances the time, the units and the shots between two packets, but runs no rules.
3. It updates the fog 5 times a second with `updateFog()` (`graphics/drawing.js`).
4. It draws the map with `draw()`. Against the computer and on the host it does so through `drawBetween()`, which first moves the units part of the way between two steps, so they glide.
5. It updates the top bar, the information and the buttons with `ui()` (`ui/command-card.js`).
6. It prepares some sprites ahead of need with `warmUp()` (`graphics/units.js`).

`update()` runs the orders of all units, the queues of all buildings and the shots, and removes the dead. Against the computer, it also calls the computer player once a second.

## An order in a game for two players

1. The guest clicks on the map, and `command()` (`ui/commands.js`) hands the order to `act()` (`net/protocol.js`). For a new building, `clickOrder()` (`ui/input.js`) hands the order to `act()`. Buttons such as Hold and Train call `act()` directly.
2. On the guest, `act()` numbers the order, adds it to `NET.cmds` and publishes that list on the channel.
3. On the host, `onPeers()` (`net/lobby.js`) hands each new order to `applyRemote()` (`net/protocol.js`), which calls `run()` in the name of the guest.
4. `run()` calls the function for the order, such as `command()`, `place()` or `train()`. `command()` gives each unit its order with `give()` (`rules/orders.js`).
5. `update()` carries the order out, step by step.
6. The host calls `sendState()` 8 times a second. It publishes the packet from `pack()`, with the number of the last order it received.
7. On the guest, `onPeers()` hands the packet to `unpack()`, which updates `G` and removes the confirmed orders from `NET.cmds`.

On the host and against the computer, `act()` calls `run()` at once. Orders from the map do not go through `act()` there. `command()` and `clickOrder()` give them directly.

## To change X, edit Y

| To change | Edit |
|---|---|
| A new unit | `core/data.js`: an entry in `U`, and its name in `trains` of a building in `B`. `graphics/units.js`: a model in `UNIT`, and its name in the list in `warmUp()`. `net/protocol.js`: its name at the end of `TYPE_IDS`. `ui/commands.js`: its place in `rank` in `formation()`. `rules/ai.js`: when the computer trains it. |
| A new building | `core/data.js`: an entry in `B`. `graphics/buildings.js`: a model in `BUILD`, and its height in `HEIGHT`. `ui/command-card.js`: its key in the list for workers in `actions()`. `net/protocol.js`: its name at the end of `TYPE_IDS`. `rules/ai.js`: when the computer builds it. |
| A new map | `world/map.js`: an entry in `MAPS` before `Random`, which must stay last. `tests/outpost.test.mjs`: the constant `RANDOM`, the list of map names, and the map numbers in the test that units can walk to each mine on fixed maps. |
| A new upgrade | `core/data.js`: an entry in `UP`. `world/map.js`: its start level in `newGame()`. `rules/combat.js`: its effect. `ui/command-card.js`: its key in `actions()`. `net/protocol.js`: its level in `levels()`, and the check for a finished upgrade in `unpack()`. `rules/ai.js`: when the computer researches it. `main.js`: in `restore()`, set the new level to 0 when the saved game does not have it. An old saved game does not. |
| Balance values | `core/data.js`: units, buildings, upgrades and difficulty. `world/map.js`: resources at the start, gold in a mine, wood in a tree. `core/helpers.js`: the supply limit. `rules/combat.js`: the effect of an upgrade level, and the lower damage of archers and crossbowmen to buildings. `rules/simulation.js`: time and load of a worker's trip. `rules/production.js`: the length of a queue, and the refund for a cancelled building. Some numbers are repeated for display: the refund in `actions()` in `ui/command-card.js`, the effect of an upgrade level in `ui/command-card.js` and in `info` in `core/data.js`, and the load of a worker and the splash of a catapult in `net/protocol.js`. `rules/simulation.js` also holds the speed of repair, and the hit points that a building gains during construction. A new building site starts with 10% of its hit points, in `add()` in `world/map.js`. Change this value together with the gain during construction. `tests/outpost.test.mjs` checks some of the values in this row. |
| A key binding | `ui/input.js`: general keys. `ui/command-card.js`: keys of the command buttons, in `actions()`. `ui/menus.js`: the list of keys in `help`. `src/index.html`: the tooltips of the top bar. Some messages also name a key: F, `.` and Tab in `ui()` in `ui/command-card.js`, and Space in `rules/combat.js` and `net/protocol.js`. `main.js`: the arrow keys that scroll, in `frame()`. `net/direct.js`: Enter in the field for the game code. |
| The look | `src/style.css`: the page around the map. `graphics/model.js`: materials and light. `graphics/buildings.js`, `graphics/units.js`, `graphics/nature.js`: models. `graphics/terrain.js`: the ground. `graphics/drawing.js`: effects, fog and minimap. |
| The network packet | `net/protocol.js`: `pack()` and `unpack()`, always both. Values from the other player can end up in the page's HTML. In `unpack()`, make each one a number with `int()`, or check it against a known list. |

Limits to know before a change:

- The packet holds the type of an entity in 4 bits, so `TYPE_IDS` can hold 16 names. It holds 16 now.
- The command card has keys for 5 unit types in one building and for 2 upgrades. The barracks use all 5.
- A packet must not be larger than the limit in `maxPacket()`. This limit is why `maxSupply()` in `core/helpers.js` is 80 on the artifact channel, and why the artifact channel uses Small maps (`96×64`) only. Medium (`144×96`) and Large (`192×128`) maps are available in single-player and on the direct connection. A test uses a fixed number of 160 units, so change it when you change `maxSupply()`.
- The packet has no version number, so both players need the same version of the game.
- A `.js` file in `src/` must not contain the text `<script>` or `</script>`. The page and `tests/load-game.mjs` depend on these tags.
- The packet holds hit points and the gold of a mine in 2 bytes, so each is 65535 at most.
- The orders that wait for confirmation have a size limit. `act()` does not send an order that makes the list larger than `maxPacket()-490`.

## Known exceptions

The split kept the order of the code, so four functions are not in the file that their purpose suggests:

| Function | Purpose | File |
|---|---|---|
| `updateFog` | rule: what the player sees and has seen | `graphics/drawing.js` |
| `say` | interface: the short message above the map | `ui/sound.js` |
| `hash` | helper: the same pseudo-random number for the same input | `graphics/terrain.js` |
| `restore` | world: load of a saved game | `main.js` |

## Host and guest

The host runs the whole game and plays blue. The guest plays red, runs no rules and shows what the packets say.
Each side only writes its own "presence" on a live channel: the host a packed copy of the game, the guest a list of orders.
The guest keeps each order in its list until the host has confirmed it, so each new publish holds it again.

The variable `room` in `net/protocol.js` holds the channel. There are two channels with the same functions:

- **The channel of the Claude artifact**, when the game runs as a shared artifact page. It drops packets above 4096 bytes.
- **The direct connection** `Direct` in `net/direct.js`, for the downloaded file. It is a WebRTC data link between the two browsers.
  A public PeerJS server introduces the browsers to each other by the game code. When the browsers have no direct path, a public PeerJS relay carries the data.

When the direct connection breaks during a match, the game waits and the guest calls again. After one minute the match ends.
