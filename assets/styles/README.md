# Art styles

Each folder here is one art direction, layered on top of the original art. **`pixel` is the game's default look.**
Play another with `?art=<folder>`, for example <http://localhost:8000/?dev&lab&art=ink>, show the first doodle look with
`?art=original`, or pick one in the dev menu next to **Style Lab**. To change the default, edit `DEFAULT_STYLE` in
`src/engine/theme.js`.

## Make a style
1. Copy `_template` and give the copy a short name (letters, numbers, `-`, `_`).
2. Add the name to `index.json`, for example `["ink"]`, so the dev menu lists it.
3. Add pictures with the same paths as in `assets/sprites/`, for example `ink/ui/worker_idle.png` or
   `ink/coffee-pour/mug_front.svg`. PNGs are drawn at 2× the size in [ASSETS.md](../../ASSETS.md), or at 1× for a
   pixel style (it shrinks pictures to its chunky pixels anyway). Anything you
   leave out uses the original.
4. Edit `theme.json` for the things drawn in code.

**To scrap a style:** delete its folder and its name in `index.json` (never the default one). The original art is never touched.
**To keep one:** make it the default.

## theme.json
| Key | What it does |
|---|---|
| `colours` | `"original": "replacement"`, six-digit hex. Swaps that colour everywhere the code draws, in every game. Pictures are not recoloured. |
| `fonts` | `{ "display": "MyFont.ttf", "body": "Georgia, serif" }`: a font file in the style folder, or a system font. |
| `fontScale` | Makes the style's font files larger or smaller (`1.2` = 20 % larger). For fonts that look small. |
| `textOutline` | Weight of the outline around big text: `1` as now, `0.5` thinner, `0` none. |
| `pixel` | Size of one chunky pixel (`3.2` = a 320 × 240 screen). Pictures, text and everything drawn in code turn pixelated. |
| `colourSteps` | Pixel styles: shades per colour channel in pictures, with a dither speckle. `0` keeps every shade. |
| `saturation` | Pixel styles: colour strength of pictures (`1` as drawn). |
| `backdrop` | Colour of a big checker pattern over flat game backgrounds, e.g. `"rgba(255,255,255,0.12)"`. |
| `frame` | Two colours of a checkered border around every screen, e.g. `["#7A2FD0", "#E04FC0"]`. |

**Photos in pixel styles:** cut the background away, save as PNG with the sprite's name and drop it in. It is pixelated
automatically and keeps its proportions, so it doesn't need to be an exact size. Use your own photos.

**Photos on a green backdrop** (see [GEMINI_PROMPTS.md](../../GEMINI_PROMPTS.md)): put the JPG in `art-source/`, add a
line for it in `JOBS` in `tools/cutout.html` and, with the server running, run `node tools/cutout.mjs`. It removes the
green, adds the ink outline and saves the sprite into the `pixel` folder.

The template lists the main colours, each swapped for itself. Games have more colours of their own; add any of them the same way.
Only use fonts whose licence allows bundling, and credit them in `CREDITS.md`.

## Style Lab
Coffee Pour, Inbox Zero and Last Pizza Slice in a fixed order, with the office screen in between. It never ends.
Keys: **N** next, **W** win, **F** fail (to see the happy and sad worker and the empty cups).

| Part | Pictures |
|---|---|
| Office screen | `ui/office_bg`, `ui/worker_idle`, `ui/worker_happy`, `ui/worker_sad`, `ui/coffee_full`, `ui/coffee_empty`, `ui/clock_face`, `ui/clock_hand_hour`, `ui/clock_hand_minute`, `ui/timer_bar_frame`, `ui/lunch_sign` |
| Coffee Pour | `coffee-pour/`: `machine`, `mug_back`, `mug_front`, `steam`, `spill` |
| Inbox Zero | `inbox-zero/`: `laptop`, `email_work`, `email_newsletter`, `email_spam`, `hint_arrow`, `inbox_zero_sun` |
| Last Pizza Slice | `last-pizza/`: `breakroom`, `pizza_box`, `slice`, `hand_sneaky`, `head_away`, `head_look` |

Shared effects (`ui/fx_*`, `ui/sticker_perfect`) also appear.
