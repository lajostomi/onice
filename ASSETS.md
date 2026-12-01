# ASSETS.md — Exact asset list

**This is the drawing checklist.** Claude Code keeps it in sync with the code: every sprite and sound the game loads is listed here,
and nothing listed here is unused.

## How replacing art works
- Every sprite currently exists as an **SVG made by Claude** at the size below (logical px, 1024×768 screen).
- To replace one with your own drawing: export a **PNG at 2× the listed size** with a transparent background,
  name it **exactly** like the SVG (`monitor.png` next to `monitor.svg`), and drop it into the same folder. The game uses the PNG automatically.
- **Anchor** = the point the code positions and rotates the sprite around. Keep your drawing's key point there.
- Keep the thick black outline style (scale it 2× in your PNG: ~10 px lines at 2×).

## How replacing sounds works
- All sounds are synthesized in code. To replace one, put `<name>.mp3` (or `.wav`) into `assets/sounds/`. It's used automatically.
- Loops (marked 🔁) should loop seamlessly.

**See it all at once:** serve the game and open <http://localhost:8000/art-sheet.html>. It reads the tables in this file.

**The default look is the `pixel` style** ([assets/styles/README.md](assets/styles/README.md)). Pictures in
`assets/sprites/` are pixelated by it; a file of the same name in `assets/styles/pixel/` wins over them. So to change
how a sprite looks in the game, put your picture in the style folder (same sub-folder and name).
PNGs there only need the **listed size (1×)**: the style shrinks every picture to its chunky pixels anyway, so 2× only
makes the download bigger. (The photos were halved to 1× on 2026-12-01: 10 MB down to 2 MB, same look.)
Files there now: the drawn `ui/office_bg`, `coffee-pour/machine` and `last-pizza/slice`; the photos `ui/worker_*` (5);
the font `Jersey10-Regular.ttf`; and these photos made by `tools/cutout.html` from `art-source/`:
- people: `last-pizza/head_away`, `head_look`, `hand_sneaky`, `fake-busy/boss_thumbs`, `paper-shredder/door_boss`,
  `elevator-close/coworker_jog`, `coworker_squash`, `send-heart/avatar_*` (4), `end-call/caller_*` (4)
- objects: `coffee-pour/mug_back`, `mug_front`, `paper-toss/paper_ball`, `wipe-monitor/cloth`, `todo-list/pen`,
  `tidy-pens/` (the 4 pens and pencil), `revive-pen/ballpoint`, `signature/fountain_pen`, `highlighter/marker`,
  `marker_cap`, `tape-dispenser/dispenser`, `cable-untangle/plug`, `fake-busy/mouse_device`, `swipe-card/badge_swipe`,
  `dust-keyboard/crumb_*` (3), `printer-jam/jam_sheet`, `jam_sheet_torn`, `turn-clock/work_bag`
- payday: `ui/pay_envelope`, `pay_envelope_torn`, `pay_note`, `pay_coin`
- rotate screen: `ui/rotate_device`; badge screen: `ui/badge_card`

Status key: 🤖 Claude's placeholder · ✏️ hand-drawn by you

---

## Shared UI — `assets/sprites/ui/`

