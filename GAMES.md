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

Five kinds of precision: **timing, speed, aim, control, line.** Through a Tuesday the speed goes 1.15 → 1.75, so every game
must also be winnable on the shortest timer (`baseDuration / speed`, never under 2 s).

### Send the Email — `send-email` ☑
- Verb: **"SEND!"** · Gesture: timing · Base duration: 5 s · Timeout = fail · Background: teal `#00B8C4`
- Scene: an email window on a laptop with an attachment (`Q3_report_FINAL_v7.pdf`) uploading in a progress bar, and one big SEND button.
- Goal: tap SEND right after the upload reaches 100 %.
- Win: one tap on SEND while the "Attached!" window is open (it opens at 100 %).
- Fail: tapping before 100 % ("You forgot the attachment"), missing the window (the boss writes "??? where is it"), or time out.
- Difficulty: the window shrinks 0.9 s → 0.45 s. The upload gets uneven: it stalls and jumps, and late in the day it hangs at
  99 % for a moment. The upload always finishes between 45 % and 65 % of the timer, so the window fits inside it.
- Satisfying finish: the email folds into a paper plane and zooms off the screen, a "SENT ✓" pops in, the progress bar bursts
  into sparkles. Within the first 0.15 s of the window: `sticker_perfect`.
- Sounds: `upload_tick` (rises with progress), `upload_done` (ding), `send_whoosh`, `email_oops`, `success_jingle`.
- Success lines: "Sent. No 'oops' follow-up needed.", "Attachment included. Legendary.", "Reply-all avoided."
- Desktop note: click, or press Space.
- Assets: `compose_window` 760 × 540 centre · `attachment_chip` 460 × 90 centre · `send_button` 260 × 100 centre · `paper_plane` 180 × 120 centre.
- **As built:** the upload finishes at a random 45–65 % of the timer; the window is also cut short if the timer would end first.
  The SEND hit area is 340 × 150. A missed window fails at once, without waiting for the timer.

### Sticky Note Peel — `sticky-peel` ☑
- Verb: **"PEEL!"** · Gesture: flick · Base duration: 4 s · Timeout = fail · Background: bubblegum `#FF77C8`
- Scene: a monitor edge covered by 1–3 passive-aggressive sticky notes ("WHO ATE MY YOGURT", "Per my last note…").
- Goal: flick every note off, upward and fast.
- Win: all notes peeled cleanly.
- Fail: pulling a note too slowly tears it, or time runs out. (Short taps and sideways or downward moves do nothing.)
- Difficulty: 1 → 3 notes, and the needed speed rises (about 500 → 800 px/s). Early on, a chevron arrow shows "up, fast".
- Satisfying finish: the last note peels with a crisp *thwip*, curls and flutters away; the surface underneath shines, spotless.
- Sounds: `note_grab`, `note_peel` (pitch rises per note), `note_tear`, `success_jingle`.
- Success lines: "No residue. No regrets.", "Message received. And removed.", "Smooth operator."
- Desktop note: click on a note, drag up quickly and release. You must start the flick on a note (generous area).
- Assets: `board` 1024 × 768 top-left · `note_yellow` / `note_pink` / `note_blue` 240 × 240 top-centre (they bend from the top)
  · `note_torn` 240 × 140 centre. *(Note text is drawn with the font.)*
- **As built:** notes = `lerp(1, 3, difficulty)`, capped at `floor(1.3 × timer seconds)` (2 at speed 1.75 and above). A peel needs 80 px of
  upward travel at ≥ `lerp(500, 800)` px/s (measured over the last 0.12 s, so pausing first is fine); 150 px at lower speed tears.

