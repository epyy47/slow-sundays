# Slow Sundays: Cat House Plan

Slow Sundays is a calm 3D game for the browser about one cat, Sundae, in one cosy room. The player watches Sundae, feeds her, strokes her, plays with her and finds her when she hides. There is no way to lose.

Status: the owner chose this direction on 2026-12-29. It replaces the farm game. Stage 0 is in review, and the next stage is Stage 1: Renderer test.

The farm game is complete up to its Stage 3 at commit `07d2cad`. Its plan is in the git history of this file. The farm code stays in the repo until Stage 6 removes it.

## 1. Decisions

Decisions 1 to 6 come from the owner. The others are the working plan and can change at the end of a stage.

| # | Topic | Decision |
|---|---|---|
| 1 | Hero | One cat, Sundae. She is based on the owner's cat. |
| 2 | World | One room in a house. The farm goes completely, with its crops, coins and selling. |
| 3 | Purpose | A free public showcase first. |
| 4 | Look | Smooth, polished and stylised, with some cuteness and quirkiness. Not realistic. |
| 5 | Mood | Calm. |
| 6 | Asset creation | Code first. Scripts make the models and the light. The owner reviews pictures and does not need to use Blender. |
| 7 | Platform | Mobile-first web, portrait first. The game also works on desktop, with more effects on stronger devices. |
| 8 | App base | SvelteKit as a static SPA with TypeScript, and Threlte with Three.js for the 3D scene. |
| 9 | Renderer | Three.js `WebGPURenderer` with its WebGL 2 fallback, if it passes Stage 1. If not, the current WebGL renderer stays. |
| 10 | Light | The light of the room is calculated once by a script and saved in textures. Moving objects get a light and a soft shadow at run time. |
| 11 | 3D tools | Blender runs from Python scripts (`bpy`) with no window. Bloodshot gets one trial against Blender, for the cat tower, in Stage 2. |
| 12 | Cat model | A ready-made animated cat tests the renderer and the movement. A scripted Sundae replaces it in Stage 3. An animator is an option only if she still moves stiffly after several rounds. |
| 13 | Fur | Short layered fur at run time (shell fur), if it passes Stage 1. If not, sculpted fur shapes with a painted coat. |
| 14 | Needs | Soft needs that never go below neutral. Food is always available. |
| 15 | Progression | Bond levels unlock toys, furniture and small story moments. There are no coins. |
| 16 | Backend | Local save in IndexedDB. No accounts. |
| 17 | HUD | A Svelte DOM overlay above the canvas, kept as small as possible. |
| 18 | Physics and paths | No physics engine and no pathfinding package. The room has a small map of walk and jump points. |
| 19 | Language | English only, with all strings in message files. |
| 20 | Clock policy | Accept a forward clock, protect against a backward clock, and cap offline progress at approximately 24 hours. |
| 21 | Testing | TDD with Vitest for the simulation core. The view gets type checks, lint and a phone check. |
| 22 | Deployment | Vercel, with a preview link for each push. |

## 2. Sundae

Sundae is a Siberian-like, medium-hair munchkin. The style image in `docs/style/` shows the target.

### Looks

These features make her recognisable. Each model of her must have all of them:

- A long body on very short legs.
- A thick brown tabby coat with dark, broken stripes and a dark line along the back.
- A white ruff and four white paws.
- A round face with full cheeks, amber eyes and a slightly grumpy look.
- A white mark beside the nose, on her left side only.
- Pointed ears with dark tufts.
- A very bushy tail with a dark tip.
- Pink toe beans, with one dark bean on a back paw.

### Habits

| Habit | In the game |
|---|---|
| She sploots when she is tired | Low energy makes her lie flat with her back legs out, on the rug or in the sun. It is her signature pose. |
| She chomps a hand gently after too much petting | Stroking fills a petting limit. Her tail flicks as a warning, then she gives one light chomp and walks away. The bond does not go down. |
| She likes hide-and-seek | Hide-and-seek is a full activity, not a small extra. She can also start a round herself. |
| She is crazy about lasers | The laser is the strongest toy. She stalks, wiggles, sprints and skids. Each laser game ends with a real toy that she can catch. |

## 3. Game design

### Core loop

1. Open the game. Sundae is already busy with something.
2. Watch her, or join in: feed, stroke, play or hide-and-seek.
3. She reacts, and her mood changes what she does next.
4. The bond grows and unlocks a toy, a piece of furniture or a small moment.
5. Leave at any time, with no penalty.

### How Sundae decides

Each object in the room lists what it offers. The cat tower offers climb, scratch and nap. The box offers hide and sit. Sundae repeats these steps:

1. Check the needs: hunger, energy, playfulness and affection.
2. Score each offer against the needs, her habits and some randomness.
3. Walk or jump to the best offer.
4. Play the matching movement, then choose again.

New furniture is a new definition in `content`. A new kind of movement needs a new animation, so the first version has approximately 12 movements that all objects share.

### Hide-and-seek

- Sundae picks a hiding place: the tunnel, the box, behind the curtain, under the sofa or in the cat house.
- She leaves clues, such as a tail tip, a rustle or a small meow.
- The player taps a place to look. A wrong place gives a small, funny reaction.
- There is no timer and no score.

