# GAMES.md — Microgame roster

25 microgames, 5 per workday. **Monday is specified in full and gets built first.**
Days 2–5 are one-line concepts. When a game's turn comes, expand its entry here into a full spec
(same template as Monday) *before* writing code, and wait for the human to approve it.

Status key: ☐ planned · ◐ in progress · ☑ done

---

## Spec template (copy for each new game)

```
### <Title>  — `id`  ☐
- Verb: "XXXX!"   · Gesture: …   · Base duration: … s   · Timeout = fail/win   · Background: #……
- Scene: what's on screen, in one sentence.
- Goal: the single thing the player must do.
- Win: exact condition.
- Fail: exact condition(s).
- Difficulty (0 → 1): what changes across the day.
- The satisfying finish: what happens in the 0.6 s after winning (this is the heart of the game).
- Sounds: …
- Success lines: 3 game-specific lines.
- Desktop note: how it plays with a mouse (and fallback for mic/camera games).
```

---

## MONDAY — Day 1 · Warm-up (base speed 1.00)

Five different gestures, so Monday teaches the whole vocabulary: **rub, tap, drag, swipe, hold.**

### Wipe the Monitor — `wipe-monitor` ☑
- Verb: **"WIPE!"** · Gesture: rub · Base duration: 5 s · Timeout = fail · Background: electric blue `#2E86FF`
- Scene: a big, chunky monitor, its screen covered in a grey dust layer with a few doodled fingerprints. A cloth follows the finger.
- Goal: rub the dust off the screen.
- Win: ≥ 90% of the screen area is clean (track it with a low-res coverage grid, e.g. 28×18 cells).
- Fail: time runs out first.
- Difficulty: the dust gets thicker (each cell needs 1 → 3 passes) and a few stubborn smudges need extra rubbing.
- Satisfying finish: the screen *gleams*. A diagonal shine sweeps across, sparkles pop, and the wallpaper underneath
  (a cheesy sunset desktop) becomes vivid. A tiny squeak-squeak.
- Sounds: `wipe_squeak` (looping, pitch follows rub speed), `fx_sparkle`, `success_jingle`.
- Success lines: "Crystal clear.", "You can see your future in there.", "Spotless. Like your record."
- Desktop note: click-and-drag to rub.
- **As built:** the cloth brush is 128 px wide. Dust thickness = `lerp(1, 3, difficulty)` passes, but capped at `0.35 × timer seconds`
  so it stays winnable when the timer is short (speed 1.0 → up to 1.75 passes; speed 2.2 → 1 pass). 0–3 smudges (need ~2× rubbing).
  A single tidy back-and-forth sweep at ~1500 px/s wins in ~35–70 % of the timer at speed 1.0 and ~65–70 % at speed 2.2.
  Early in the day a marching zig-zag hints at the gesture. Tune the constants at the top of `src/games/wipe-monitor.js`.

### Tick the To-Do List — `todo-list` ☑
- Verb: **"TICK!"** · Gesture: tap · Base duration: 4 s · Timeout = fail · Background: sunny `#FFC93C`
- Scene: a notepad with 3–5 to-do items, each with an empty checkbox.
- Goal: tick every box.
- Win: all boxes ticked.
- Fail: time runs out first.
- Difficulty: 3 → 6 items. Late in the day, one item is a trap ("~~Cry in the bathroom~~" already crossed out, with no box), and the boxes are slightly smaller.
- Satisfying finish: each tick is a hand-drawn check that draws itself in ~80 ms with a pen-scratch sound. When the last one is ticked,
  the whole page gets a big red "DONE" stamp and the note flips away.
- Sounds: `tick_scribble` (pitch rises with each tick, like a scale), `stamp_thunk`, `success_jingle`.
- Success lines: "Productivity unlocked.", "Look at you, getting things done.", "List: obliterated."
- Desktop note: click.
- Item text examples: "Reply to Gábor", "Water the office plant", "Update the spreadsheet", "Pretend to read the memo",
  "Book meeting room", "Eat a biscuit".