| File | Size (px) | Anchor | Notes | Status |
|---|---|---|---|---|
| `title_logo` | 700 × 260 | centre | The OnIce logo: a rocker switch (OFF / ON) followed by ICE | 🤖 |
| `button_start` | 320 × 100 | centre | Chunky button | 🤖 |
| `badge_reader` | 200 × 260 | centre | Wall card reader with a status light area | 🤖 |
| `badge_reader_light_red` | 40 × 40 | centre | Light: waiting | 🤖 |
| `badge_reader_light_green` | 40 × 40 | centre | Light: access granted | 🤖 |
| `badge_card` | 220 × 140 | centre | The magnet card, lanyard hole at top | 🤖 |
| `btn_menu` | 68 × 68 | centre | Corner button: sound and shake settings, quit | 🤖 |
| `btn_pause` | 68 × 68 | centre | The same button during a day: pause | 🤖 |
| `lock` | 90 × 110 | centre | Padlock on days that are still locked | 🤖 |
| `rotate_device` | 300 × 300 | centre | The tablet on the "Rotate your iPad" screen, upright (it turns). `index.html` shows the pixel-style PNG directly | 🤖 |
| `office_bg` | 1024 × 768 | top-left | Interstitial desk/office scene | 🤖 |
| `worker_idle` | 240 × 320 | bottom-centre | Player character, neutral | 🤖 |
| `worker_happy` | 240 × 320 | bottom-centre | Celebrating a win | 🤖 |
| `worker_sad` | 240 × 320 | bottom-centre | After a fail | 🤖 |
| `worker_burnt` | 240 × 320 | bottom-centre | Burnout screen (smoking, frazzled hair) | 🤖 |
| `worker_weekend` | 240 × 320 | bottom-centre | Friday 17:00 ending (sunglasses) | 🤖 |
| `coffee_full` | 64 × 64 | centre | Life: full cup | 🤖 |
| `coffee_empty` | 64 × 64 | centre | Life: empty cup | 🤖 |
| `clock_face` | 160 × 160 | centre | Office wall clock (HUD) | 🤖 |
| `clock_hand_hour` | 16 × 60 | bottom-centre | Pivot = clock centre | 🤖 |
| `clock_hand_minute` | 12 × 76 | bottom-centre | Pivot = clock centre | 🤖 |
| `timer_bar_frame` | 900 × 40 | centre | Progress-bar frame (the fill is drawn in code) | 🤖 |
| `day_banner` | 600 × 140 | centre | Ribbon behind "MONDAY" etc. | 🤖 |
| `lunch_sign` | 400 × 200 | centre | "LUNCH BREAK" sign | 🤖 |
| `stamp_done` | 260 × 140 | centre | Red "DONE" stamp | 🤖 |
| `sticker_perfect` | 160 × 160 | centre | "PERFECT" sticker | 🤖 |
| `fx_sparkle` | 64 × 64 | centre | Win particle | 🤖 |
| `fx_star` | 48 × 48 | centre | Win particle | 🤖 |
| `fx_puff` | 96 × 96 | centre | Dust/smoke puff | 🤖 |

**Payday screen** (in `assets/sprites/ui/` too):

| File | Size (px) | Anchor | Notes | Status |
|---|---|---|---|---|
| `pay_envelope` | 440 × 320 | centre | Bulging pay envelope; the game swells and shakes it | 🤖 |
| `pay_envelope_torn` | 440 × 240 | centre | The burst envelope that drops away | 🤖 |
| `pay_note` | 160 × 84 | centre | Invented play money (no real currency) | 🤖 |
| `pay_coin` | 56 × 56 | centre | Blank gold coin with a star | 🤖 |

**Drawing notes for the shared sprites** (these are what the code assumes):
- `button_start`, `day_banner`: draw them **blank**, the label is written by the game in the display font.
- `title_logo`, `lunch_sign`, `stamp_done`, `sticker_perfect`: the words are part of the drawing (my placeholders use a system font; yours can be lettered by hand).
- `badge_reader`: the dark square recess at the top is where the light sprites go. Light centre = reader centre + (0, −70).
- `badge_reader_light_*`: both lights must be the same size so one can replace the other.
- `clock_hand_*`: draw pointing **straight up** with the flat bottom on the pivot. The little centre cap is drawn by the game on top.
- `timer_bar_frame`: the middle must be **transparent** (the game draws the fill underneath). The opening is inset ~9 px from the outer edge.
- `office_bg`: keep the centre/top clear. The clock, worker and message are drawn on top.
- Worker poses are all the same canvas (240 × 320) with feet on the bottom edge, so they swap without jumping.
- `fx_puff` is tinted white; make it a soft cloud shape.

### App icons — `assets/icons/`
Made from the logo's switch by `node tools/make-icons.mjs`.

| File | Size (px) | Notes | Status |
|---|---|---|---|
| `icon-180.png` | 180 × 180 | Apple touch icon (no transparency) | 🤖 |
| `icon-192.png` | 192 × 192 | Manifest icon | 🤖 |
| `icon-512.png` | 512 × 512 | Manifest icon | 🤖 |

---

## Monday