### Rules that protect the calm mood

- The game has no fail state. Sundae never gets sick and never leaves.
- Needs go down slowly, to a neutral level only.
- After a long absence she greets the player, sleepy and happy.
- Text is short. Animation and sound carry the moments.

## 4. Architecture

The layers from the farm game stay. The table shows what changes in each one.

| Folder | Content | Change |
|---|---|---|
| `src/lib/core/` | The simulation: state, commands, needs, decisions, bond | Add needs, decisions and hide-and-seek. Remove plots and coins. |
| `src/lib/content/` | Definitions as data | Replace crops, plots, stall and shop with furniture, toys, movements and hiding places. |
| `src/lib/save/` | The save interface, the IndexedDB adapter, the migrations | Add a migration that keeps the bond and drops the farm data. |
| `src/lib/session/` | The live game | Keep. |
| `src/lib/scene/` | Threlte components | Replace the island and the farm with the room, the objects and Sundae. |
| `src/lib/hud/` | Svelte components | Remove the seed bar, the shop and the sell sheet. Keep the pet sheet and the settings. |
| `src/lib/quality/` | The quality tiers and the reduce-motion flag | Keep. The GPU timer works on WebGL only and needs a new version or removal. |
| `src/lib/effects/` | The particles | Rewrite the particle material. It uses `onBeforeCompile`, and `WebGPURenderer` does not support that. |
| `src/lib/audio/`, `src/lib/messages/`, `src/lib/assets/` | Audio, strings, asset manifest | Keep, with new content. |
| `tools/assets/` | The asset pipeline scripts | Add the Blender scripts and a path for a model with a skeleton. |

### Rules

- `core` has no Svelte import and no Three.js import.
- The view never changes state directly. It sends a command through `session` to `core` and reads the new state.
- `core` gets the current time and the random seed as inputs, so that a test can repeat each decision.
- New content is a new definition in `content`.
- Each change to the save format adds a migration.
- Each asset comes from a script or a source file in the repo, and goes through `tools/assets/`.
- With `WebGPURenderer`, all imports come from `three/webgpu`, `@threlte/core/webgpu` and `@threlte/extras/webgpu`. The two kinds of import do not mix.
- Photos of the real Sundae stay out of the repo.

### Performance budgets

| Item | Budget |
|---|---|
| Frame rate | 60 fps on the iPhone 13 Pro, and on a mid-range Android phone before release |
| Draw calls | 100 or fewer |
| Triangles on screen | 150k or fewer |
| Initial download | 5 MB or less |

The asset script also has a limit of 2 MB for all assets and of 5,000 triangles for each model. Stage 2 sets new values for the room textures and the cat.

## 5. Stages

Each stage ends with a check on a real phone. The riskiest questions come first.

### Stage 0: Agree the direction (in review)

- Scope: this plan and one style image of Sundae in her room.
- Exit condition: the owner approves both.

### Stage 1: Renderer test

- Scope: a separate test page with a simple room corner, a ready-made animated cat, and a sample of the run-time fur.
- Exit condition: 60 fps on the iPhone 13 Pro, and the WebGL 2 fallback also works.
- Decides: the renderer (decision 9) and the fur (decision 13).

### Stage 2: The beautiful corner

- Scope: the room scripts, the saved light, the window, the rug, the cat tower, dust in the sun, and the final colours. The cat tower is made in Blender and in Bloodshot, and the better one stays.
- Exit condition: the owner wants to show a phone screenshot to someone.

### Stage 3: The living cat

- Scope: the scripted Sundae with her skeleton and fur. Needs and decisions. Walk, sit, sleep, sploot, jump, climb and scratch.
- Exit condition: the owner can watch her for two minutes and not get bored, and recognises the real cat in her.

### Stage 4: Care and play

- Scope: the bowl, stroking with a rub gesture, the gentle chomp, the laser, the feather wand, the yarn ball, purrs and meows.
- Exit condition: a new player plays with no instructions.

### Stage 5: Hide-and-seek

- Scope: the hiding places, the clues, the wrong guesses and the found reaction.
- Exit condition: it is still fun on the tenth round.

### Stage 6: The whole room

- Scope: the full furniture, day and night, the bond unlocks and moments, and the removal of the farm code.
- Exit condition: a new player gets to the second bond level with no help.

### Stage 7: Release

- Scope: the offline cache, a check on a mid-range Android phone, and a trailer.
- Exit condition: the game holds all performance budgets.

### Later options

- More rooms, or a second cat
- Decoration mode
- Music
- Accounts and sync
- A new look at the Blood language, if one of its engines has touch input, saves and proven speed on phones

## 6. Risks

| Risk | Answer |
|---|---|
| Sundae moves stiffly. Movement is the weakest part of code-made models. | Test movement in Stage 1. Review her in short rounds. Pay an animator only if scripts fall short. |
| The run-time fur is too slow for a phone. | Test it in Stage 1. Fall back to sculpted fur. |
| The scope grows without end. | One room and approximately 12 movements for the first version. |
| Three.js still calls `WebGPURenderer` experimental. | Keep the WebGL 2 fallback working in each stage. |
| Phone speed is unproven. The farm game closed Stage 3 with no exit proof on a phone. | Stage 1 has a phone check as its exit condition. |
