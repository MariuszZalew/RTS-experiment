# Ages System — Step-by-Step Implementation Checklist

Follow each checkbox in order. Build and run tests after every phase:

```bash
node build.mjs
node --test
```

---

## Pre-Check: Key Design Choices

- [ ] Decide **number of ages** (default below: 3 — *Village Age → Castle Age → Imperial Age*).
- [ ] Decide **early-game gating** (default below: keep **Tower**, **Forge**, and **Market** buildable in Village Age; gate **Knight**, **Healer**, **Catapult**, **Ram**, **Workshop**, and higher upgrade caps).
- [ ] Decide whether to include **Phase 4** (expanding `TYPE_IDS` to add brand-new units/buildings).

> **Codebase constraints to remember:**
> - `TYPE_IDS` in `src/net/protocol.js` is **16 / 16 full** (4 bits). Phase 1–2 add **0** new entity types.
> - Worker command card (`#acts`) is **12 / 12 slots** (4×3 grid).
> - Barracks has **5 / 5 unit keys** (`Q–T`). Put upgrades on **Forge** (`Q–W` used), **HQ** (`Q` used), or **Market** (`Q–W` used).
> - Artifact channel packet cap is **4090 bytes**.

---

## Quick Reference: Proposed Ages & Techs

| Age | Name | Cost | Time | Req | Unlocks | Max Weapons / Armor |
|---|---|---|---|---|---|---|
| `0` | **Village Age** | Starting | — | — | Worker, Footman, Archer, Crossbowman; HQ, House, Barracks, Market, Tower, Forge | `2` / `1` |
| `1` | **Castle Age** | 250🪙 150🪵 | 30s | Barracks | Knight, Healer; Tier-II unit upgrades; Wheelbarrow, Trade Guild, Masonry 1 | `3` / `2` |
| `2` | **Imperial Age** | 500🪙 350🪵 | 45s | Forge | Catapult, Ram; Workshop; Tier-III unit upgrades; Heavy Knight, Siegecraft, Masonry 2 | `5` / `3` |

---

## Phase 1 — Core Ages Framework & Gating

### 1. Data (`src/core/data.js`)
- [ ] Add `AGES` array with `name`, `icon`, `gold`, `wood`, `time`, `req`, `maxWeapons`, and `maxArmor`.
- [ ] Add `age: 1` to `U.knight` and `U.healer`.
- [ ] Add `age: 2` to `U.catapult`, `U.ram`, and `B.workshop`.
- [ ] Update `info` strings on age-gated units/buildings to mention their required Age.

### 2. Helpers (`src/core/helpers.js`)
- [ ] Add `hasAge(t, a)` returning `G.age[t] >= a`.
- [ ] Add `nextAgeCost(t)` helper returning `AGES[G.age[t] + 1]` (or `null` at max age).

### 3. Game State (`src/world/map.js`)
- [ ] In `newGame()`, initialize `G.age = [0, 0]`.

### 4. Production & Gating Rules (`src/rules/production.js`)
- [ ] Add `advance(b)`:
  - [ ] Return `false` if `b.type !== 'hq'` or `b.prog < 1`.
  - [ ] Return `false` if already at max age (`G.age[t] >= AGES.length - 1`).
  - [ ] Return `false` if any HQ of team `t` already has `'age'` in `queue`.
  - [ ] Check `next.req` with `hasDone(t, next.req)` (show `say(...)` message if missing).
  - [ ] Check `afford(t, next)` and `b.queue.length < 5`.
  - [ ] Call `pay(t, next)` and `b.queue.push('age')`.
- [ ] In `train(b, type)`, block if `u.age && !hasAge(t, u.age)`.
- [ ] In `place(type, ...)`, block if `d.age && !hasAge(team, d.age)`.
- [ ] In `research(b, k)`, block `weapons`/`armor` if `l >= AGES[G.age[t]].maxWeapons` / `maxArmor`.
- [ ] In `cancel(b)`, refund `AGES[G.age[b.team] + 1]` when the popped item is `'age'`.

