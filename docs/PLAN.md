# Slow Sundays: Base Plan

Slow Sundays is a cozy 3D farm game for the browser. The player grows crops, sells the crops for coins, and uses the coins to buy food, treats and toys for pets. The bond with each pet unlocks the rest of the world.

Status: plan approved on 2026-12-20. Stage 0, Stage 1 and Stage 2 are complete. The next stage is Stage 3: Look and feel. The Stage 3 decisions were agreed on 2026-12-28. The style sheet in `docs/style/` was approved on 2026-12-28.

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
| 17 | 2D art | Codex image generation makes the style sheet and the illustrated icons. Hand-written SVG and CSS make the HUD chrome and the glyphs. Each image goes through the asset pipeline. |
| 18 | HUD | A Svelte DOM overlay above the canvas. Only small markers live in the 3D scene. |
| 19 | Audio | The audio manager and a small sound set come with Stage 1. Music, ambience and recorded sounds are a later option. |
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
| `src/lib/scene/` | Threlte components: island, plots, pets, camera, lights | `core`, `content`, `messages`, `session`, `quality`, `assets`, `effects` |
| `src/lib/hud/` | Svelte components: counters, shop, inventory, settings | `core`, `content`, `messages`, `session`, `quality`, `assets` |
| `src/lib/quality/` | The quality tier controller and the reduce-motion flag | Nothing |
| `src/lib/assets/` | The asset manifest and the preloader | `content` |
| `src/lib/effects/` | The particle recipes, the pool bookkeeping and the feedback map | `core`, `content`, `assets` |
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
- The models are placeholders, and the sounds are synthesised tones defined in `src/lib/content/sounds.ts`. Stage 3 replaces the models. The tones stay until the audio option under Later options.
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
- The cat and the shop are placeholder models, and the new sounds are synthesised tones. Stage 3 replaces the models. The tones stay until the audio option under Later options.
- The walk, sit and sleep behaviour of the cat is in the view only and is not saved. The cat starts at its home tile on each load.
- The bond level is display only. Stage 4 adds the unlocks.

### Stage 3: Look and feel (complete)

- Scope: the style sheet, the asset pipeline, the shared material set, the final models from asset packs, the HUD art, effects, and quality tiers.
- Exit condition: the game holds the performance budgets with final art on a mid-range phone.
- Result: the owner closed the stage on 2026-12-29 with no exit proof run on a phone. The exit proof below is not recorded as passed. The only tour reading is from a desktop browser, at the end of this section.

Slices, one PR each, in this order. Each slice ends with a phone check. The owner approves the cat and the crops in the game scene before slice 3b closes, because the style sheet shows more detail than the 3D models have.

| Slice | Content |
|---|---|
| 3a | The style sheet, the asset pipeline, the quality tiers, and the debug overlay |
| 3b | The models and the shared material set |
| 3c | The HUD art and the effects |
| 3d | Dropped by the owner on 2026-12-29. The music, the ambience and the recorded sounds move to Later options. |

Decisions:

| # | Topic | Decision |
|---|---|---|
| 1 | Style lead | The packs lead. The style sheet matches the shapes of the pack models. |
| 2 | Style sheet | The base pack models go into the scene first. Codex then makes 3 candidates with different palettes and moods. The owner picks one, with one revision round. The sheet is saved in `docs/style/` and the palette becomes tokens. No art work for 3b or 3c starts before the approval. |
| 3 | Base packs | KayKit and Tiny Treats (CC0) for the buildings, the nature and the island dressing. |
| 4 | Crop models | Quaternius Ultimate Crops (CC0), converted to glTF, recoloured to the atlas, with smooth normals. The pack has no radish, so the radish uses the beet model with a pink colour. |
| 5 | Cat | A procedural cat made in code from round shapes: short legs, a fluffy tail and ruff, ear tufts. The code-driven walk, sit and sleep stay and improve, with a blink, a tail sway and a purr squash. |
| 6 | Stroke | A tap still strokes, with no change to `core`. A rub that starts on the cat stops the camera pan and gives a lean, a purr and hearts as view feedback only. |
| 7 | Island | The dressing is a data list in `content` and goes around the rim. The centre stays clear for the Stage 4 zones. The checkerboard becomes a subtle two-tone. The island gets a path, a gate, and animated water with a foam ring. The dressing is instanced. |
| 8 | Materials | One shared Lambert material on the gradient atlas, plus named extras for the water, the cat fur, the ground and the markers. Tone mapping stays off. |
| 9 | Shadows | Static objects cast into the one shadow map, which updates only on a change. The cat and the crops get blob shadows. The low tier has no shadow map and uses blob shadows only. |
| 10 | Model pipeline | A Node script with glTF Transform: dedup, prune, weld, merge to the shared material, WebP textures, and Meshopt compression. The script reports size and triangles and fails over budget. |
| 11 | Quality tiers | Three tiers: low, medium and high. The tiers set the pixel ratio, the shadow map and the effects density. The game picks the tier from measured frame time, steps down when the time stays over budget, and steps up only after a long stable period. There is no manual override. |
| 12 | HUD | All colours, radii and shadows move to one set of CSS tokens from the style sheet. One self-hosted subset display font is for headings and numbers. Codex icons replace the dots for the crops, the shop items, the cat and the coin. SVG glyphs are for mute and close. The layout and the component structure stay. |
| 13 | Effects | Feedback on each action: plant, harvest, sell, feed, toy, stroke, and a ripe crop. Ambient life: water shimmer, sway, and a few petals or butterflies. All particles come from one pooled instanced system. Ambient motion is full on high, reduced on medium and off on low. |
| 14 | Reduce motion | The game obeys the system setting. Ambient motion goes off, particles become a short fade, HUD transitions become quick fades, and the camera does not ease. There is no toggle in the game. |
| 15 | Audio source | Deferred with slice 3d. Curated CC0 libraries for the effects, the ambience loops and 1 or 2 music loops. The owner picks from a shortlist with licence links. The output is Opus with an AAC fallback, with normalised loudness. |
| 16 | Audio controls | Deferred with slice 3d. The mute button opens a popover with two toggles: Music, and Sounds. The setting stays in `localStorage`. The audio starts after the first tap, pauses when the tab is hidden, and loads outside the initial download. |
| 17 | Loading | A DOM splash covers the canvas until all visual assets load and the first frame renders. Then the splash fades out. |
| 18 | Asset storage | The repo holds only the source files in use, in `tools/assets/source/`, with a manifest of pack, URL, licence and output path, the processed outputs, and a CREDITS file. `.gitattributes` marks the model and audio files as binary. There is no Git LFS. |
| 19 | Layers | `quality` and `assets` are new layers. The model, icon and sound file names for each id are data in `content`. The tokens are one CSS file, and `palette.ts` comes from the same source. |
| 20 | Dependencies | `@gltf-transform` as a dev dependency, and one font file. The Meshopt decoder comes with three. |
| 21 | Testing | TDD for the tier controller, the audio settings store, the particle pool bookkeeping and the manifest checks. A test confirms that each content id has a model or an icon. The sound check is deferred with slice 3d. The scene and the HUD get type checks, lint and the phone check. `core` and the save format do not change, so there is no migration. |
| 22 | Test devices | iPhone 13 Pro and iPhone 13 Pro Max. |

