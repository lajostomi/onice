# Gemini prompts — photo assets for the pixel style

Generate these, save each one under the **file name in its heading**, and put them all in a folder called
`art-source/` in this project. Claude cuts them out, sizes them and places them in `assets/styles/pixel/`.
PNG or JPG are both fine. Don't crop, resize or remove backgrounds yourself.

## How to use this
1. Open a **new Gemini chat for each section** and send that section's **setup message** first.
2. Then paste one prompt at a time. Pick the aspect ratio written next to it.
3. Where it says **📎 attach**, upload that earlier image with the prompt, so the same person or object comes back.
4. If the style drifts (cartoon look, added text, checkerboard "transparency"), start a new chat and resend the setup.

**What to check before saving:** no text or logos, nothing cut off at the edges, the background is one flat colour,
and the shape reads when you squint (the game shows it at about a third of its size, pixelated).

Do the sections in order. After Section 1 and a few items from Section 2, let Claude put them in so you can judge
the look before generating the rest.

---

## Section 1 — Backgrounds (8 images, 4:3)

**Setup message:**
```
I am making art for a playful office video game. For every image in this chat: a realistic photograph, bright even
flash lighting, very saturated candy colours (purple, hot pink, electric blue, sunny yellow, mint), slightly kitsch
late-1990s office catalogue mood, everything sharp, simple uncluttered shapes with large flat areas. No people,
no text, no letters, no numbers, no logos, no watermark. Aspect ratio 4:3 unless I say otherwise. Wait for my first request.
```

### `bg_office` — the screen between games
```
Straight-on view of an office wall and the front of a desk. The desk top is a horizontal line at 78% of the image
height, with orange wood drawer fronts below it. Pale blue striped wallpaper above. A small framed chart on the upper
left, a window with a sunset city skyline on the upper right, a potted plant on the far left of the desk and an old
beige computer on the far right. The whole middle of the picture is empty wall.
```

### `bg_desk_top` — Tidy the Pens
```
Top-down flat lay of a mint green cutting mat covering the whole frame. Only a few tiny items near the corners:
two paper clips, one yellow sticky note, a faint coffee ring. The entire middle is empty.
```

### `bg_sticky_monitor` — Sticky Note Peel
```
Straight-on view of one large computer monitor against a plain bubblegum pink wall. The monitor's blank, evenly lit
pale blue screen spans from 10% to 89% of the image width and from 18% to 80% of the height, with a thin dark grey
bezel. The screen is completely empty.
```

### `bg_under_desk` — Cable Untangle
```
Straight-on view of the dim blue space behind an office desk: a thin strip of wooden desk edge along the very top
(top 6% of the image), a dark floor strip along the very bottom (bottom 7%), and a plain blue wall between them with
a couple of dust bunnies on the floor. The middle is empty. No cables, no plugs.
```

### `bg_office_floor` — Paper Toss
```
Straight-on view of an empty office. The top half is a plain sky blue wall with a small chart poster on the far left
and a round clock with no numbers on the far right. The bottom half is grey carpet tiles in perspective. The floor
meets the wall exactly halfway down. The middle is empty.
```

### `bg_lift` — Elevator Close
```
Straight-on interior of an elevator, brushed pale steel walls, grey floor along the bottom 13%. A large open doorway
showing only flat dark grey, spanning from 20% to 70% of the image width and from 14% to 87% of the height. A small
black blank display panel centred just above the doorway. A plain cream rectangular button plate with no buttons on
the wall to the right of the door. A handrail on the left wall.
```

### `bg_breakroom` — Last Pizza Slice
```
Office break room seen from a seat at the table. The top 38% of the image is a terracotta tiled wall with one blank
pinned paper on the right. Everything below is a warm wooden table top, with one cup of coffee near the left edge and
a crumpled napkin near the right edge. The middle of the table is empty.
```

### `bg_busy_desk` — Fake Busy
```
Straight-on view of an office desk against an olive green wall. A computer monitor with a blank white screen, centred
horizontally, spanning from 27% to 73% of the width and from 4% to 46% of the height. The wooden desk surface starts
at 47% of the height and fills the bottom half. A potted plant left of the monitor, a coffee cup to the right.
The lower middle of the desk is empty.
```

---

## Section 2 — Coworkers

Invented people only. Don't ask for celebrities and don't upload photos of real classmates or teachers.

