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
- Scene: an office coffee machine above a mug. The mug has one fill line to aim for.
- Goal: hold to pour and release when the coffee reaches the line.
- Win: released with the coffee level at the line, give or take a small tolerance.
- Fail: released too early (well below the line), overflowing (it spills over the brim), or time runs out without a pour.
- Difficulty: the tolerance gets smaller and the pour rate faster. Late in the day the pour rate wobbles slightly.
- Satisfying finish: the stream stops cleanly, a little steam curl rises, and the mug does a happy wiggle. If it lands exactly
  in the middle, a "PERFECT" sticker pops on.
- Sounds: `pour_loop` (pitch rises as the mug fills, like a real pour), `pour_stop`, `spill_splash`, `success_jingle`.
- Success lines: "Barista-grade.", "Fuel acquired.", "That's the good stuff."
- Desktop note: hold the mouse button anywhere on screen.
- **As built:** the line sits at a random 62–78 % of the mug; releasing within ±5.5 % → ±4 % of it wins (the tolerance isn't drawn; tightened from ±10 → ±6.5 % after user testing, 2026-12-01).
  Filling the whole mug takes `lerp(2.4, 1.6, difficulty)` s, capped so the line is reached within ~65 % of the timer. Release window
  ≈ 260 ms early, 130 ms late in the day. Wobble above difficulty 0.7. One attempt: releasing outside the tolerance fails; a touch
  that pours under 4 % is ignored (accidental tap). Still holding when time runs out = fail. The line glows while the level is close
  enough only below difficulty 0.5. PERFECT within the middle ~⅓ of the tolerance (at least ±1.4 %).
  **Changed after playtest:** one line instead of a dashed band; the machine lost its coloured buttons and face.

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
  *(Note text is drawn with the font; the ripped-off piece is cut from the note's own sprite.)*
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
- Desktop note: click-drag. The ink goes exactly under the finger or cursor (changed 2026-12-01: a 60 px lift on touch looked misaligned in user testing).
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
  The ink goes exactly under the finger (a 50 px lift on touch was removed after user testing, 2026-12-01).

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

Five small puzzles you can read at a glance: **fit, route, connect, aim, feed.** Through a Wednesday the speed goes 1.30 → 1.90,
so every game must also be winnable on the shortest timer (`baseDuration / speed`, never under 2 s).

### Calendar Tetris — `calendar-tetris` ☑
- Verb: **"SCHEDULE!"** · Gesture: drag · Base duration: 5 s · Timeout = fail · Background: coral `#FF7A6B`
- Scene: a week calendar crammed with colourful meetings, with a new meeting block waiting beside it.
- Goal: drag the block into the free slot that fits it.
- Win: the block is released mostly over the gap that fits it (it snaps in).
- Fail: releasing it on top of other meetings ("Double booked!"), or time out. Letting go outside the calendar just sends it back.
- Difficulty: the block grows from 1 to 3 hours, and later in the day there are decoy gaps that are too small.
  Early on, the right gap pulses.
- Satisfying finish: the block clicks in like the last puzzle piece, a wave of ticks runs across the week and a "BOOKED" stamp lands.
- Sounds: `block_pickup`, `block_snap`, `double_booked`, `stamp_thunk`, `success_jingle`.
- Success lines: "Fully booked. Fully smug.", "Fits like a glove.", "Your afternoon is gone. Well done."
- Desktop note: click-drag.
- Assets: `calendar` 780 × 580 centre · `meeting_block` 130 × 90 top-left (stretched to the block's length) · `tick_small` 48 × 48 centre
  · `stamp_booked` 260 × 130 centre. *(Meeting names and the grid contents are drawn by the game.)*
- **As built:** the block floats 36 px above the finger. It fits if ≥ 50 % of it is over the gap; less than 35 % over the calendar returns it to the tray. A dashed outline shows where it would land. Length 1 / 2 / 3 hours by thirds of the day; decoy gaps (1–2) once the block is 2+ hours.

### Cable Untangle — `cable-untangle` ☑
- Verb: **"PLUG IN!"** · Gesture: drag · Base duration: 5 s · Timeout = fail · Background: slate blue `#46588C`
- Scene: the jungle behind a desk: your loose plug on the left, its matching socket on the right, other cables hanging in between.
- Goal: drag the plug to the socket without touching another cable.
- Win: the plug reaches the socket.
- Fail: the plug touches a cable (sparks), or time out. Lifting the finger is fine: the plug stays and you can pick it up again.
- Difficulty: 1 → 3 cables with narrower openings; late in the day one cable sways slowly.
- Satisfying finish: a solid *clunk*, a glow of power runs back along your cable and a little monitor boots up with a happy face.
- Sounds: `plug_pickup`, `plug_clunk`, `spark_zap`, `power_on`, `success_jingle`.
- Success lines: "Have you tried plugging it in? You have.", "IT could never.", "Connected. Emotionally too."
- Desktop note: click-drag the plug.
- Assets: `desk_back` 1024 × 768 top-left · `plug` 140 × 90 centre · `socket` 150 × 150 centre · `spark` 140 × 140 centre
  · `monitor_mini` 200 × 160 centre. *(Cables are drawn by the game.)*
- **As built:** each obstacle is a pair of cables (above and below) with an opening of 260 → 175 px; 1 / 2 / 3 obstacles; the last one sways ±45 px above difficulty 0.7. Only the plug collides (34 px radius); Grab within 100 px; on touch the plug rides 70 px above the finger.
  **Changed after playtest:** your cable now lies along the path you drag the plug (instead of a fresh curve behind it), so it threads the
  openings. Dragging back over it reels the loop in; a swaying cable nudges it along.

### Box & Arrow — `box-arrow` ☑
- Verb: **"CONNECT!"** · Gesture: trace · Base duration: 4 s · Timeout = fail · Background: purple `#9B4DFF`
- Scene: a whiteboard with a box saying IDEA, a box saying PROFIT, and distracting boxes in between.
- Goal: draw one line from IDEA to PROFIT without running through any other box.
- Win: a stroke that starts in IDEA and ends in PROFIT, touching no other box.
- Fail: the line enters another box, or time out. Letting go early wipes the line so you can try again.
- Difficulty: 0 → 3 obstacle boxes ("MEETING", "PIVOT", "???"); late in the day PROFIT drifts slowly.
- Satisfying finish: your wobbly line snaps into a crisp arrow, a profit graph rockets up out of the box and coins rain.
- Sounds: `chalk_draw` (looping, follows speed), `arrow_snap`, `coin_shower`, `board_oops`, `success_jingle`.
- Success lines: "Step 2: solved.", "Investors are weeping.", "That's a business model."
- Desktop note: click-drag from IDEA.
- Assets: `whiteboard` 900 × 620 centre · `box_idea` 200 × 130 centre · `box_profit` 220 × 140 centre · `box_other` 190 × 120 centre
  · `arrow_head` 80 × 80 centre (points right) · `coin` 56 × 56 centre. *(Box labels for the obstacles and the line are drawn by the game.)*
- **As built:** 0 → 3 obstacle boxes at separate heights; PROFIT drifts ±70 px above difficulty 0.75. **Differs from the draft:** it wins the moment the line reaches PROFIT (no need to lift).

### Paper Toss — `paper-toss` ☑
- Verb: **"TOSS!"** · Gesture: flick · Base duration: 5 s · Timeout = fail · Background: sky `#5CCBFF`
- Scene: a crumpled paper ball in the foreground and a bin across the office, off to one side.
- Goal: flick the ball toward the bin.
- Win: one ball lands in the bin.
- Fail: you miss with all 3 balls, or time out.
- Difficulty: the bin shrinks a little, stands further to the side and forgives less.
- Satisfying finish: *swish*, the bin wobbles, confetti paper bursts out and "NOTHING BUT BIN" slams in.
- Sounds: `paper_crumple`, `paper_whoosh`, `bin_swish`, `paper_miss`, `success_jingle`.
- Success lines: "Nothing but bin.", "The office goes wild. Quietly.", "Wasted talent. Literally."
- Desktop note: click on the ball, swipe toward the bin and release.
- Assets: `office_floor` 1024 × 768 top-left · `paper_ball` 110 × 110 centre · `bin_back` 220 × 260 bottom-centre
  · `bin_front` 220 × 200 bottom-centre.
- **As built:** only the swipe's direction counts (at least 40 px, upward); the ball always flies as far as the bin, at any speed.
  It follows the finger a little while held. The bin stands 140–220 px left or right of centre; a throw counts within 78 → 52 px of it.
  "FLICK IT!" shows below difficulty 0.3.
  **Changed after playtest:** the fan, the wind and the dotted aiming line were removed, because this was one of the hardest games. It then felt too easy, so the margin shrank from 125 → 90 px.

### Paper Shredder — `paper-shredder` ☑
- Verb: **"SHRED!"** · Gesture: drag · Base duration: 5 s · Timeout = fail · Background: raspberry `#D7385E`
- Scene: a stack of "CONFIDENTIAL" documents above a hungry shredder, while the boss's shadow creeps closer to the office door.
- Goal: drag every confidential page down into the shredder.
- Win: all confidential pages shredded.
- Fail: time out (the boss walks in), or, late in the day, shredding the green "PAYSLIP — KEEP" page.
- Difficulty: 2 → 4 pages, scattered more; the keep page appears above difficulty 0.65.
- Satisfying finish: the last page goes down with a long crunch, ribbons of paper pour out, and the shredder burps. The boss peeks in
  to find nothing at all.
- Sounds: `page_pickup`, `shred_crunch`, `shredder_burp`, `boss_gasp`, `success_jingle`.
- Success lines: "What documents?", "Deniability: achieved.", "Confetti for the legal team."
- Desktop note: click-drag a page down onto the slot.
- Assets: `shredder` 460 × 300 bottom-centre · `page_secret` 220 × 280 centre · `page_keep` 220 × 280 centre · `strips` 380 × 220 top-centre
  · `door_boss` 240 × 420 bottom-centre. *(The shadow creeping in is drawn by the game.)*
- **As built:** pages = `lerp(2, 4, difficulty)`, capped at `floor(1.6 × timer seconds)` (3 at speed 2.2). **Differs from the draft:** the shredder grabs a held page as soon as it is over the mouth (no need to let go). Payslip from difficulty 0.65. "AHA!" appears at time-out.

## THURSDAY — Day 4 · Sneaky & social (base speed 1.45)

Five little social crimes: **mash, creep, fidget, pick, wait.** Through a Thursday the speed goes 1.45 → 2.05, so every game
must also be winnable on the shortest timer (`baseDuration / speed`, never under 2 s).

### Elevator Close — `elevator-close` ☑
- Verb: **"CLOSE!"** · Gesture: tap · Base duration: 4 s · Timeout = fail · Background: emerald `#1FA37A`
- Scene: seen from inside the lift: two sliding doors, a big close-door button, and an over-friendly coworker jogging toward you, waving.
- Goal: jab the close button until the doors shut.
- Win: the doors are fully shut before the coworker arrives (at 85 % of the timer).
- Fail: the coworker gets a hand in ("Hold the door!"), or time out. Each tap closes the doors a notch; they slide back open slowly if you stop.
- Difficulty: 5 → 9 taps (capped by what the timer allows, about 4 per second). Above 0.65 an OPEN button sits beside CLOSE and
  the two sometimes swap places; tapping OPEN pushes the doors back two notches.
- Satisfying finish: the doors meet with a weighty *shunk*, a soft *ding*, the floor number ticks up and you do a tiny relieved slump.
  The coworker's muffled face squashes against the gap just too late.
- Sounds: `button_jab` (rises with each tap), `doors_shut`, `elevator_ding`, `hold_the_door`, `success_jingle`.
- Success lines: "Alone at last.", "You saw nothing. They saw nothing.", "Small talk: dodged."
- Desktop note: click repeatedly, or mash Space.
- Assets: `lift_inside` 1024 × 768 top-left · `door_panel` 260 × 560 top-left (mirrored for the other side) · `button_close` / `button_open`
  160 × 160 centre · `coworker_jog` 260 × 380 bottom-centre · `coworker_squash` 200 × 300 bottom-centre.
- **As built:** taps = `lerp(5, 9, difficulty)`, capped at 4 per second before the coworker arrives. Doors start sliding back after 0.3 s without a tap
  (1.5 notches per second). OPEN appears from difficulty 0.65, starts above or below CLOSE at random and swaps once, at 38–55 % of the way. Early in the day a
  pulsing ring says "TAP TAP!". Your own character stands in the corner of the lift.

### Last Pizza Slice — `last-pizza` ☑
- Verb: **"GRAB!"** · Gesture: hold · Base duration: 5 s · Timeout = fail · Background: rust `#B5562B`
- Scene: a break-room table with one slice left in the box, your hand at the bottom edge, and coworkers behind the table looking away.
- Goal: hold to sneak your hand to the slice; let go whenever someone looks.
- Win: the hand reaches the slice.
- Fail: holding while anyone is looking ("Caught!"), or time out. Letting go freezes the hand where it is.
- Difficulty: 1 → 3 coworkers, longer looks, and above 0.7 a fake-out (a head twitches but doesn't turn). A "?" bubble always warns
  0.25 s before a real look, and there is a 0.15 s grace to let go. Reaching takes about 35 % of the timer in total, and the looks are
  scheduled so there is always enough unwatched time.
- Satisfying finish: you snatch the slice, a long cheese string stretches and *snaps*, a happy chomp, and the coworkers stare at the empty box.
- Sounds: `sneak_creep` (looping while the hand moves), `uh_oh`, `caught_gasp`, `cheese_stretch`, `chomp`, `success_jingle`.
- Success lines: "Finders, keepers.", "Stealth lunch.", "Nobody saw. Everybody knows."
- Desktop note: hold the mouse button anywhere, or hold Space.
- Assets: `breakroom` 1024 × 768 top-left · `pizza_box` 420 × 300 centre · `slice` 160 × 180 centre · `hand_sneaky` 180 × 420 top-centre
  · `head_away` / `head_look` 220 × 240 bottom-centre. *(The cheese string and "?" bubble are drawn by the game.)*
- **As built:** reaching takes 35 % of the timer. Looks last 0.4 → 0.62 s (never more than 17 % of the timer); one look below difficulty 0.35 or on timers
  under 2.8 s, otherwise two. Coworkers: 1 / 2 / 3 by thirds. Red screen edges while someone is watching. The coworkers are one drawing repeated.
  **Added:** releasing Space stops the hand (the runner now passes key releases to games).

### Fake Busy — `fake-busy` ☑
- Verb: **"LOOK BUSY!"** · Gesture: drag · Base duration: 5 s · **Timeout = win** · Background: olive `#7A8B2E`
- Scene: a desk with a mousepad and mouse, and a monitor showing your chat status: a big green "Active" dot with a ring draining around it.
- Goal: keep wiggling the mouse so your status never turns Away.
- Win: still Active when time runs out.
- Fail: the ring empties ("Away"). Holding still or lifting the finger both drain it; moving refills it.
- Difficulty: the ring empties faster (1.0 s → 0.6 s of stillness), tiny jitters stop counting, and above 0.6 the mousepad shrinks
  (movement only counts on the pad). Every game starts with a 0.6 s grace.
- Satisfying finish: the dot pulses a glorious green, a stack of fake charts fills the screen, the boss walks past and gives a thumbs up.
- Sounds: `mouse_wiggle` (looping, follows speed), `status_warning`, `status_away`, `boss_approve`, `success_jingle`.
- Success lines: "Employee of the wiggle.", "So productive. Allegedly.", "Status: thriving."
- Desktop note: click-drag the mouse around the pad.
- Assets: `desk_busy` 1024 × 768 top-left · `mousepad` 440 × 300 centre · `mouse_device` 120 × 160 centre · `status_active` / `status_away`
  180 × 180 centre · `boss_thumbs` 240 × 340 bottom-centre. *(The draining ring and charts are drawn by the game.)*
- **As built:** "moving" = the pointer covered at least 18 → 52 px within the last 0.2 s, on the pad (30 px margin). The ring empties in 1.0 → 0.6 s and refills
  in about 0.3 s. The grace is 0.6 s, or a quarter of the timer if that is shorter. The pad shrinks to 65 % above difficulty 0.6. On touch the mouse
  sits 56 px above the finger.
  **Changed after playtest:** `mouse_wiggle` is now a slow, soft swoosh that swells about 1.3 times a second.

### Send a Heart — `send-heart` ☑
- Verb: **"REACT!"** · Gesture: tap · Base duration: 4 s · Timeout = fail · Background: hot pink `#FF3D8B`
- Scene: a team chat with a few messages; your work crush, Sam, is pinned at the top with a heart, and the boss's message sits right next to Sam's.
- Goal: tap Sam's message to send it a heart.
- Win: one tap on any message from Sam.
- Fail: hearting anyone else (the boss replies "…?"), or time out.
- Difficulty: 3 → 5 messages. Above 0.4 new messages arrive and push the list up; above 0.7 a lookalike coworker with a similar
  avatar joins. Pushes never happen in the last 0.25 s before the timer ends, and rows stay at least 90 px tall.
- Satisfying finish: a heart pops onto the message and multiplies into floating hearts, Sam types "…" and sends back a ☺.
- Sounds: `message_pop`, `heart_pop`, `heart_return`, `awkward_ping`, `success_jingle`.
- Success lines: "Subtle. Very subtle.", "Sam reacted back!", "HR has no notes."
- Desktop note: click.
- Assets: `chat_window` 760 × 640 centre · `avatar_crush` / `avatar_boss` / `avatar_twin` / `avatar_other` 100 × 100 centre
  · `heart_big` 120 × 110 centre. *(Message text and bubbles are drawn by the game.)*
- **As built:** messages = `lerp(3, 5, difficulty)`. One push at 45 % of the timer above difficulty 0.4; pushes at 34 % and 60 % above 0.7. Sam starts low
  enough never to be pushed off, next to the boss (pushes keep them together). The lookalike is Stan (glasses, no heart eyes). Sam's reply pops up beside
  the chat window, so no message gets covered.

### End the Call — `end-call` ☑
- Verb: **"HANG UP!"** · Gesture: timing · Base duration: 5 s · Timeout = fail · Background: night navy `#2B2D5E`
- Scene: a video call grid; the host's speech bubble works through "Any other questions?… No?… Great!" above a red end-call button.
- Goal: tap the red button right after "Great!".
- Win: one tap while the "Great!" window is open.
- Fail: tapping early ("Leaving so soon?"), missing the window (someone says "Actually, one more thing"), or time out.
- Difficulty: the window shrinks 0.9 s → 0.45 s, and the pauses between lines get irregular. Above 0.65 there is a fake-out
  ("Grea… t question, Alex") before the real "Great!". "Great!" always lands at 45–70 % of the timer.
- Satisfying finish: the video tiles blink off one by one, the window collapses like an old TV, and a cosy "You left the meeting" with a
  steaming mug. Within the first 0.15 s of the window: `sticker_perfect`.
- Sounds: `call_blah` (mumble per line), `call_great`, `hang_up_click`, `tile_blink`, `one_more_thing`, `success_jingle`.
- Success lines: "Freedom.", "First one out. Champion.", "That could have been an email."
- Desktop note: click, or press Space.
- Assets: `call_window` 860 × 620 centre · `caller_host` / `caller_a` / `caller_b` / `caller_c` 240 × 180 centre
  · `end_button` 150 × 150 centre · `mug_cosy` 180 × 200 centre. *(Speech bubbles are drawn by the game.)*
- **As built:** "Great!" lands at 45–70 % of the timer (60–70 % with the fake-out); the window is also cut short if the timer would end first. A missed window
  fails at once: the host's bubble changes to "Actually, one more thing" and "Trapped!" appears.

## FRIDAY — Day 5 · Hardware & special inputs (base speed 1.60)

Five bits of stubborn office hardware: **speed, force, breath, patience, release.** Through a Friday the speed goes 1.60 → 2.20,
so every game must also be winnable on the shortest timer (`baseDuration / speed`, never under 2 s).

**Week ending:** Friday keeps the usual 3 shuffled passes, and the third pass is reordered so that **Turn the Clock is game 15**.
It still shows up earlier in the day as a normal game.

### Swipe the Magnet Card — `swipe-card` ☑
- Verb: **"SWIPE!"** · Gesture: swipe · Base duration: 5 s · Timeout = fail · Background: steel blue `#3A7CA5`
- Scene: a chunky card reader with a long slot across the screen, your badge waiting at its left end, and a speed gauge with a green zone.
- Goal: drag the badge through the slot at the right speed.
- Win: one full pass whose average speed is inside the green zone.
- Fail: time runs out. A pass that is too fast or too slow beeps ("TOO FAST!") and the badge slides back for another try, as does letting go early.
- Difficulty: the green zone narrows (about 500–1500 → 750–1150 px/s). Above 0.65 the slot is worn: the zone moves faster or slower for each game,
  and the gauge is the only clue.
- Satisfying finish: the light turns green, a double *BEEP*, the door behind swings open onto a golden evening and a "GRANTED" stamp lands.
- Sounds: `card_slide` (looping, follows speed), `reader_ok`, `reader_nope`, `door_open`, `success_jingle`.
- Success lines: "First try. Allegedly.", "Smooth as a Friday.", "Access: granted. Respect: earned."
- Desktop note: click the badge, drag right and release.
- Assets: `reader_back` 860 × 300 centre · `reader_front` 860 × 140 centre (covers the lower half of the card) · `badge_swipe` 220 × 150 centre
  · `door_evening` 360 × 420 bottom-centre. *(The gauge and light are drawn by the game.)*
- **As built:** the badge travels 624 px; the zone is judged on the average speed of the whole pass. Worn reader above difficulty 0.65
  shifts the zone by ×0.85–1.2. Grab within 160 px of the badge. Chevrons show the direction before the first try.

### Revive the Pen — `revive-pen` ☑
- Verb: **"DRAW!"** · Gesture: rub · Base duration: 4 s · Timeout = fail · Background: mustard `#E0A100`
- Scene: a scrap of paper with a half-written word ("WEEK…") where the ink ran out, and a ballpoint pen that follows the finger.
- Goal: draw with the pen until the ink comes back. Any shape, any pace.
- Win: the ink meter is full.
- Fail: time runs out.
- Difficulty: a longer line needed (about 1200 → 2200 px, capped by the timer).
- Satisfying finish: the pen finishes the word by itself, WEEKEND, underlines it proudly and does a little bow.
- Sounds: `dry_scratch` (looping), `ink_return`, `signature_flourish`, `success_jingle`.
- Success lines: "It lives!", "Never give up on a pen.", "Ink-redible."
- Desktop note: click-drag to draw. The ink goes exactly under the finger (a 60 px lift on touch was removed after user testing, 2026-12-01).
- Assets: `scrap_paper` 760 × 540 centre · `ballpoint` 60 × 240 bottom-centre (tip). *(The word and ink are drawn by the game.)*
- **As built:** ink needed = `lerp(1200, 2200)` px, capped at 600 px per second of timer; the meter never drains. "DRAW ANYTHING!" shows until
  the first movement.
  The first 35 % of the drawing leaves no mark at all (only the meter rises); after that blue blips grow into a solid line.
  **Changed after playtest:** the first version needed fast scribbling (with a speed threshold and a leaking meter), which was hard to understand.

### Dust the Keyboard — `dust-keyboard` ☑
- Verb: **"BLOW!"** · Gesture: mic (fallback rub / Space) · Base duration: 5 s · Timeout = fail · Background: grape `#5B2A86`
- Scene: a big keyboard buried in crumbs, with a "BLOW" wind meter when the mic is on, or "RUB or SPACE" when it isn't.
- Goal: clear the crumbs.
- Win: ≥ 90 % of the crumbs gone.
- Fail: time runs out.
- Difficulty: more crumbs, and above 0.6 a few sticky ones that need extra puff.
- Satisfying finish: the last crumbs whirl away, the keys light up in a rainbow wave and clatter happily.
- Sounds: `wind_gust` (looping), `crumb_scatter`, `keys_clatter`, `success_jingle`.
- Success lines: "Crumb-free zone.", "Your keyboard can breathe.", "Lunch evidence: destroyed."
- Desktop note: **all three work at once**, so the mic is never required: blow, drag back and forth over the keys, or mash Space.
- Mic behaviour: on starting the game (the first press of START) a card asks "Use the microphone?" with **Allow** and **No thanks**, so the
  browser prompt never appears in the middle of a timer. Only loudness is measured; nothing is recorded, stored or sent. Without permission or HTTPS the game simply
  shows the fallback. Games call `api.mic.listen()` for a level (0–1) and never touch the browser themselves. A dev readout shows the live level for tuning, and the Blow Lab (`?dev&blow`) tunes every microphone setting live on the device.
- Assets: `keyboard` 880 × 400 centre · `crumb_a` / `crumb_b` / `crumb_c` 48 × 48 centre. *(Wind streaks and the key lights are drawn by the game.)*
- **As built:** 40 → 70 crumbs; sticky ones (pink dot) are the first 16 % above difficulty 0.6. Space clears all crumbs in 5 → 8 presses
  (never more than 3.2 per second of timer). Full-strength blowing needs 40 % of the timer. Rubbing clears a 105 px brush.
  The microphone is only open while this game is on screen, with a low-pass filter so the game's own sounds are mostly ignored.
  **Changed after user testing (2026-12-01):** about 25× more sensitive (full blow at 0.006 above the room noise instead of 0.16),
  because on the iPad even hard blowing barely registered (3× and 10× were still too little). The low-pass is 2000 Hz (was 500),
  blowing counts from level 0.1 (was 0.12), its effect follows √level, and full blowing clears the board in 30 % of the timer (was 40 %).

### Printer Jam — `printer-jam` ☑
- Verb: **"UNJAM!"** · Gesture: drag · Base duration: 5 s · Timeout = fail · Background: brick `#C1292E`
- Scene: a groaning printer with a crumpled sheet sticking out of its slot and a blinking "PAPER JAM" screen.
- Goal: wiggle the sheet left and right while pulling it down.
- Win: the sheet is fully out.
- Fail: yanking straight down too hard tears it, or time runs out. Each left-right wiggle frees a bit more; letting go keeps what you've freed.
- Difficulty: 4 → 8 wiggles (capped by the timer), and a harder pull tears more easily. Early on, a zig-zag arrow shows the motion.
- Satisfying finish: the sheet slides free in one smooth *shhhhp*, perfectly flat, and the printer purrs and prints a smiley.
- Sounds: `paper_creak`, `paper_free`, `paper_rip`, `printer_purr`, `success_jingle`.
- Success lines: "You are the IT department now.", "Not a single tear.", "PC LOAD: HAPPY."
- Desktop note: click the sheet and drag in a zig-zag.
- Assets: `printer_body` 760 × 420 centre · `jam_sheet` 320 × 380 top-centre · `jam_sheet_torn` 320 × 200 top-centre · `print_smiley` 260 × 220 top-centre.
- **As built:** swings = `lerp(4, 8)`, capped at 2.8 per second of timer; a swing is 50 px the other way. Tearing: ≥ 100 px nearly straight
  down at ≥ 1500 → 1000 px/s. You can drag anywhere. Dots at the right show progress.

### Turn the Clock — `turn-clock` ☑
- Verb: **"TURN!"** · Gesture: drag · Base duration: 5 s · Timeout = fail · Background: sunset `#FF6B35`
- Scene: a huge wall clock reading earlier in the afternoon, with a marked 5 and a bag already packed beneath it.
- Goal: drag the hour hand round to 5 PM and let go.
- Win: released within the 5 o'clock zone.
- Fail: time runs out. Releasing early leaves the hand where it is; going past 5 is fine, just drag it back.
- Difficulty: the hand starts further back (2 PM → 11 AM) and the zone narrows (±12° → ±6°). Above 0.65 the hand is stiff and lags the finger.
- Satisfying finish: *DING*, the clock face turns into a setting sun, confetti pours, the bag leaps up and "WEEKEND!" slams in.
  Mid-week appearances say "HOME TIME!".
- Sounds: `clock_ratchet` (one click per step, rising), `clock_ding`, `confetti_pop`, `success_jingle`.
- Success lines: "Time flies when you push it.", "See you Monday.", "Clocked out. Spiritually."
- Desktop note: click-drag around the clock.
- Assets: `wall_clock` 520 × 520 centre · `hand_hour` 36 × 190 bottom-centre · `hand_minute` 24 × 230 bottom-centre · `work_bag` 240 × 200 bottom-centre.
- **As built:** the hand starts at 2 PM → 11 AM; the zone is ±12° → ±6° and shown as a green wedge. The hand turns as far as the finger circles
  (grab within 340 px of the centre). Stiff above difficulty 0.65. `finale: true` makes it game 15.