### Wipe the Monitor — `assets/sprites/wipe-monitor/`
| File | Size (px) | Anchor | Notes | Status |
|---|---|---|---|---|
| `monitor` | 680 × 520 | centre | Monitor frame + stand, screen area left open (transparent) | 🤖 |
| `wallpaper` | 560 × 360 | top-left | Cheesy sunset desktop shown under the dust | 🤖 |
| `dust` | 560 × 360 | top-left | Dust texture; the code erases it where you rub | 🤖 |
| `smudge` | 120 × 100 | centre | Stubborn fingerprint smudge (late-day) | 🤖 |
| `cloth` | 140 × 110 | centre | Cleaning cloth following the finger | 🤖 |

Drawing notes: the **screen opening in `monitor` must stay transparent** and sit at (60, 50) with size 560 × 360 inside the 680 × 520 image —
`wallpaper` and `dust` (both 560 × 360, top-left) are drawn exactly there, underneath the frame. `dust` should be mostly opaque grey so the
wiping is visible (fingerprints and the smiley are part of the dust drawing). `smudge` is stamped onto the dust at random spots late in the day.
The brush that erases dust is about as wide as the cloth (128 px), so draw the cloth about that size.

### Tick the To-Do List — `assets/sprites/todo-list/`
| File | Size (px) | Anchor | Notes | Status |
|---|---|---|---|---|
| `notepad` | 540 × 660 | centre | Lined notepad with spiral top | 🤖 |
| `checkbox_empty` | 64 × 64 | centre | Hand-drawn box | 🤖 |
| `tick_mark` | 72 × 72 | centre | Checkmark (drawn on with a reveal animation) | 🤖 |
| `pen` | 60 × 220 | bottom-centre (tip) | Pen hovering near the finger | 🤖 |
*(Item text is rendered with the font, no assets. The finish also uses the shared `ui/stamp_done`.)*

Drawing notes: in `notepad`, the spiral and "TO-DO" heading sit in the top 160 px; the game writes the rows below that, with
checkboxes centred 98 px from the left edge and text starting 152 px from it. Keep ruled lines faint (row spacing varies).
`tick_mark` is revealed from left to right, so draw a check that reads in that direction. `pen` leans up and to the left in game.

### Tidy the Pens — `assets/sprites/tidy-pens/`
| File | Size (px) | Anchor | Notes | Status |
|---|---|---|---|---|
| `desk_top` | 1024 × 768 | top-left | Top-down desk surface | 🤖 |
| `case_back` | 320 × 200 | centre | Open pencil case, back half (drawn behind the pens) | 🤖 |
| `case_front` | 320 × 120 | centre | Front lip (drawn over the pens inside) | 🤖 |
| `case_closed` | 320 × 160 | centre | Zipped-up case (finish) | 🤖 |
| `pen_blue` | 40 × 220 | centre | | 🤖 |
| `pen_red` | 40 × 220 | centre | | 🤖 |
| `pen_black` | 40 × 220 | centre | | 🤖 |
| `pencil_yellow` | 40 × 220 | centre | | 🤖 |
| `highlighter_green` | 56 × 200 | centre | | 🤖 |

Drawing notes: draw all pens **upright with the tip at the bottom** (the game rotates them; in the case they lie flat, tip to the right;
shadows are drawn by code). `desk_top` covers the whole screen, so keep its middle calm. `case_front` must be transparent except the
two end pockets and the bottom rim, so the pens show through. `case_closed` should have its zip line about 54 px from the top and a
silhouette close to `case_back`'s; during the zip it is stretched to 1.3× height, then settles to its real size.

### Inbox Zero — `assets/sprites/inbox-zero/`
| File | Size (px) | Anchor | Notes | Status |
|---|---|---|---|---|
| `laptop` | 920 × 640 | centre | Laptop with open screen area | 🤖 |
| `email_work` | 600 × 120 | centre | Blue card, briefcase icon | 🤖 |
| `email_newsletter` | 600 × 120 | centre | Yellow card, envelope icon | 🤖 |
| `email_spam` | 600 × 120 | centre | Red card, "!!! FREE $$$" | 🤖 |
| `hint_arrow` | 80 × 80 | centre | Direction hint, rotated in code | 🤖 |
| `inbox_zero_sun` | 300 × 300 | centre | Smug sun for the empty inbox | 🤖 |
*(Sender names / subjects, the unread counter and the swipe legend are drawn by the game.)*

