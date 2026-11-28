# Gemini prompts — photo assets for the pixel style

## The rule
**If you touch it, or it looks at you, it's a photo. Everything else is drawn.**
A drawn stage with one or two photo "stars" per game.

- **Photos:** people and faces (also profile pictures and video callers), the thing in your finger, small things you act
  on, and the work bag as the end-of-week reward.
- **Drawn:** backgrounds, large furniture and machines, containers and targets (pencil case, pizza box, parcel,
  mousepad, socket), menus, windows, text, stickers and effects.
- Send Email, Inbox Zero, Calendar, Sticky Note Peel and Box & Arrow stay fully drawn, so the photos keep surprising.
- Already photos or photo-like, and staying: the office worker, hand, mug, pizza slice and coffee machine (the machine
  gets reviewed once the new photos are in).

**26 images:** 14 of people, 12 of objects.

## How to use this
1. Open a **new Gemini chat for each section** and send that section's **setup message** first.
2. Then paste one prompt at a time, choosing the aspect ratio written next to it.
3. Where it says **📎 attach**, upload that earlier image with the prompt, so the same person or object comes back.
4. Save each image under the name in its heading or table row, into the `art-source/` folder in this project.
   PNG or JPG are both fine. Don't crop, resize or remove backgrounds yourself.
5. If the style drifts (cartoon look, added text, checkerboard "transparency"), start a new chat and resend the setup.

**Check before saving:** no text or logos, nothing cut off at the edges, the background is one flat colour, and the
shape reads when you squint (the game shows it small and pixelated).

## Test batch — make these three first
`head_look` and `head_away` (Section 1) and `paper_ball` (Section 2). Then let Claude put them in, and judge Last Pizza
Slice and Paper Toss before generating the rest.

---

## Section 1 — People (14 images)

Invented people only. Don't ask for celebrities and don't upload photos of real classmates or teachers.

**Setup message:**
```
I am making art for a playful office video game. For every image in this chat: a realistic photograph of an invented
person, bright even flash lighting, saturated colours, exaggerated comedic facial expression, sharp focus. The person
stands against one completely flat, solid pure green background (#00FF00) with no shadow, no floor, no gradient, and
no green in their clothes. Leave a margin around them; nothing cropped unless I ask. No text, no logos, no watermark.
Wait for my first request.
```

### The pizza coworker — Last Pizza Slice
`head_look` (1:1)
```
Head and shoulders of an office worker with short brown hair and a purple sweater, facing the camera, staring with
huge shocked eyes and open mouth.
```
`head_away` (1:1) 📎 attach `head_look`
```
The same person, same sweater, same size in the frame, seen from directly behind: only the back of the head and shoulders.
```

### The boss — Fake Busy, Paper Shredder, Send a Heart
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

### Sam, the lookalike and everyone else — Send a Heart
`avatar_sam` (1:1) — Claude adds cartoon heart eyes afterwards.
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

### The elevator coworker — Elevator Close
`coworker_jog` (2:3)
```
Full body of an over-friendly office worker with auburn hair, mint-blue vest and red tie, jogging towards the camera,
one arm waving high, enormous grin.
```
`coworker_squash` (2:3) 📎 attach `coworker_jog`
```
The same person's face pressed flat against a pane of glass, nose and cheeks squashed, seen from the other side,
framed by an oval steel porthole.
```

### Video callers — End the Call
All 4:3. These are rectangles with their own wall colour, so start each prompt with:
`This time use a plain single-colour wall instead of green.`