- **As built:** items = `lerp(3, 6, difficulty)`, capped at `floor(2.2 × timer seconds)` (so 4 items at speed 2.2).
  The trap appears from difficulty 0.65 as an extra row; tapping it only makes it wiggle. Boxes shrink from 1.1× to 0.9×,
  but the tap target stays finger-sized (150 px wide, full row height, never under 64 px). Extra items added:
  "Refill the stapler", "Say \"great question\"", "Mute yourself", "Find the good mug". Early in the day a pulsing ring marks the first box.
  Finish: stamp lands at 0.18 s, the page flips away from 0.4 s.

### Tidy the Pens — `tidy-pens` ☑
- Verb: **"TIDY!"** · Gesture: drag · Base duration: 5 s · Timeout = fail · Background: mint `#3DDC97`
- Scene: a top-down desk with 3–5 pens scattered at angles and an open pencil case.
- Goal: drag every pen into the pencil case.
- Win: all pens inside the case.
- Fail: time runs out first.
- Difficulty: 3 → 5 pens, scattered further and rotated more. The pencil case slides slowly left and right late in the day.
- Satisfying finish: each pen *snaps* into the case with a little bounce and a clack, settling neatly in a row.
  When the last one goes in, the zip closes in one swoosh.
- Sounds: `pen_pickup`, `pen_drop_clack`, `case_zip`, `success_jingle`.
- Success lines: "A place for everything.", "Marie Kondo is weeping.", "Desk: zen."
- Desktop note: click-drag. Use a generous grab radius (finger-sized) and a slight lift/shadow on pickup.
- **As built:** pens = `lerp(3, 5, difficulty)`, capped at `floor(1.8 × timer seconds)` (so 4 pens at speed 2.2). A pen can be grabbed
  within 62 px of its centre line; held pens float 44 px above the grab point. Dropping counts if the pen *or* the finger is over the
  case (drop zone 380 × 270 px; a dashed glow shows it). The case starts sliding above difficulty 0.6 (up to ±130 px).
  Pens lie flat in the case. Finish: zip from 0.14 s to 0.46 s, then the case plumps shut with stars.

### Inbox Zero — `inbox-zero` ☑
- Verb: **"SORT!"** · Gesture: swipe · Base duration: 5 s · Timeout = fail · Background: violet `#7B5CFF`
- Scene: a laptop screen showing a stack of email cards. The top card is active.
- Goal: swipe each email off in the right direction.
  - **Work email** (blue, briefcase icon) → swipe **RIGHT** = reply
  - **Newsletter** (yellow, envelope icon) → swipe **LEFT** = archive
  - **Spam** (red, "!!! FREE $$$") → swipe **UP** = trash
- Win: the inbox reaches 0 and shows a big "INBOX ZERO" with a sun.
- Fail: one wrong swipe direction, or time runs out.
- Difficulty: 2 → 5 emails. At difficulty < 0.3, faint arrow hints show on each card.
- Satisfying finish: each card flies off with a whoosh and the unread counter ticks down (3… 2… 1…). At 0, the empty inbox
  shows a smug little sun and a "You're all caught up" message.
- Sounds: `email_swoosh`, `email_wrong_thud`, `counter_tick`, `success_jingle`.
- Success lines: "Inbox: zero. Ego: infinite.", "Nothing to see here.", "All caught up. Suspicious."
- Desktop note: click-drag and release (a swipe = a pointer travelling ≥ 80 px in under 400 ms).
- **As built:** emails = `lerp(2, 5, difficulty)`, capped at `floor(1.8 × timer seconds)` (so 4 at speed 2.2), kinds always mixed.
  You can swipe anywhere. The 80 px / 400 ms rule looks at the last 400 ms before release, so hesitating then flicking is fine.
  Too short, too slow, downward or ambiguous diagonal gestures spring back; only a clear wrong direction fails.
  **Added:** a colour-coded legend (← ARCHIVE, ↑ TRASH, REPLY →) at the bottom of the screen at all difficulties; the chip you
  are heading for grows. The arrow hint (difficulty < 0.3) sits at the right end of the card.

### Coffee Pour — `coffee-pour` ☑
- Verb: **"POUR!"** · Gesture: hold · Base duration: 4 s · Timeout = fail · Background: tomato `#FF4B3E`
- Scene: an office coffee machine above a mug. The mug has a dotted fill line (a target band).
- Goal: hold to pour and release when the coffee is inside the target band.
- Win: released with the coffee level inside the band.
- Fail: released too early (below the band), overflowing (it spills over the brim), or time runs out without a pour.
- Difficulty: the band gets narrower and the pour rate faster. Late in the day the pour rate wobbles slightly.
- Satisfying finish: the stream stops cleanly, a little steam curl rises, and the mug does a happy wiggle. If it lands exactly
  in the middle, a "PERFECT" sticker pops on.