Drawing notes: in `laptop` the screen is the area x 148–772, y 30–536 of the 920 × 640 image; its top 70 px are the header bar with
"Inbox" on the left (the game draws the counter near the right end). Cards: icon within the left 125 px; leave the rest empty for text
and keep the right end clear for the hint arrow. `email_spam` includes the "!!! FREE $$$" lettering in its upper half; the game writes
the sender under it. `hint_arrow` must point **right** (the game rotates it).

### Coffee Pour — `assets/sprites/coffee-pour/`
| File | Size (px) | Anchor | Notes | Status |
|---|---|---|---|---|
| `machine` | 380 × 540 | bottom-centre | Office coffee machine, spout at the bottom | 🤖 |
| `mug_back` | 220 × 220 | bottom-centre | Mug interior (behind the coffee) | 🤖 |
| `mug_front` | 220 × 220 | bottom-centre | Mug outer wall + handle (over the coffee) | 🤖 |
| `steam` | 80 × 140 | bottom-centre | Steam curl (finish) | 🤖 |
| `spill` | 280 × 80 | centre | Puddle when overflowing | 🤖 |
*(The coffee stream, liquid level, droplets and fill line are drawn in code. The finish also uses `ui/sticker_perfect`.)*

Drawing notes: `machine` has its spout at the bottom centre (the stream starts there). Both mug images share one canvas: glass body
from x 24 to 166, rim at y 20, floor at y 204 (the handle goes right of the body, inside x 220). `mug_back` is the pale inside;
`mug_front` must be **see-through** (outline, handle and shine only) so the coffee shows.

---

## Tuesday

### Send the Email — `assets/sprites/send-email/`
| File | Size (px) | Anchor | Notes | Status |
|---|---|---|---|---|
| `compose_window` | 760 × 540 | centre | Email window with "New message", To and Subject lines in the top 186 px | 🤖 |
| `attachment_chip` | 460 × 90 | centre | File chip, icon left; the game writes the file name | 🤖 |
| `send_button` | 260 × 100 | centre | **Blank**, the game writes SEND | 🤖 |
| `paper_plane` | 180 × 120 | centre | Flies up to the right in the finish | 🤖 |

### Sticky Note Peel — `assets/sprites/sticky-peel/`
| File | Size (px) | Anchor | Notes | Status |
|---|---|---|---|---|
| `board` | 1024 × 768 | top-left | Monitor with a big plain screen (x 100–916, y 136–616) | 🤖 |
| `note_yellow` | 240 × 240 | **top-centre** | Blank note; sticky strip at the top | 🤖 |
| `note_pink` | 240 × 240 | top-centre | | 🤖 |
| `note_blue` | 240 × 240 | top-centre | | 🤖 |
*(Note text is drawn with the font.)*

### Highlighter — `assets/sprites/highlighter/`
| File | Size (px) | Anchor | Notes | Status |
|---|---|---|---|---|
| `memo_page` | 820 × 600 | centre | Blank memo; keep y 130–560 empty for the sentences | 🤖 |
| `marker` | 80 × 220 | bottom-centre (tip) | Highlighter pen, drawn upright (the game turns it) | 🤖 |
| `marker_cap` | 60 × 80 | centre | Clicks onto the tip in the finish | 🤖 |
| `margin_arrow` | 80 × 60 | centre | Points right | 🤖 |
*(Sentences and ink are drawn by the game.)*

### Signature Line — `assets/sprites/signature/`
| File | Size (px) | Anchor | Notes | Status |
|---|---|---|---|---|
| `contract` | 760 × 620 | centre | Keep y 290–540 empty for the signature box | 🤖 |
| `fountain_pen` | 60 × 220 | bottom-centre (nib) | Drawn upright | 🤖 |
| `ink_blot` | 140 × 120 | centre | Fail splat | 🤖 |
| `folder` | 820 × 300 | bottom-centre | Rises to swallow the contract | 🤖 |
| `stamp_approved` | 280 × 130 | centre | Green "APPROVED" (lettering part of the art) | 🤖 |
*(The box, dotted guide, flag, start dot and ink are drawn by the game.)*

### Tape Dispenser — `assets/sprites/tape-dispenser/`
| File | Size (px) | Anchor | Notes | Status |
|---|---|---|---|---|
| `box_top` | 700 × 460 | centre | Seam must run horizontally through the middle | 🤖 |
| `dispenser` | 220 × 180 | centre | Tape leaves it on the right, about 70 px right of centre, at mid height | 🤖 |
| `tape_end` | 40 × 100 | centre | Jagged cut end | 🤖 |
| `sticker_fragile` | 220 × 90 | centre | "FRAGILE" (lettering part of the art) | 🤖 |
*(The tape strip is drawn by the game.)*

