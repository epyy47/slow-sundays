# Slow Sundays: Base Plan

Slow Sundays is a cozy 3D farm game for the browser. The player grows crops, sells the crops for coins, and uses the coins to buy food, treats and toys for pets. The bond with each pet unlocks the rest of the world.

Status: plan approved on 2026-12-20. Stage 0, Stage 1 and Stage 2 are complete. The next stage is Stage 3: Look and feel.

## 1. Decisions

| # | Topic | Decision |
|---|---|---|
| 1 | Platform | Mobile-first web. The game also works on desktop. |
| 2 | Camera | Fixed-angle top-down view. The player drags to pan, pinches to zoom and taps the world. There is no player character. |
| 3 | Time | Real-time timers with offline progress. |
| 4 | Pet needs | Soft decay to a neutral level, never below. One treat brings the pet back. |
| 5 | Progression | Pet bonds unlock pets, crops, zones and story moments. Coins are the tool and the pets are the goal. |
| 6 | Pet roster | One starter pet first. Bonds unlock more pets later. |
| 7 | Starter pet | A cat: a medium-hair Siberian munchkin. |
| 8 | Backend | Local save in IndexedDB behind a save interface. Convex, accounts and sync come in Stage 7. |
| 9 | 3D assets | Free stylised asset packs first. Custom art replaces the packs later through the asset pipeline. |
| 10 | App base | SvelteKit as a static SPA with TypeScript, and Threlte for the 3D scene. |
| 11 | Architecture | A pure TypeScript simulation core, content as data definitions, and a Threlte view plus Svelte HUD that read state and send commands. |
| 12 | World | One small island on a tile grid, with fixed zones that unlock. |
| 13 | Economy | A sell stall with fixed prices first, an order board later. Coins are the only currency. |
| 14 | Pet play | Feed, give a toy, and stroke by touch. The pet also walks, sits and sleeps by itself. |
| 15 | Performance | 60 fps on a mid-range phone, automatic quality tiers, hard budgets, and a check on a real phone at the end of each stage. |
| 16 | Visual style | Soft stylised materials, one sun with one shadow map, a warm ambient light, blob shadows, no heavy post-processing, WebGL 2. |
| 17 | 2D art | Codex image generation makes the style sheet and all 2D art. Each image goes through the asset pipeline. |
| 18 | HUD | A Svelte DOM overlay above the canvas. Only small markers live in the 3D scene. |
| 19 | Audio | The audio manager and a small sound set come with Stage 1. Music and ambience come in Stage 3. |
| 20 | Testing | TDD with Vitest for the simulation core. The view gets type checks, lint and a manual phone check. |
| 21 | Deployment | Vercel, with a preview link for each push. Home screen installation comes in Stage 1, because Safari can delete site data after 7 days of Safari use without a visit to the game. The offline cache comes in Stage 6. |
| 22 | Story | A quiet farm that takes in stray pets. Short moments with little text mark each bond level. |
| 23 | Orientation | Portrait first. The layout adapts to landscape and desktop. |
| 24 | Language | English only, with all strings in message files. |
| 25 | Clock policy | Accept a forward clock, protect against a backward clock, and cap offline progress at approximately 24 hours. |
| 26 | Tooling | pnpm, no physics engine, and a save version number with migrations. |

## 2. Game design

### Core loop

1. Plant a crop on a plot.
2. Wait for the timer. The timer continues while the game is closed.
3. Harvest the crop.
4. Sell the crop at the stall for coins.
5. Buy food, treats and toys at the shop.
6. Give the items to the pet, or stroke the pet.
7. The bond level goes up and unlocks new content.

### Story frame

The player moves to a small old farm. A stray cat appears on the first day and stays. Each new bond level shows a short moment, such as the cat bringing a gift or a new stray arriving at the gate. The farm becomes a home for pets.

### Rules that protect the cozy mood

- The game has no fail state. Pets never get sick and never leave.
- Happiness goes down slowly to a neutral level only.
- Offline time gives progress and never a penalty.
- Text is short. Animation and sound carry the story moments.

### Art direction

The look uses round chunky shapes, bright colours and soft light. All characters and art are original. The style sheet from Stage 3 is the reference for each asset.

## 3. Architecture

### Layers