- Sounds: `pour_loop` (pitch rises as the mug fills, like a real pour), `pour_stop`, `spill_splash`, `success_jingle`.
- Success lines: "Barista-grade.", "Fuel acquired.", "That's the good stuff."
- Desktop note: hold the mouse button anywhere on screen.
- **As built:** band 22 % → 12 % of the mug, centred at a random 62–78 %. Filling the whole mug takes `lerp(2.4, 1.6, difficulty)` s,
  capped so the band is reached within ~65 % of the timer. Release window ≈ 530 ms early, 190 ms late in the day. Wobble above
  difficulty 0.7. One attempt: releasing below or above the band fails; a touch that pours under 4 % is ignored (accidental tap).
  Still holding when time runs out = fail. The band pulses while the level is inside it only below difficulty 0.5.
  PERFECT within the middle ~⅓ of the band.

---

## TUESDAY — Day 2 · Precision (base speed 1.15)

- **Send the Email** — `send-email` ☐ · "SEND!" · timing tap: press Send the instant the attachment finishes uploading. Too early = "you forgot the attachment" fail.
- **Sticky Note Peel** — `sticky-peel` ☐ · "PEEL!" · quick upward swipe. Too slow and it tears.
- **Highlighter** — `highlighter` ☐ · "HIGHLIGHT!" · swipe exactly across the one important sentence and nothing else.
- **Signature Line** — `signature` ☐ · "SIGN!" · trace your squiggle inside the dotted box without leaving it.
- **Tape Dispenser** — `tape-dispenser` ☐ · "TAPE!" · drag the tape across the box and snap it off at the edge.

## WEDNESDAY — Day 3 · Drag & puzzle (base speed 1.30)

- **Calendar Tetris** — `calendar-tetris` ☐ · "SCHEDULE!" · drag the meeting block into the one free slot.
- **Cable Untangle** — `cable-untangle` ☐ · "PLUG IN!" · drag the plug to its socket without crossing the other wires.
- **Box & Arrow** — `box-arrow` ☐ · "CONNECT!" · draw the flowchart arrow from IDEA to PROFIT.
- **Paper Toss** — `paper-toss` ☐ · "TOSS!" · flick the crumpled paper into the bin past a moving fan.
- **Paper Shredder** — `paper-shredder` ☐ · "SHRED!" · feed the documents into the shredder (drag down) before anyone sees them.

## THURSDAY — Day 4 · Sneaky & social (base speed 1.45)

- **Elevator Close** — `elevator-close` ☐ · "CLOSE!" · jab the close-door button before the coworker you're avoiding gets in.
- **Last Pizza Slice** — `last-pizza` ☐ · "GRAB!" · grab the last slice in the gap between coworker glances.
- **Fake Busy** — `fake-busy` ☐ · "LOOK BUSY!" · keep the mouse moving so your status doesn't go Away. *(timeout = win)*
- **Send a Heart** — `send-heart` ☐ · "REACT!" · send a heart to your work crush's message, not to the boss's message right next to it.
- **End the Call** — `end-call` ☐ · "HANG UP!" · hit the end-call button the moment the meeting says "any other questions?… no? great".

## FRIDAY — Day 5 · Hardware & special inputs (base speed 1.60)

- **Swipe the Magnet Card** — `swipe-card` ☐ · "SWIPE!" · swipe the badge through the reader at the right speed (not too fast, not too slow).
- **Revive the Pen** — `revive-pen` ☐ · "SCRIBBLE!" · scribble hard until the ink comes back.
- **Dust the Keyboard** — `dust-keyboard` ☐ · "BLOW!" · blow into the mic to clear the crumbs. *Fallback: rub fast / mash Space.*
- **Printer Jam** — `printer-jam` ☐ · "UNJAM!" · wiggle the stuck paper out without tearing it. *(Claude's suggestion for game #25 — swap freely.)*
- **Turn the Clock** — `turn-clock` ☐ · "TURN!" · rotate the clock hand to 5 PM. Always the **last game of the week**. The weekend begins.