Exit proof. The stage passes when all three items hold:

1. The debug overlay shows 100 draw calls or fewer, 150k triangles or fewer, an initial download of 5 MB or less, and one shadow map.
2. The iPhone 13 Pro holds 60 fps at the medium tier through a scripted tour (pan, zoom, harvest, sell, feed) while the overlay draws the scene 4 times in each frame, and the CPU work in each frame stays at 4 ms or less. The overlay reports the highest multiplier that still holds 60 fps.
3. The tier controller steps down under artificial load.

The 4 times multiplier is an estimate of the difference between the test phone and a mid-range Android phone. A check on a real mid-range Android phone is still open.

The tour runs with `?tour&tier=medium&load=4`. It uses a practice farm in memory, with a ripe crop on each plot, so it does not read or change the save. The overlay then shows whether the frame rate held, the share of late frames, and the mean and the peak CPU work for each frame. For item 3, `?load=64` with no tier flag gives the artificial load, and the overlay shows the tier step down.

Carried over from slice 3b, parked by the owner on 2026-12-29: the cat rework and its approval in the game scene, the rub-to-stroke gesture, and the 3b phone check. The interim procedural cat stays.

Checks at the start of slice 3a:

- Confirm the look of the KayKit and Tiny Treats models in the scene.
- Confirm that Ultimate Crops has a radish, a carrot and a pumpkin, and that the conversion works with no Blender.
- Confirm how Safari on the test phones paces and times frames, before the overlay is built.

Slice 3a phone check, 2026-12-28, on the Stage 2 scene (the new models are not in the scene yet):

| Reading | Value |
| --- | --- |
| Frame rate | 60 fps at a 60 Hz display rate, in Safari |
| CPU work in each frame | 1.2 ms |
| Draw calls and triangles | 38 and 7,204 |
| Shadow maps | 1 at 1024 on the medium tier, none on the low tier |
| Highest multiplier held | 47 times, with the phone at rest and no tour |
| Initial download | 0.3 MB in Chrome. Safari showed no figure. |
| GPU time | Not available in Safari on iOS |

These readings are a baseline. The exit proof is repeated at the end of the stage, on the finished scene and with the tour.

Tour reading, 2026-12-29, in a desktop browser on the dev server with `?tour&tier=medium&load=4`. This is not the phone proof.

| Reading | Value |
| --- | --- |
| Tour | Held, with 0.1% of frames late |
| Frame rate | 120 fps at a 120 Hz display rate |
| CPU work in each frame | 2.4 ms mean and 116.1 ms peak, at 4 passes |
| Draw calls and triangles | 34 and 28,091 in each pass |
| Shadow maps | 1 at 1024 on the medium tier |

### Stage 4: Progression (next)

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
- Music, ambience and recorded sounds, with separate Music and Sounds toggles (Stage 3 decisions 15 and 16)
- More languages
- Visits to the farms of friends

## 5. Checks before Stage 0

- Read the current Threlte and SvelteKit documentation before the setup commands.
- Confirm that the Codex image skill is available.
- Confirm the Safari rule for storage of site data.
- Create a GitHub remote and connect it to Vercel.