## Wednesday

### Calendar Tetris — `assets/sprites/calendar-tetris/`
| File | Size (px) | Anchor | Notes | Status |
|---|---|---|---|---|
| `calendar` | 780 × 580 | centre | Week grid: 5 columns of 130 px from x 105, 5 rows of 90 px from y 105 | 🤖 |
| `meeting_block` | 130 × 90 | top-left | The new block, **blank**; stretched to 1–3 rows | 🤖 |
| `tick_small` | 48 × 48 | centre | Finish ticks | 🤖 |
| `stamp_booked` | 260 × 130 | centre | "BOOKED" (lettering part of the art) | 🤖 |
*(Meetings and their names are drawn by the game.)*

### Cable Untangle — `assets/sprites/cable-untangle/`
| File | Size (px) | Anchor | Notes | Status |
|---|---|---|---|---|
| `desk_back` | 1024 × 768 | top-left | Behind the desk | 🤖 |
| `plug` | 140 × 90 | centre | Prongs point right; cable enters on the left | 🤖 |
| `socket` | 150 × 150 | centre | Matches the plug colour | 🤖 |
| `spark` | 140 × 140 | centre | Fail zap | 🤖 |
| `monitor_mini` | 200 × 160 | centre | Happy screen in the finish | 🤖 |
*(All cables are drawn by the game.)*

### Box & Arrow — `assets/sprites/box-arrow/`
| File | Size (px) | Anchor | Notes | Status |
|---|---|---|---|---|
| `whiteboard` | 900 × 620 | centre |  | 🤖 |
| `box_idea` | 200 × 130 | centre | With the word IDEA | 🤖 |
| `box_profit` | 220 × 140 | centre | With the word PROFIT | 🤖 |
| `box_other` | 190 × 120 | centre | **Blank**; the game writes the label | 🤖 |
| `arrow_head` | 80 × 80 | centre | Points right | 🤖 |
| `coin` | 56 × 56 | centre | Coin shower | 🤖 |
*(The line and profit graph are drawn by the game.)*

### Paper Toss — `assets/sprites/paper-toss/`
| File | Size (px) | Anchor | Notes | Status |
|---|---|---|---|---|
| `office_floor` | 1024 × 768 | top-left | Floor starts at y 380 | 🤖 |
| `paper_ball` | 110 × 110 | centre |  | 🤖 |
| `bin_back` | 220 × 260 | bottom-centre | Inside and rim; the ball drops between back and front | 🤖 |
| `bin_front` | 220 × 200 | bottom-centre | Front wall | 🤖 |