### 5. Simulation (`src/rules/simulation.js`)
- [ ] In `buildingStep()`, compute queue item duration using `AGES[G.age[e.team] + 1].time` when `q === 'age'`.
- [ ] When `q === 'age'` finishes:
  - [ ] Increment `G.age[e.team]`.
  - [ ] Show `say(AGES[G.age[e.team]].name + ' reached!', 'done')` for `e.team === ME`.
  - [ ] Trigger a sound effect (`beep('win')` or a short chime).

### 6. UI & Top Bar (`src/index.html`, `src/ui/command-card.js`, `src/ui/menus.js`)
- [ ] Add an Age badge element (e.g. `<span id="age"></span>`) in `src/index.html` header next to `#clock`.
- [ ] In `ui()` (`src/ui/command-card.js`), update `#age` with `AGES[G.age[ME]].icon + ' ' + AGES[G.age[ME]].name`.
- [ ] In `actions()` for **HQ**, add **`W` — Advance to [Next Age]** button when below max age:
  - [ ] Lock if `req` isn't met or `'age'` is already queued on any HQ.
  - [ ] Call `act({ a: 'advance', id: best().id })` on click.
- [ ] In `actions()` for **workers**, **barracks**, and **workshop**, mark age-locked items with `lock: true` and show required Age in tooltips.
- [ ] In `actions()` for **forge**, lock `weapons`/`armor` when at the current Age cap and mention advancing Age in tooltip.
- [ ] In `#stats`, display `'age'` progress text properly when an HQ is advancing (instead of indexing `U['age']` / `UP['age']`).
- [ ] Include `G.age[ME]` in `ui.k` cache key so buttons refresh immediately upon aging up.
- [ ] Update `help` text in `src/ui/menus.js` to mention advancing Ages at the HQ.

### 7. Multiplayer & Save Migration (`src/net/protocol.js`, `src/main.js`)
- [ ] In `run(c)` (`src/net/protocol.js`), add: `else if(c.a==='advance'){if(mineB&&b.type==='hq')advance(b)}`.
- [ ] In `pack()`, include `ag: G.age`.
- [ ] In `unpack()`:
  - [ ] Sanitize `G.age = Array.isArray(s.ag) ? [0, 1].map(i => clamp(int(s.ag[i]), 0, AGES.length - 1)) : [0, 0]`.
  - [ ] Show a toast message if `G.age[1]` increased.
  - [ ] Allow `'age'` in the queue filter: `q[2].filter(k => Object.hasOwn(U, k) || Object.hasOwn(UP, k) || k === 'age')`.
- [ ] In `restore(saved)` (`src/main.js`), default `G.age = [0, 0]` if missing from older saves.

### 8. AI (`src/rules/ai.js`)
- [ ] Queue **Castle Age** at HQ once `barracks >= 1`, `W_.length >= 8`, and `afford(t, AGES[1])`.
- [ ] Queue **Imperial Age** at HQ once `done('forge').length > 0`, `army.length >= 8`, and `afford(t, AGES[2])`.
- [ ] Guard `want` buildings, `train()`, and `research()` with `hasAge()` so the AI never stalls saving for an age-locked building or unit.

### 9. Phase 1 Checkpoint Tests (`tests/outpost.test.mjs`)
- [ ] Expose `advance` and `AGES` in `tests/load-game.mjs`.
- [ ] Test `advance()` rejects without prereq, without resources, at max age, or when already queued in another HQ.
- [ ] Test `advance()` deducts cost, completes after `time`, increments `G.age[t]`, and `cancel()` refunds full cost.
- [ ] Test age-gating blocks `knight`/`healer`/`workshop` and caps `weapons`/`armor` per Age.
- [ ] Test `restore()` loads an old save without `G.age` and defaults to `[0, 0]`.
- [ ] Test `pack()`/`unpack()` round-trips `G.age` & `'age'` queue items and clamps bad `ag` values (`-1`, `99`, `'x'`).
- [ ] Run `node build.mjs && node --test` — all green before moving on.

