# Slow Sundays: Cat House Plan

Slow Sundays is a calm 3D game for the browser about one cat, Sundae, in one cosy room. The player watches Sundae, feeds her, strokes her, plays with her and finds her when she hides. There is no way to lose.

Status: the owner chose this direction on 2026-12-29 and set the look on 2026-12-30: the style sheet of the farm game, moved indoors. It replaces the farm game. The first version of the living room is in the game (Stage 1).

The farm game is complete up to its Stage 3 at commit `07d2cad`. Its plan is in the git history of this file. The farm code stays in the repo until Stage 4 removes it.

## 1. Decisions

Decisions 1 to 6 come from the owner. The others are the working plan and can change at the end of a stage.

| # | Topic | Decision |
|---|---|---|
| 1 | Hero | One cat, Sundae. She is based on the owner's cat. |
| 2 | World | One room in a house. The farm goes completely, with its crops, coins and selling. |
| 3 | Purpose | A free public showcase first. |
| 4 | Look | The bright, chunky low-poly look of `docs/style/style-sheet.webp`. Cute, not realistic. |
| 5 | Mood | Calm. |
| 6 | Asset creation | Code only. The room is built from simple shapes at run time, and a script makes the cat. The owner reviews the running game. |
| 7 | Platform | Mobile-first web, portrait first. The game also works on desktop, with more effects on stronger devices. |
| 8 | App base | SvelteKit as a static SPA with TypeScript, and Threlte with Three.js for the 3D scene. |
| 9 | Renderer | The Three.js WebGL renderer of the farm game. |
| 10 | Light | One sun with one shadow map that fits the room. The map is redrawn only when something moves. |
| 11 | 3D tools | None. All shapes come from TypeScript. |
| 12 | Cat model | `tools/assets/cat.ts` sculpts Sundae in parts, and `src/lib/scene/cat/` poses and moves them. |
| 13 | Fur | None. Broad facets with two flat colours. |
| 14 | Needs | Soft needs that never go below neutral. Food is always available. |
| 15 | Progression | Bond levels unlock toys, furniture and small story moments. There are no coins. |
| 16 | Backend | Local save in IndexedDB. No accounts. |
| 17 | HUD | A Svelte DOM overlay above the canvas, kept as small as possible. |
| 18 | Physics and paths | No physics engine and no pathfinding package. `core` has a small path search around the furniture and a rolling ball. |
| 19 | Language | English only, with all strings in message files. |
| 20 | Clock policy | Accept a forward clock, protect against a backward clock, and cap offline progress at approximately 24 hours. |
| 21 | Testing | TDD with Vitest for the simulation core. The view gets type checks, lint and a phone check. |
| 22 | Deployment | Vercel, with a preview link for each push. |

## 2. Sundae

Sundae is a round cartoon cat, based on a real one. `docs/style/README.md` gives the look.

### Looks

- A wide head with pointed cheeks, a cream blaze and small dark eyes.
- White chest fluff that grows from under the chin, in one shape with the head. No small tufts and no edge under the face.
- Her own markings: brown fur with broken dark stripes, lines on the forehead and cheeks, a dark tail with rings, amber eyes, whiskers, ear tufts, and white paws with one half-dark pad. The plain orange coat stays as a second choice.
- A big plume tail with a cream tip.

### Habits

| Habit | In the game |
|---|---|
| She sploots when she is tired | Low energy makes her lie flat with her back legs out, on the rug or in the sun. It is her signature pose. |
| She chomps a hand gently after too much petting | Fast stroking fills a petting limit, which fades in some seconds. Her tail flicks as a warning, then she nibbles the hand lightly and lets go with a heart. The bond does not go down. |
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

The game goes both ways, as with the real Sundae: the player hides first, she finds them, and then they swap.

**Sundae hides.**

- The player closes their eyes and counts from three. Sundae runs off and hides in the box, the tunnel, the cat house or the tree, or under the sofa. She never picks the same place twice in a row.
- She leaves clues: a rustle, two eyes in the dark or a tail tip. Each peek shows more of her. She answers with a meow when the player calls, and she cannot keep still when she sees the laser.
- The player taps a place to look. A wrong place shakes, and soon she gives a new clue.
- There is no countdown to beat and no score. After a long wait she comes out by herself.

**The player hides.**

- The player has no body in the room, only the soft glove that pets her. Sundae sits on the rug with her eyes shut while the player taps a place, and the glove ducks in with its fingertips showing.
- She sniffs at one or two wrong places first. Then she finds the glove, which pets her.
- Wiggling the fingers makes her come straight away. A tap on another place makes a noise there, and she looks at it first. The laser distracts her.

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
| `src/lib/quality/` | The quality tiers and the reduce-motion flag | Keep. The tiers change the particles only, not the sharpness. |
| `src/lib/effects/` | The particles | Keep. |
| `src/lib/audio/`, `src/lib/messages/`, `src/lib/assets/` | Audio, strings, asset manifest | Keep, with new content. |
| `tools/assets/` | The asset pipeline scripts | Add the cat script. |

### Rules

- `core` has no Svelte import and no Three.js import.
- The view never changes state directly. It sends a command through `session` to `core` and reads the new state.
- `core` gets the current time and the random seed as inputs, so that a test can repeat each decision.
- New content is a new definition in `content`.
- Each change to the save format adds a migration.
- Each asset comes from a script or a source file in the repo, and goes through `tools/assets/`.
- Photos of the real Sundae stay out of the repo.

### Performance budgets

| Item | Budget |
|---|---|
| Frame rate | 60 fps on the iPhone 13 Pro, and on a mid-range Android phone before release |
| Draw calls | 100 or fewer |
| Triangles on screen | 150k or fewer |
| Initial download | 5 MB or less |

The asset script also has a limit of 2 MB for all assets and of 5,000 triangles for each model. The cat is outside these limits: approximately 23,000 triangles for the whole cat, in a file of approximately 160 KB.

## 5. Stages

Each stage ends with a check on a real phone. The riskiest questions come first.

### Stage 1: The living room (in review)

- Scope: the room, the new Sundae, and the things she can use: bowl, sofa, cat tower, box, tunnel, yarn and laser.
- Exit condition: the owner likes the look, and it runs at 60 fps on the iPhone 13 Pro.

### Stage 2: Her habits

- Scope: needs and decisions.
- Exit condition: the owner can watch her for two minutes and not get bored.

### Stage 3: Hide-and-seek

- Scope: the hiding places, the clues, the wrong guesses and the found reaction.
- Exit condition: it is still fun on the tenth round.

### Stage 4: The whole game

- Scope: bond unlocks and moments, day and night, new sounds, and the removal of the farm code.
- Exit condition: a new player gets to the second bond level with no help.

### Stage 5: Release

- Scope: the offline cache, a check on a mid-range Android phone, and a trailer.
- Exit condition: the game holds all performance budgets.

### Later options

- More rooms, or a second cat
- Decoration mode
- Music
- Accounts and sync

## 6. Risks

| Risk | Answer |
|---|---|
| Sundae moves stiffly. Movement is the weakest part of code-made models. | Review her in short rounds, in the running game. |
| Phone speed is unproven. | Stage 1 has a phone check as its exit condition. |
| The scope grows without end. | One room for the first version. |
