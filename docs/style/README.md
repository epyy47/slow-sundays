# Style

## Cat house

![Sundae sploots on a rug in a sunny room, with three close-ups below](sundae-room.webp)

This image is the target for the cat house game in `docs/PLAN.md`. A Blender script made it, with no hand modelling. It is a still image that took minutes to calculate, so the game has to come close to it with faster methods.

### Rules

- Light: warm late sun through one window, soft shadows, and dust in the sun.
- Shapes: round, soft and slightly oversized. No sharp corners.
- Colours: warm cream and wood for the room, with teal, rose and mustard for the objects. Sundae is the darkest and most detailed thing in the room.
- Sundae: section 2 of the plan lists the features that each model must have.

## Farm (previous game)

![The Slow Sundays style sheet](style-sheet.webp)

The style sheet is the reference for each Stage 3 asset. It was approved on 2026-12-28. Codex generated the image from a screenshot of the pack models in the scene.

### Palette

The source of the colours is `tools/assets/tokens.json`. The command `pnpm assets` writes `src/lib/assets/tokens.css` and `src/lib/assets/tokens.ts` from it.

| Token | Colour | Use |
|---|---|---|
| `grassLight` | `#a7cf28` | Light grass tile |
| `grassDark` | `#6ca42d` | Dark grass tile |
| `soil` | `#c36a32` | Island slab |
| `tilled` | `#7b4826` | Plot soil |
| `sand` | `#fdc96e` | Shore |
| `water` | `#48ccbd` | Sea |
| `wood` | `#d78137` | Fences, frames, crates |
| `roof` | `#fd554a` | Roofs and awnings |
| `catFur` | `#ec8d32` | Cat body |
| `catCream` | `#fde4b3` | Cat ruff, chest, tail tip, paws |
| `coin` | `#fdce31` | Coins |
| `heart` | `#f98a93` | Hearts |
| `page` | `#fef6e6` | Splash background |
| `sheet` | `#fef3dc` | HUD sheet |
| `row` | `#fef7e7` | HUD list row |
| `button` | `#f49904` | HUD button |
| `buttonShade` | `#d77e07` | HUD button edge |
| `ink` | `#7e3912` | HUD text |
| `track` | `#fae4c2` | HUD tracks, disabled buttons, close button |
| `selected` | `#fedea5` | Selected seed |

The image is the reference for the mood. The token values are samples from the image, and the scene check can adjust them.

### Rules

- Light: one warm sun and a warm ambient light. Shadows are soft and short.
- 3D shapes: the pack models set the shapes. The style sheet does not add detail to them.
- Icons: a soft-shaded illustration with a thick dark-brown outline and one highlight. Each icon set comes from one Codex batch with this image as the reference.
- HUD: cream panels with large radii, amber pill buttons with a darker lower edge, and brown text in a rounded display font.

### Differences from the game

- The game island is a square of 12 by 12 tiles. The octagon in the image is not a target.
- The game cat is procedural, from round shapes. The image shows the colours, the proportions and the three poses, not the level of detail.
- The game has 6 plots.