`caller_host` 📎 attach `boss_thumbs`
```
Webcam view of the same man talking with his mouth wide open and eyebrows raised, bright yellow wall behind.
```
`caller_a`
```
Webcam view of an office worker with short black hair, smiling politely and not really listening, turquoise wall behind.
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

## Section 2 — Objects (12 images)

**Setup message:**
```
I am making art for a playful office video game. For every image in this chat: a realistic product photograph, bright
even studio lighting, saturated colours, glossy, sharp focus, shape instantly readable. Objects sit against one
completely flat, solid pure green background (#00FF00) with no shadow, no surface, no reflection and no gradient.
Everything is fully visible with a margin around it. No people, no hands, no text, no letters, no numbers, no logos,
no watermark. If I ask for a magenta background, use flat pure magenta (#FF00FF) instead. Wait for my first request.
```

| Save as | Ratio | Used in | Prompt |
|---|---|---|---|
| `paper_ball` | 1:1 | Paper Toss | A tightly crumpled ball of white paper. |
| `pens_set` | 4:3 | Tidy Pens, To-Do List, Revive the Pen | Five writing tools lying perfectly parallel and vertical with wide gaps between them, tips pointing down, seen from above: a blue ballpoint, a red ballpoint, a black ballpoint, a yellow pencil and a fat lime highlighter. Magenta background. |
| `special_pens` | 4:3 | Signature, Highlighter | Three writing tools standing vertical with wide gaps, tips down: a navy and gold fountain pen, a fat yellow highlighter without its cap, and that highlighter's yellow cap beside it. |
| `cloth` | 5:4 | Wipe the Monitor | A crumpled yellow microfibre cleaning cloth with blue stripes, from above. |
| `tape_dispenser` | 5:4 | Tape Dispenser | A red packing tape dispenser with a brown tape roll, side view, the blade end pointing right. |
| `plug` | 3:2 | Cable Untangle | A chunky yellow electrical plug seen from the side, two metal prongs pointing right, a short stub of cable entering from the left. |
| `mouse` | 3:4 | Fake Busy | A cream-white computer mouse from directly above with a red scroll wheel, no cable. |
| `badge` | 3:2 | Swipe the Card | A blank white plastic ID card front-on, with an empty light blue photo box on the left, grey stripes instead of text, a black magnetic strip along the bottom and a lanyard slot at the top. |
| `crumbs` | 3:2 | Dust the Keyboard | Three separate large biscuit crumbs of different shapes, spaced far apart, from above. |
| `jam_sheet` | 4:5 | Printer Jam | A badly crumpled and creased sheet of printer paper hanging straight down, flat top edge, faint grey blurred lines instead of text. |
| `jam_torn` | 3:2 | Printer Jam | 📎 attach `jam_sheet`. The top half of the same sheet, torn off with a ragged bottom edge. |
| `work_bag` | 5:4 | Turn the Clock | An overstuffed tan leather work satchel front-on, with a handle on top. |

---

## Optional — replace the hand and mug
`CREDITS.md` has empty source and licence rows for the current hand and mug photos. Generating new ones solves that.
Use the Section 2 setup.

`mug` (1:1)
```
A plain white ceramic mug exactly side-on at eye level, straight vertical walls, handle pointing right.
```
`hand` (9:16)
```
This time include a hand: an open reaching hand and bare forearm, back of the hand visible, fingers spread and pointing
straight up, the arm running off the bottom edge of the image.
```

## Payday — the end-of-week reward (4 images)
The game already has drawn placeholders for these. Use the Section 2 setup message. The money must be **invented play
money**: no real currency, no numbers.

| Save as | Ratio | Prompt |
|---|---|---|
| `pay_envelope` | 4:3 | A very fat, bulging tan paper pay envelope front-on, closed with a round red seal, the tops of a few plain mint green paper notes sticking out. |
| `pay_envelope_torn` | 16:9 | 📎 attach `pay_envelope`. The same envelope burst open and empty, its top ripped into jagged edges, same angle and width. |
| `pay_note` | 16:9 | One single flat toy banknote seen from directly above: mint green with a simple darker green border and a plain round emblem showing a coffee cup. Not like any real currency. Magenta background. |
| `pay_coin` | 1:1 | A shiny gold toy coin front-on with a single raised star in the middle. |

## Rotate screen (1 image)
Use the Section 2 setup message.

| Save as | Ratio | Prompt |
|---|---|---|
| `rotate_device` | 3:4 | One modern tablet with a plain purple protective case, standing upright in portrait orientation, seen exactly front-on, the screen a flat glossy light blue with nothing on it. |

## After generating
Tell Claude which files are in `art-source/`. Note for the credits: these are AI-generated with Google Gemini.