| Folder | Content | Can import from |
|---|---|---|
| `src/lib/core/` | The simulation: state, commands, timers, economy, bonds | `content` |
| `src/lib/content/` | Definitions for crops, items, pets, zones and bond levels as data | Nothing |
| `src/lib/save/` | The save interface, the IndexedDB adapter, the migrations | `core` |
| `src/lib/session/` | The live game: holds the state, sends commands to `core`, loads and saves, plays sounds | `core`, `content`, `save`, `audio` |
| `src/lib/scene/` | Threlte components: island, plots, pets, camera, lights | `core`, `content`, `messages`, `session` |
| `src/lib/hud/` | Svelte components: counters, shop, inventory, settings | `core`, `content`, `messages`, `session` |
| `src/lib/audio/` | The audio manager | `content` |
| `src/lib/messages/` | The English strings | Nothing |
| `tools/assets/` | The asset pipeline scripts | Not applicable |
| `static/assets/` | The processed models, textures and sounds | Not applicable |

### Rules

- `core` has no Svelte import and no Three.js import.
- The view never changes state directly. The view sends a command through `session` to `core` and reads the new state.
- `core` gets the current time as an input. It does not read the device clock itself.
- New content is a new definition in `content`. A new crop or item needs no change to `core`.
- The save data has a version number. Each change to the save format adds a migration.
- Each asset goes through `tools/assets/` before it enters `static/assets/`.

### Performance budgets

| Item | Budget |
|---|---|
| Frame rate | 60 fps on a mid-range Android phone of approximately 3 years of age |
| Draw calls | 100 or fewer |
| Triangles on screen | 150k or fewer |
| Initial download | 5 MB or less |
| Shadow maps | One |

The quality tiers adjust the pixel ratio, the shadows and the effects automatically.

## 4. Stages

Each stage ends with a build on the Vercel preview link and a check on a real phone.

### Stage 0: Foundation (complete)

- Scope: project setup, folder structure, lint, Vitest, Vercel preview deployment, an empty island, and the camera controls.
- Exit condition: the island shows on a phone, and drag and pinch work at 60 fps.

### Stage 1: Farm loop (complete)

- Scope: the simulation core with TDD, 3 crops, plant and harvest, timers, offline progress, the sell stall, coins, the IndexedDB save, home screen installation, the audio manager, and the first sounds.
- Art: placeholder models.
- Exit condition: a player can install the game on the home screen, plant, close the game, return, harvest and sell.
- Result: the exit condition passed on a real phone on 2026-12-25.

Limits that later stages take over:

- Seeds are free, a harvest gives one crop, and a new game starts with 0 coins. Stage 2 sets the economy when the shop arrives.
- The models are placeholders, and the sounds are synthesised tones defined in `src/lib/content/sounds.ts`. Stage 3 replaces both.
- The sound setting is in `localStorage`, not in the save. No settings screen exists.
- A device clock set forward 24 hours and then back gives free progress. Stage 7 solves this with server time.
- The installed game needs a network. Stage 6 adds the offline cache.

### Stage 2: Pet loop (complete)

- Scope: the starter cat, the feed, toy and stroke interactions, the shop, soft decay, and bond levels.
- Art: placeholder models.
- Exit condition: coins from the farm buy items that increase the bond.
- Result: the exit condition passed on a real phone on 2026-12-27.

Limits that later stages take over:

- Seeds stay free, a harvest gives one crop, and a new game starts with 0 coins. The shop prices set the pace. The prices, bond values and cooldowns in `src/lib/content/items.ts` and `src/lib/content/pets.ts` are first values for tuning.
- The stroke is a tap on the cat, not a rub gesture. Stage 3 reviews the gesture with the final model.
- The cat and the shop are placeholder models, and the new sounds are synthesised tones. Stage 3 replaces both.
- The walk, sit and sleep behaviour of the cat is in the view only and is not saved. The cat starts at its home tile on each load.
- The bond level is display only. Stage 4 adds the unlocks.

### Stage 3: Look and feel (next)

- Scope: the style sheet, the asset pipeline, the shared material set, the final models from asset packs, the HUD art, effects, music, ambience, and quality tiers.
- Exit condition: the game holds the performance budgets with final art on a mid-range phone.

### Stage 4: Progression

- Scope: bond unlocks for zones and crops, a second pet, the story moments, and the first-day tutorial.
- Exit condition: a new player gets to the second pet with no help.

### Stage 5: Depth

- Scope: the order board, more crops and items, and save export and import.
- Exit condition: the order board gives a reason for each session.

### Stage 6: Offline play

- Scope: the offline cache.
- Exit condition: the installed game starts with no network.

### Stage 7: Cloud

- Scope: Convex, accounts, the Convex save adapter, and server time.
- Exit condition: one save works on two devices.

### Later options

- Decoration edit mode
- Crafting chain
- Mini-games with pets
- Custom 3D art
- More languages
- Visits to the farms of friends

## 5. Checks before Stage 0

- Read the current Threlte and SvelteKit documentation before the setup commands.
- Confirm that the Codex image skill is available.
- Confirm the Safari rule for storage of site data.
- Create a GitHub remote and connect it to Vercel.