---

## Phase 2 — Unit Promotions & Economy Technologies

### 1. Define New Techs (`src/core/data.js`)
- [ ] Add unit-tier upgrades to `UP` (researched at Forge):
  - [ ] `infantry` (max `2`, Age 1/2): **Man-at-Arms** → **Champion** (Footman: +25 HP, +3 dmg/tier)
  - [ ] `ranged` (max `2`, Age 1/2): **Longbow & Arbalest** → **Marksman** (Archer & Crossbowman: +15 HP, +2 dmg, +20 range/tier)
  - [ ] `cavalry` (max `1`, Age 2): **Heavy Knight** (Knight: +50 HP, +4 dmg, +12 speed)
  - [ ] `siege` (max `1`, Age 2): **Siegecraft** (Catapult & Ram: +40 HP, +20% `vsB`, -10% `cd`)
- [ ] Add economy/base techs to `UP`:
  - [ ] `wheelbarrow` (max `1`, Age 1, at `hq`): workers carry `14` instead of `10` and move `+15%` faster
  - [ ] `masonry` (max `2`, Age 1/2, at `market` or `forge`): buildings `+20%` max HP, Towers `+4` dmg/tier
  - [ ] `tradeGuild` (max `1`, Age 1, at `market`): Market trade gain improves from `50` to `75`
- [ ] Add `upMeta(k, level)` helper returning `{ name, gold, wood, time, age, at }`.

### 2. Centralize Stat Helpers (`src/core/helpers.js`)
- [ ] Add `unitMaxHp(type, t)`
- [ ] Add `unitDmg(type, t)`
- [ ] Add `unitRange(type, t)`
- [ ] Add `unitSpeed(type, t)`
- [ ] Add `unitCd(type, t)`
- [ ] Add `unitVsB(type, t)`
- [ ] Add `unitTitle(type, t)` (returns promoted display name like `"Champion"` / `"Heavy Knight"`)
- [ ] Add `workerCarry(t)` and `tradeGain(t)`
- [ ] Add `buildingMaxHp(type, t)`

### 3. Initialize & Migrate Tech Levels (`src/world/map.js`, `src/main.js`, `src/net/protocol.js`)
- [ ] Initialize all new `UP` keys to `0` in `G.up` in `newGame()` (`src/world/map.js`).
- [ ] Default any missing `G.up[t][k]` keys to `0` in `restore()` (`src/main.js`).
- [ ] Update `levels()` and upgrade-complete toast check in `src/net/protocol.js` for all new `UP` keys.

### 4. Wire Tech Effects Into Rules
- [ ] `src/rules/production.js`:
  - [ ] Update `research(b, k)` to check `UP[k].at` matches `b.type` and `hasAge(t, meta.age)`.
  - [ ] Update `cancel(b)` to refund using `upMeta(q, level)`.
  - [ ] Update `trade(b, from)` to use `tradeGain(t)`.
- [ ] `src/rules/simulation.js`:
  - [ ] On unit spawn, set `maxhp` and `hp` from `unitMaxHp(q, e.team)`.
  - [ ] On building creation (`add()` in `src/world/map.js`), apply `buildingMaxHp(type, team)`.
  - [ ] When a unit-tier `UP` finishes, **retroactively upgrade all existing units** of that team (raise `maxhp` and add the HP delta to `hp`).
  - [ ] When `masonry` finishes, raise existing buildings' `maxhp` and add the HP delta to `hp`.
  - [ ] Use `workerCarry(e.team)` and `unitSpeed(e.type, e.team)` in `gatherStep()` / movement.
  - [ ] Use `upMeta()` for `q` progress bar duration.
- [ ] `src/rules/combat.js`:
  - [ ] Use `unitDmg`, `unitRange`, `unitCd`, `unitVsB` in `strike()` and `engage()`.
  - [ ] Apply `masonry` bonus damage to Tower shots.