### Highlighter — `highlighter` ☑
- Verb: **"HIGHLIGHT!"** · Gesture: trace · Base duration: 5 s · Timeout = fail · Background: indigo `#3D5AFE`
- Scene: a printed memo full of dull grey sentences; one important one ("FREE CAKE AT 3 PM") is in black with a red arrow in the margin.
- Goal: highlight that sentence from start to end, and nothing else.
- Win: ≥ 90 % of the sentence's length covered (one stroke or several).
- Fail: the ink strays onto another line or well past the sentence, or time runs out.
- Difficulty: lines get tighter (allowed wobble ±40 → ±24 px) and, late in the day, the sentence starts in the middle of a line.
- Satisfying finish: the yellow ink glows left to right, the sentence lifts off the page, big and proud, and the cap clicks onto the pen.
- Sounds: `marker_squeak` (looping, follows stroke speed), `marker_cap`, `marker_oops`, `success_jingle`.
- Success lines: "Key takeaway: you.", "Very important. Very yellow.", "Nobody will miss that."
- Desktop note: click-drag. **On touch, the pen tip sits 60 px above the finger** so the ink stays visible; with a mouse it is at the cursor.
- Assets: `memo_page` 820 × 600 centre · `marker` 80 × 220 bottom-centre (tip) · `marker_cap` 60 × 80 centre · `margin_arrow` 80 × 60 centre.
  *(Sentences and ink are drawn by the game.)*
- **As built:** allowed overshoot at either end 80 → 40 px; 50 px of ink outside the zone (in total) fails. Mid-line sentences
  (with a grey "Also:" / "P.S." before them) from difficulty 0.65. Early in the day a dashed underline shows the stroke.

### Signature Line — `signature` ☑
- Verb: **"SIGN!"** · Gesture: trace · Base duration: 5 s · Timeout = fail · Background: orange `#FF8A1E`
- Scene: a contract with a dotted signature box; inside it a faint dotted squiggle with a green start dot and a flag at the end.
- Goal: trace the squiggle from start to end without leaving the box.
- Win: ≥ 90 % of the squiggle traced in order, ending at the flag.
- Fail: the ink leaves the box, or time runs out. Lifting the finger is fine: continue from where you stopped.
- Difficulty: the squiggle gets more loops, the allowed distance from it narrows (60 → 36 px) and the box gets a bit tighter.
- Satisfying finish: your line turns glossy ink, a flourish underline draws itself, an "APPROVED" stamp lands and the contract slides
  into a folder.
- Sounds: `pen_scratch` (looping, follows speed), `signature_flourish`, `ink_blot`, `stamp_thunk`, `success_jingle`.
- Success lines: "Legally binding. Probably.", "What a signature.", "Autograph hunters take note."
- Desktop note: click-drag along the dots.
- Assets: `contract` 760 × 620 centre · `fountain_pen` 60 × 220 bottom-centre (tip) · `ink_blot` 140 × 120 centre
  · `folder` 820 × 300 bottom-centre · `stamp_approved` 280 × 130 centre. *(The squiggle and ink are drawn by the game.)*
- **As built:** 2 → 4 loops, reduced if the path would need more than 420 px per second of timer. Ink starts only at the green dot and
  you advance by passing near the next points, so shortcuts don't count. Win at 96 % of the path.
  **Added:** on touch the nib sits 50 px above the finger (as in Highlighter).

### Tape Dispenser — `tape-dispenser` ☑
- Verb: **"TAPE!"** · Gesture: drag · Base duration: 4 s · Timeout = fail · Background: lime `#A6E22E`
- Scene: a top-down cardboard box with a gap between its flaps; a tape dispenser waits at the left end.
- Goal: in one motion, drag the tape along the seam past the right edge, then pull down to snap it off.
- Win: the tape reaches past the edge and is then pulled down ≥ 60 px.
- Fail: the tape wanders off the seam (goes crooked), or time runs out. Letting go early just peels it back so you can retry.
- Difficulty: the allowed wobble narrows (±80 → ±45 px) and late in the day the seam sits at a slant (up to 12°).
- Satisfying finish: a loud *SNAP*, a shine runs along the smooth tape, the box does a happy hop and a "FRAGILE" sticker slaps on.
- Sounds: `tape_pull` (looping screech, pitch follows speed), `tape_snap`, `tape_oops`, `success_jingle`.
- Success lines: "Sealed with confidence.", "Not a single bubble.", "That box is going places."
- Desktop note: click on the dispenser, drag right, then down.
- Assets: `box_top` 700 × 460 centre · `dispenser` 220 × 180 centre · `tape_end` 40 × 100 centre · `sticker_fragile` 220 × 90 centre.
  *(The tape strip is drawn by the game.)*
- **As built:** the stroke must start within 130 px of the dispenser. Crooked is checked until just before the far edge; past the edge a
  chevron says "now pull down". Slant (either direction) above difficulty 0.55.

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