### Paper Shredder — `assets/sprites/paper-shredder/`
| File | Size (px) | Anchor | Notes | Status |
|---|---|---|---|---|
| `shredder` | 460 × 300 | bottom-centre | Slot at y 41; keep the bin below y 130 see-through | 🤖 |
| `page_secret` | 220 × 280 | centre | Confidential page | 🤖 |
| `page_keep` | 220 × 280 | centre | Green payslip marked KEEP | 🤖 |
| `strips` | 380 × 220 | **top-centre** | Paper ribbons | 🤖 |
| `door_boss` | 240 × 420 | bottom-centre | Boss peeking round a door | 🤖 |
*(The boss's shadow is drawn by the game.)*

## Thursday

### Elevator Close — `assets/sprites/elevator-close/`
| File | Size (px) | Anchor | Notes | Status |
|---|---|---|---|---|
| `lift_inside` | 1024 × 768 | top-left | Doorway is x 202–722, y 110–670; floor display at (462, 53); button panel on the right | 🤖 |
| `door_panel` | 260 × 560 | top-left | Right edge is the meeting edge; the game mirrors it for the other door | 🤖 |
| `button_close` | 160 × 160 | centre | Arrows pointing inward | 🤖 |
| `button_open` | 160 × 160 | centre | Arrows pointing outward | 🤖 |
| `coworker_jog` | 260 × 380 | bottom-centre | Over-friendly, waving | 🤖 |
| `coworker_squash` | 200 × 300 | bottom-centre | Face squashed against a porthole | 🤖 |
*(You in the corner reuse the shared worker poses.)*

### Last Pizza Slice — `assets/sprites/last-pizza/`
| File | Size (px) | Anchor | Notes | Status |
|---|---|---|---|---|
| `breakroom` | 1024 × 768 | top-left | Table edge at y 292 | 🤖 |
| `pizza_box` | 420 × 300 | centre | Open box, empty | 🤖 |
| `slice` | 160 × 180 | centre | Point downwards | 🤖 |
| `hand_sneaky` | 180 × 420 | **top-centre** | Reaches up from below; anchor at the fingertips | 🤖 |
| `head_away` | 220 × 240 | bottom-centre | Coworker looking away (back of head) | 🤖 |
| `head_look` | 220 × 240 | bottom-centre | Same coworker staring | 🤖 |
*(The cheese string, bite marks and "?" bubble are drawn by the game.)*

### Fake Busy — `assets/sprites/fake-busy/`
| File | Size (px) | Anchor | Notes | Status |
|---|---|---|---|---|
| `desk_busy` | 1024 × 768 | top-left | Monitor screen centred at (512, 211) | 🤖 |
| `mousepad` | 440 × 300 | centre | Scaled down late in the day | 🤖 |
| `mouse_device` | 120 × 160 | centre | Top-down mouse | 🤖 |
| `status_active` | 180 × 180 | centre | Green dot, happy | 🤖 |
| `status_away` | 180 × 180 | centre | Yellow dot, asleep | 🤖 |
| `boss_thumbs` | 240 × 340 | bottom-centre | Thumbs up | 🤖 |
*(The draining ring and the fake charts are drawn by the game.)*

### Send a Heart — `assets/sprites/send-heart/`
| File | Size (px) | Anchor | Notes | Status |
|---|---|---|---|---|
| `chat_window` | 760 × 640 | centre | Header 110 px tall; pill for the pinned crush on the left | 🤖 |
| `avatar_crush` | 100 × 100 | centre | Sam, heart eyes | 🤖 |
| `avatar_boss` | 100 × 100 | centre |  | 🤖 |
| `avatar_twin` | 100 × 100 | centre | Lookalike: like Sam but with glasses, no heart eyes | 🤖 |
| `avatar_other` | 100 × 100 | centre | Everyone else | 🤖 |
| `heart_big` | 120 × 110 | centre |  | 🤖 |
*(Message bubbles and text are drawn by the game.)*

### End the Call — `assets/sprites/end-call/`
| File | Size (px) | Anchor | Notes | Status |
|---|---|---|---|---|
| `call_window` | 860 × 620 | centre |  | 🤖 |
| `caller_host` | 240 × 180 | centre | Video tile, talking | 🤖 |
| `caller_a` | 240 × 180 | centre | Video tile | 🤖 |
| `caller_b` | 240 × 180 | centre | Video tile | 🤖 |
| `caller_c` | 240 × 180 | centre | Video tile | 🤖 |
| `end_button` | 150 × 150 | centre | Red hang-up button | 🤖 |
| `mug_cosy` | 180 × 200 | centre | Steaming mug | 🤖 |
*(Speech bubbles are drawn by the game.)*

## Friday

### Swipe the Magnet Card — `assets/sprites/swipe-card/`
| File | Size (px) | Anchor | Notes | Status |
|---|---|---|---|---|
| `reader_back` | 860 × 300 | centre | Back of the card reader with the dark slot | 🤖 |
| `reader_front` | 860 × 140 | centre | Front lip; covers the lower part of the badge | 🤖 |
| `badge_swipe` | 220 × 150 | centre | Your badge | 🤖 |
| `door_evening` | 360 × 420 | bottom-centre | Open door onto a golden evening (win) | 🤖 |
*(The speed gauge, reader light and "GRANTED" stamp are drawn by the game.)*

### Revive the Pen — `assets/sprites/revive-pen/`
| File | Size (px) | Anchor | Notes | Status |
|---|---|---|---|---|
| `scrap_paper` | 760 × 540 | centre | Torn lined paper | 🤖 |
| `ballpoint` | 60 × 240 | bottom-centre | Anchor at the tip | 🤖 |
*(The word, your ink and the underline are drawn by the game.)*

### Dust the Keyboard — `assets/sprites/dust-keyboard/`
| File | Size (px) | Anchor | Notes | Status |
|---|---|---|---|---|
| `keyboard` | 880 × 400 | centre | 4 rows × 10 keys, 66 × 58, starting at (36, 36), step 76 × 68, rows shifted 14 px: the win lights sit on these | 🤖 |
| `crumb_a` | 48 × 48 | centre |  | 🤖 |
| `crumb_b` | 48 × 48 | centre |  | 🤖 |
| `crumb_c` | 48 × 48 | centre |  | 🤖 |
*(Wind streaks, key lights and the pink "sticky" dot are drawn by the game.)*

### Printer Jam — `assets/sprites/printer-jam/`
| File | Size (px) | Anchor | Notes | Status |
|---|---|---|---|---|
| `printer_body` | 760 × 420 | centre | Slot at y 312; screen centred at (185, 190) | 🤖 |
| `jam_sheet` | 320 × 380 | **top-centre** | Crumpled sheet | 🤖 |
| `jam_sheet_torn` | 320 × 200 | **top-centre** | Ragged bottom edge | 🤖 |
| `print_smiley` | 260 × 220 | **top-centre** | Fresh print after a win | 🤖 |
*(The screen text and swing dots are drawn by the game.)*

### Turn the Clock — `assets/sprites/turn-clock/`
| File | Size (px) | Anchor | Notes | Status |
|---|---|---|---|---|
| `wall_clock` | 520 × 520 | centre | Face with numbers; pivot in the middle | 🤖 |
| `hand_hour` | 36 × 190 | bottom-centre | Pivot at bottom-centre, points up | 🤖 |
| `hand_minute` | 24 × 230 | bottom-centre | Pivot at bottom-centre, points up | 🤖 |
| `work_bag` | 240 × 200 | bottom-centre | Packed and impatient | 🤖 |
*(The green 5 o'clock wedge, sunset and confetti are drawn by the game.)*

---

## Fonts — `assets/fonts/`
| File | Use | Licence |
|---|---|---|
| `LilitaOne-Regular.ttf` | Instructions, messages, titles (display font) | SIL OFL 1.1 — credited in CREDITS.md, licence in `assets/fonts/OFL.txt` |

Small text uses the system sans (Trebuchet MS / Helvetica / Arial); nothing to draw or bundle.

---

## Sounds — synthesized (optional override files in `assets/sounds/`)

### Shared
| Name | Notes |
|---|---|
| `ui_tap` | Button press |
| `ui_start` | Game start |
| `badge_beep_ok` | Card accepted (classic double beep) |
| `badge_beep_error` | Card not read / fallback hint |
| `instruction_sting` | The "WIPE!" slam hit |
| `timer_tick` | Last second ticking |
| `success_jingle` | Short bright win jingle (the most important sound in the game) |
| `fail_buzz` | Fail |
| `coffee_lost` | A cup empties |
| `speed_up` | Tempo rises (on each hour) |
| `lunch_bell` | Lunch break |
| `day_complete` | Fanfare at 17:00 |
| `burnout` | Sad trombone |
| `weekend` | Friday ending celebration |
| `pay_tap` | Payday: each tap on the envelope, rising |
| `pay_burst` | Payday: the envelope bursts and coins rain. Tossing money reuses `coin_shower` |
| `interstitial_beat` 🔁 | Simple beat, tempo follows speed |
| `title_theme` 🔁 | Theme tune on the title, badge and day picker screens (notes in `src/data/theme-song.js`). A `title_theme.mp3` / `.wav` file replaces it |
| `fx_sparkle` | Glitter on win |
| `stamp_thunk` | Rubber stamp |

### Monday
| Name | Game | Notes |
|---|---|---|
| `wipe_squeak` 🔁 | wipe-monitor | Pitch/volume follow rub speed (silent when the cloth is still). Looped sounds from files aren't supported yet, only the synth version |
| `wipe_squeak_end` | wipe-monitor | The "squeak-squeak" when the screen gleams. A file with this name *does* replace the synth |
| `tick_scribble` | todo-list | Pitch rises with each tick |
| `pen_pickup` | tidy-pens | |
| `pen_drop_clack` | tidy-pens | |
| `case_zip` | tidy-pens | |
| `email_swoosh` | inbox-zero | |
| `email_wrong_thud` | inbox-zero | |
| `counter_tick` | inbox-zero | |
| `pour_loop` 🔁 | coffee-pour | Pitch rises as the mug fills |
| `pour_stop` | coffee-pour | |
| `spill_splash` | coffee-pour | |

### Tuesday
| Name | Game | Notes |
|---|---|---|
| `upload_tick` | send-email | Rises with progress |
| `upload_done` | send-email | "Attached" ding |
| `send_whoosh` | send-email | |
| `email_oops` | send-email | |
| `note_grab` | sticky-peel | |
| `note_peel` | sticky-peel | "Thwip", higher for each note |
| `note_tear` | sticky-peel | |
| `marker_squeak` 🔁 | highlighter | Follows stroke speed (synth only) |
| `marker_cap` | highlighter | |
| `marker_oops` | highlighter | |
| `pen_scratch` 🔁 | signature | Follows stroke speed (synth only) |
| `signature_flourish` | signature | |
| `ink_blot` | signature | |
| `tape_pull` 🔁 | tape-dispenser | Screech following speed (synth only) |
| `tape_snap` | tape-dispenser | |
| `tape_oops` | tape-dispenser | |

### Wednesday
| Name | Game | Notes |
|---|---|---|
| `block_pickup` | calendar-tetris | |
| `block_snap` | calendar-tetris | |
| `double_booked` | calendar-tetris | |
| `plug_pickup` | cable-untangle | |
| `plug_clunk` | cable-untangle | |
| `spark_zap` | cable-untangle | |
| `power_on` | cable-untangle | |
| `chalk_draw` 🔁 | box-arrow | Follows drawing speed (synth only) |
| `arrow_snap` | box-arrow | |
| `coin_shower` | box-arrow | |
| `board_oops` | box-arrow | |
| `paper_crumple` | paper-toss | |
| `paper_whoosh` | paper-toss | |
| `bin_swish` | paper-toss | |
| `paper_miss` | paper-toss | |
| `page_pickup` | paper-shredder | |
| `shred_crunch` | paper-shredder | |
| `shredder_burp` | paper-shredder | |
| `boss_gasp` | paper-shredder | |

### Thursday
| Name | Game | Notes |
|---|---|---|
| `button_jab` | elevator-close | Rises with each tap |
| `doors_shut` | elevator-close |  |
| `elevator_ding` | elevator-close |  |
| `hold_the_door` | elevator-close |  |
| `sneak_creep` 🔁 | last-pizza | While the hand moves (synth only) |
| `uh_oh` | last-pizza |  |
| `caught_gasp` | last-pizza |  |
| `cheese_stretch` | last-pizza |  |
| `chomp` | last-pizza |  |
| `mouse_wiggle` 🔁 | fake-busy | Slow soft swoosh while the mouse counts as moving (synth only) |
| `status_warning` | fake-busy |  |
| `status_away` | fake-busy |  |
| `boss_approve` | fake-busy |  |
| `message_pop` | send-heart |  |
| `heart_pop` | send-heart |  |
| `heart_return` | send-heart |  |
| `awkward_ping` | send-heart |  |
| `call_blah` | end-call |  |
| `call_great` | end-call |  |
| `hang_up_click` | end-call |  |
| `tile_blink` | end-call |  |
| `one_more_thing` | end-call |  |

### Friday
| Name | Game | Notes |
|---|---|---|
| `card_slide` 🔁 | swipe-card | Follows swipe speed (synth only) |
| `reader_ok` | swipe-card |  |
| `reader_nope` | swipe-card |  |
| `door_open` | swipe-card |  |
| `dry_scratch` 🔁 | revive-pen | Follows drawing speed (synth only) |
| `ink_return` | revive-pen | Also uses `signature_flourish` |
| `wind_gust` 🔁 | dust-keyboard | Rub / Space only; silent while blowing (synth only) |
| `crumb_scatter` | dust-keyboard |  |
| `keys_clatter` | dust-keyboard |  |
| `paper_creak` | printer-jam | Rises with each swing |
| `paper_free` | printer-jam |  |
| `paper_rip` | printer-jam |  |
| `printer_purr` | printer-jam |  |
| `clock_ratchet` | turn-clock | One per quarter hour, rising |
| `clock_ding` | turn-clock |  |
| `confetti_pop` | turn-clock |  |
