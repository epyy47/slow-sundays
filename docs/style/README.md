# Style

## Cat house

The living room uses the look of the style sheet below: bright colours, chunky shapes, a room on a slab and a plain teal background.

- Room: `src/lib/scene/room/furniture.ts` holds the shapes and the colours.
- Sundae: broad flat facets with soft edges, in her own brown tabby markings with a white chest and paws. Simple chest fluff, round amber eyes, a small mouth, pale whiskers, and dark tufts on the ears. This replaces the striped cat of the style sheet.
- Light: one warm sun from the front left, so that the shadows fall where the player sees them. Each shadow has a clear edge.

## Style sheet

![The Slow Sundays style sheet](style-sheet.webp)

The style sheet comes from the farm game that came before the living room. It is still the reference for the colours, the shapes and the mood. It was approved on 2026-12-28, and Codex generated it.

### Palette

The source of the colours is `tools/assets/tokens.json`. The command `pnpm assets` writes `src/lib/assets/tokens.css` and `src/lib/assets/tokens.ts` from it.

| Token | Colour | Use |
|---|---|---|
| `soil` | `#c36a32` | Hide-and-seek button, box shade |
| `sand` | `#fdc96e` | Hide-and-seek button, food puffs |
| `water` | `#48ccbd` | Background |
| `catFur` | `#ec8d32` | Cat on the hide-and-seek button |
| `catCream` | `#fde4b3` | Food puffs |
| `spark` | `#fdce31` | Sparkles |
| `heart` | `#f98a93` | Hearts, bond bar |
| `page` | `#fef6e6` | Splash background |
| `sheet` | `#fef3dc` | HUD sheet |
| `row` | `#fef7e7` | HUD list row |
| `button` | `#f49904` | HUD button |
| `buttonShade` | `#d77e07` | HUD button edge |
| `ink` | `#7e3912` | HUD text |
| `track` | `#fae4c2` | HUD tracks, disabled buttons, close button |

The image is the reference for the mood. The token values are samples from the image.

### Rules

- Light: one warm sun and a warm ambient light. Each shadow has a clear edge.
- 3D shapes: broad and chunky, made in code.
- Icons: a soft-shaded illustration with a thick dark-brown outline and one highlight. Each icon set comes from one Codex batch with this image as the reference.
- HUD: cream panels with large radii, amber pill buttons with a darker lower edge, and brown text in a rounded display font.