**Setup message:**
```
I am making art for a playful office video game. For every image in this chat: a realistic photograph of an invented
person, bright even flash lighting, saturated colours, exaggerated comedic facial expression, sharp focus. The person
stands against one completely flat, solid pure green background (#00FF00) with no shadow, no floor, no gradient, and
no green in their clothes. Leave a margin around them; nothing cropped unless I ask. No text, no logos, no watermark.
Wait for my first request.
```

### The boss
`boss_thumbs` (2:3)
```
A middle-aged office boss with grey slicked-back hair, navy suit and red tie, seen from the waist up, giving a big
thumbs up with a stiff approving smile.
```
`boss_peek` (9:16) 📎 attach `boss_thumbs`
```
The same man, same clothes, peeking suspiciously around the edge of a half-open brown wooden office door, frowning.
Show the whole door and its frame, upright.
```
`boss_face` (1:1) 📎 attach `boss_thumbs`
```
Square head-and-shoulders profile picture of the same man, grumpy frown, face filling the frame.
```

### The pizza coworker
`head_look` (1:1)
```
Head and shoulders of an office worker with short brown hair and a purple sweater, facing the camera, staring with
huge shocked eyes and open mouth.
```
`head_away` (1:1) 📎 attach `head_look`
```
The same person, same sweater, same size in the frame, seen from directly behind: only the back of the head and shoulders.
```

### Sam, the lookalike and the others
`avatar_sam` (1:1)
```
Square head-and-shoulders profile picture of a friendly blond office worker with chin-length hair and a warm smile,
face filling the frame.
```
`avatar_twin` (1:1) 📎 attach `avatar_sam`
```
A different person who looks almost identical to this one: same hair, same framing, but wearing large round glasses
and a polite neutral expression.
```
`avatar_other` (1:1)
```
Square head-and-shoulders profile picture of a brown-haired office worker with a completely blank, bored expression.
```

### The elevator coworker
`coworker_jog` (2:3)
```
Full body of an over-friendly office worker with auburn hair, mint green vest and red tie, jogging towards the camera,
one arm waving high, enormous grin.
```
`coworker_squash` (2:3) 📎 attach `coworker_jog`
```
The same person's face pressed flat against a pane of glass, nose and cheeks squashed, seen from the other side,
framed by an oval steel porthole.
```

### Video call tiles (rectangles, so ignore the green background here)
Add to each: `This time use a real room background instead of green.` All 4:3.

`caller_host`
```
Webcam view of a grey-haired manager talking with their mouth wide open and eyebrows raised, bright yellow wall behind.
```
`caller_a`
```
Webcam view of an office worker with short black hair, smiling politely and not really listening, mint green wall behind.
```
`caller_b`
```
Webcam view of an office worker with long brown hair, eyes half closed with boredom, bubblegum pink wall behind.
```
`caller_c`
```
Webcam view of an office worker with spiky ginger hair and glasses, looking worried, sky blue wall behind.
```

---

## Section 3 — Hero objects

**Setup message:**
```
I am making art for a playful office video game. For every image in this chat: a realistic product photograph of one
object, bright even studio lighting, saturated colours, glossy, sharp focus, shape instantly readable. The object sits
against one completely flat, solid pure green background (#00FF00) with no shadow, no surface, no reflection and no
gradient. The whole object is visible with a margin around it. No people, no hands, no text, no letters, no numbers,
no logos, no watermark. Wait for my first request.
```
For green objects, add: `Use a flat pure magenta background (#FF00FF) instead.`