- [ ] `src/world/pathfinding.js`:
  - [ ] Check if unit movement reads `U[e.type].speed` directly; replace with `unitSpeed(e.type, e.team)`.

### 5. Wire Tech Buttons Into UI (`src/ui/command-card.js`)
- [ ] Show `UP` techs filtered by `meta.at === e.type` on **Forge** (`Q–Y`), **HQ** (`E`), and **Market** (`E`).
- [ ] Display `unitTitle(e.type, e.team)` and effective stats (HP, dmg, range, armor) in `#stats`.
- [ ] Show dynamic Market trade gain (`+50` vs `+75`) on Market buttons and tooltip.

### 6. Teach AI to Research Techs (`src/rules/ai.js`)
- [ ] Research `wheelbarrow` at HQ once in Castle Age and worker target is met.
- [ ] Research unit-tier upgrades at Forge when `army.length >= 8` and Age allows.
- [ ] Research `tradeGuild` at Market if built and in Castle Age.

### 7. Phase 2 Checkpoint Tests (`tests/outpost.test.mjs`)
- [ ] Test each unit promotion buffs both **already-alive** units (HP delta preserved) and **newly trained** units.
- [ ] Test `wheelbarrow` raises worker carry and speed.
- [ ] Test `masonry` boosts building HP and Tower damage.
- [ ] Test `tradeGuild` changes Market gain from `50` to `75`.
- [ ] Test pre-tech saves load cleanly with missing `UP` keys defaulted to `0`.
- [ ] Test artifact-channel packet size stays `<= 4090` bytes with all new `UP` keys present.
- [ ] Run `node build.mjs && node --test` — all green.
- [ ] Watch a **Demo** match in browser to verify AI ages up, researches techs, and fights cleanly.

---

## Phase 3 — Visual Progression & Polish

- [ ] **HQ visuals by Age** (`src/graphics/drawing.js`): add a subtle visual marker on HQ for Castle Age (e.g., extra banner/trim) and Imperial Age (e.g., gold crest/glow).
- [ ] **Promoted unit visuals** (`src/graphics/units.js`, `src/graphics/drawing.js`): pass promotion tier into `unitSprite()` / `makeUnit()` to swap helm/shield/cape trim accents (e.g. `MAT.steel` / `MAT.gold`) without duplicating geometry.
- [ ] Verify sprite cache / frame rate stays smooth with promoted units on screen.
- [ ] Add an Age-up notification tone in `src/ui/sound.js` (optional).
- [ ] Update `docs/architecture.md` with `G.age`, new `UP` keys, and `advance` action.
- [ ] Run `node build.mjs && node --test` and do a manual playtest.

---

## Phase 4 (Optional) — Expand `TYPE_IDS` for Brand-New Units / Buildings

Currently 1 byte in `src/net/protocol.js` packs `type` in bits `0–3` and `team` in bits `4–5`, leaving bits **`6–7` unused**.

- [ ] In `pack()` (`src/net/protocol.js`), change `bytes.push(t|(e.team<0?2:e.team)<<4)` → `bytes.push(t|(e.team<0?2:e.team)<<6)`.
- [ ] In `unpack()` (`src/net/protocol.js`), change `TYPE_IDS[d[o+2]&15], team=d[o+2]>>4` → `TYPE_IDS[d[o+2]&63], team=d[o+2]>>6` (now supports up to **64** entity types with **0 extra packet bytes**!).
- [ ] Add 1–2 Imperial Age signature units/buildings (e.g. **Keep / Castle**, **Paladin**, **Bombard / Trebuchet**), reusing existing 3D model parts.
- [ ] Add round-trip test for an entity with `TYPE_IDS` index `>= 16`.
- [ ] Update `TYPE_IDS` limit note in `docs/architecture.md`.
- [ ] Run `node build.mjs && node --test`.