| Save as | Ratio | Prompt |
|---|---|---|
| `monitor` | 4:3 | A beige late-1990s computer monitor on its stand, exactly front-on, thin even bezel, the screen a flat plain black rectangle about 14:9 filling most of the monitor. |
| `laptop` | 3:2 | An open silver laptop exactly front-on, screen upright and large, the screen a flat plain white rectangle, only a thin strip of keyboard base visible below. |
| `coffee_machine` | 2:3 | A chunky office coffee machine exactly front-on, with a single spout at the very bottom centre and nothing below the spout. Blank dark display. |
| `mug` | 1:1 | A plain white ceramic mug exactly side-on at eye level, straight vertical walls, handle pointing right. |
| `shredder` | 3:2 | An office paper shredder front-on: a black head with a wide paper slot near the top, sitting on a clear see-through bin that is empty. |
| `printer` | 16:9 | A wide beige office printer exactly front-on, a blank dark screen on the left side, a wide paper output slot in the lower part. |
| `keyboard_base` | 21:9 | An empty cream-white computer keyboard casing seen from directly above, with no keys, just a smooth flat recessed tray. |
| `keycap` | 1:1 | One single blank cream-white keyboard keycap seen from directly above. |
| `bin` | 4:5 | A grey office wastepaper bin seen from slightly above, so the inside of the opening is visible. Empty, solid walls. |
| `pizza_box` | 4:3 | An open, empty cardboard pizza box seen from directly above, with grease spots and crumbs. |
| `pizza_slice` | 1:1 | One cheesy pepperoni pizza slice from directly above, the crust at the top and the point straight down. |
| `card_reader` | 21:9 | A wide grey card swipe reader exactly front-on, with one long horizontal dark slot running along its lower half. |
| `wall_clock` | 1:1 | A round office wall clock exactly front-on, dark rim, completely blank white face with no hands, no numbers and no marks. |
| `work_bag` | 5:4 | An overstuffed tan leather work satchel front-on, with a handle on top. |
| `evening_door` | 4:5 | An open office door in its frame, front-on, with a golden orange and purple sunset visible through the doorway. |

---

## Section 4 — Small props

Same setup message as Section 3.

| Save as | Ratio | Prompt |
|---|---|---|
| `pens_set` | 4:3 | Five writing tools lying perfectly parallel and vertical with wide gaps between them, tips pointing down, seen from above: a blue ballpoint, a red ballpoint, a black ballpoint, a yellow pencil and a fat lime highlighter. Magenta background. |
| `special_pens` | 4:3 | Three writing tools standing vertical with wide gaps, tips down: a navy and gold fountain pen, a fat yellow highlighter without its cap, and that highlighter's yellow cap beside it. |
| `case_open` | 16:9 | An open, empty purple zip pencil case seen from directly above. |
| `case_closed` | 16:9 | 📎 attach `case_open`. The same pencil case, zipped shut, same angle and size. |
| `cloth` | 5:4 | A crumpled yellow microfibre cleaning cloth with blue stripes, from above. |
| `paper_ball` | 1:1 | A tightly crumpled ball of white paper. |
| `jam_sheet` | 4:5 | A badly crumpled and creased sheet of printer paper hanging straight down, flat top edge, faint grey blurred lines instead of text. |
| `jam_torn` | 3:2 | 📎 attach `jam_sheet`. The top half of the same sheet, torn off with a ragged bottom edge. |
| `crumbs` | 3:2 | Three separate large biscuit crumbs of different shapes, spaced far apart, from above. |
| `plug_socket` | 3:2 | Side by side with a wide gap: a chunky yellow electrical plug seen from the side with two metal prongs pointing right, and a matching square yellow wall socket seen front-on. |
| `tape_dispenser` | 5:4 | A red packing tape dispenser with a brown tape roll, side view, the blade end pointing right. |
| `parcel_top` | 3:2 | The top of a closed cardboard box from directly above, filling a wide rectangle, the flap seam running horizontally across the exact middle. |
| `mouse` | 3:4 | A cream-white computer mouse from directly above with a red scroll wheel, no cable. |
| `mousepad` | 3:2 | A blank electric blue mouse pad from directly above. |
| `cosy_mug` | 1:1 | A glossy orange mug of coffee, handle to the right, no steam. |
| `badge` | 3:2 | A blank white plastic ID card front-on, with an empty light blue photo box on the left, grey stripes instead of text, a black magnetic strip along the bottom and a lanyard slot at the top. |
| `coin` | 1:1 | A shiny gold coin front-on with a blank face. |

---

## Optional — replace photos with unknown licences
`CREDITS.md` has empty source/licence rows for the hand and the mug. Generating both here solves that
(`mug` is in Section 3).

`hand` (9:16), Section 3 setup, replacing "no hands" with this request:
```
An open reaching hand and bare forearm, back of the hand visible, fingers spread and pointing straight up, the arm
running off the bottom edge of the image.
```

## Staying drawn (no prompts needed)
Title logo, buttons, banners, signs, stamps and stickers; email, chat, calendar and call windows; notepads,
documents and sticky notes; arrows, sparkles, puffs, steam, spills and ink; status dots; small HUD icons and clock
hands. Mixing these cartoons with the photos is the look. The office worker's five poses are already done.

## After generating
Tell Claude which files are in `art-source/`. Note for the credits: these are AI-generated with Google Gemini.
