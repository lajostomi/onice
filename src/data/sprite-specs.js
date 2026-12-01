// The single source of truth for sprite sizes and anchors (mirrors ASSETS.md).
// w/h are LOGICAL pixels (on the 1024×768 screen). Hand-drawn PNGs are drawn at 2× this size.
// anchor: 'center' | 'top-left' | 'bottom-center' | 'top-center'
//
// Games append their own sprites here as they are built (e.g. 'wipe-monitor/monitor').

const C = 'center', TL = 'top-left', BC = 'bottom-center', TC = 'top-center';

export const SPRITE_SPECS = {
  'ui/title_logo':             { w: 700,  h: 260, anchor: C },
  'ui/button_start':           { w: 320,  h: 100, anchor: C },
  'ui/badge_reader':           { w: 200,  h: 260, anchor: C },
  'ui/badge_reader_light_red': { w: 40,   h: 40,  anchor: C },
  'ui/badge_reader_light_green': { w: 40, h: 40,  anchor: C },
  'ui/badge_card':             { w: 220,  h: 140, anchor: C },
  'ui/rotate_device':          { w: 300,  h: 300, anchor: C },
  'ui/office_bg':              { w: 1024, h: 768, anchor: TL },
  'ui/worker_idle':            { w: 240,  h: 320, anchor: BC },
  'ui/worker_happy':           { w: 240,  h: 320, anchor: BC },
  'ui/worker_sad':             { w: 240,  h: 320, anchor: BC },
  'ui/worker_burnt':           { w: 240,  h: 320, anchor: BC },
  'ui/worker_weekend':         { w: 240,  h: 320, anchor: BC },
  'ui/coffee_full':            { w: 64,   h: 64,  anchor: C },
  'ui/coffee_empty':           { w: 64,   h: 64,  anchor: C },
  'ui/clock_face':             { w: 160,  h: 160, anchor: C },
  'ui/clock_hand_hour':        { w: 16,   h: 60,  anchor: BC },
  'ui/clock_hand_minute':      { w: 12,   h: 76,  anchor: BC },
  'ui/timer_bar_frame':        { w: 900,  h: 40,  anchor: C },
  'ui/btn_menu':               { w: 68,   h: 68,   anchor: C },
  'ui/btn_pause':              { w: 68,   h: 68,   anchor: C },
  'ui/lock':                   { w: 90,   h: 110,  anchor: C },
  'ui/day_banner':             { w: 600,  h: 140, anchor: C },
  'ui/pay_envelope':           { w: 440,  h: 320, anchor: C },
  'ui/pay_envelope_torn':      { w: 440,  h: 240, anchor: C },
  'ui/pay_note':               { w: 160,  h: 84,  anchor: C },
  'ui/pay_coin':               { w: 56,   h: 56,  anchor: C },
  'ui/lunch_sign':             { w: 400,  h: 200, anchor: C },
  'ui/stamp_done':             { w: 260,  h: 140, anchor: C },
  'ui/sticker_perfect':        { w: 160,  h: 160, anchor: C },
  'ui/fx_sparkle':             { w: 64,   h: 64,  anchor: C },
  'ui/fx_star':                { w: 48,   h: 48,  anchor: C },
  'ui/fx_puff':                { w: 96,   h: 96,  anchor: C },

  // ---- Monday: Wipe the Monitor ----
  'wipe-monitor/monitor':      { w: 680,  h: 520, anchor: C },
  'wipe-monitor/wallpaper':    { w: 560,  h: 360, anchor: TL },
  'wipe-monitor/dust':         { w: 560,  h: 360, anchor: TL },
  'wipe-monitor/smudge':       { w: 120,  h: 100, anchor: C },
  'wipe-monitor/cloth':        { w: 140,  h: 110, anchor: C },

  // ---- Monday: Tick the To-Do List ----
  'todo-list/notepad':         { w: 540,  h: 660, anchor: C },
  'todo-list/checkbox_empty':  { w: 64,   h: 64,  anchor: C },
  'todo-list/tick_mark':       { w: 72,   h: 72,  anchor: C },
  'todo-list/pen':             { w: 60,   h: 220, anchor: BC },

  // ---- Monday: Tidy the Pens ----
  'tidy-pens/desk_top':        { w: 1024, h: 768, anchor: TL },
  'tidy-pens/case_back':       { w: 320,  h: 200, anchor: C },
  'tidy-pens/case_front':      { w: 320,  h: 120, anchor: C },
  'tidy-pens/case_closed':     { w: 320,  h: 160, anchor: C },
  'tidy-pens/pen_blue':        { w: 40,   h: 220, anchor: C },
  'tidy-pens/pen_red':         { w: 40,   h: 220, anchor: C },
  'tidy-pens/pen_black':       { w: 40,   h: 220, anchor: C },
  'tidy-pens/pencil_yellow':   { w: 40,   h: 220, anchor: C },
  'tidy-pens/highlighter_green': { w: 56, h: 200, anchor: C },

  // ---- Monday: Inbox Zero ----
  'inbox-zero/laptop':           { w: 920, h: 640, anchor: C },
  'inbox-zero/email_work':       { w: 600, h: 120, anchor: C },
  'inbox-zero/email_newsletter': { w: 600, h: 120, anchor: C },
  'inbox-zero/email_spam':       { w: 600, h: 120, anchor: C },
  'inbox-zero/hint_arrow':       { w: 80,  h: 80,  anchor: C },
  'inbox-zero/inbox_zero_sun':   { w: 300, h: 300, anchor: C },

  // ---- Monday: Coffee Pour ----
  'coffee-pour/machine':         { w: 380, h: 540, anchor: BC },
  'coffee-pour/mug_back':        { w: 220, h: 220, anchor: BC },
  'coffee-pour/mug_front':       { w: 220, h: 220, anchor: BC },
  'coffee-pour/steam':           { w: 80,  h: 140, anchor: BC },
  'coffee-pour/spill':           { w: 280, h: 80,  anchor: C },

  // ---- Tuesday: Send the Email ----
  'send-email/compose_window':   { w: 760, h: 540, anchor: C },
  'send-email/attachment_chip':  { w: 460, h: 90,  anchor: C },
  'send-email/send_button':      { w: 260, h: 100, anchor: C },
  'send-email/paper_plane':      { w: 180, h: 120, anchor: C },

  // ---- Tuesday: Sticky Note Peel ----
  'sticky-peel/board':           { w: 1024, h: 768, anchor: TL },
  'sticky-peel/note_yellow':     { w: 240, h: 240, anchor: TC },
  'sticky-peel/note_pink':       { w: 240, h: 240, anchor: TC },
  'sticky-peel/note_blue':       { w: 240, h: 240, anchor: TC },

  // ---- Tuesday: Highlighter ----
  'highlighter/memo_page':       { w: 820, h: 600, anchor: C },
  'highlighter/marker':          { w: 80,  h: 220, anchor: BC },
  'highlighter/marker_cap':      { w: 60,  h: 80,  anchor: C },
  'highlighter/margin_arrow':    { w: 80,  h: 60,  anchor: C },

  // ---- Tuesday: Signature Line ----
  'signature/contract':          { w: 760, h: 620, anchor: C },
  'signature/fountain_pen':      { w: 60,  h: 220, anchor: BC },
  'signature/ink_blot':          { w: 140, h: 120, anchor: C },
  'signature/folder':            { w: 820, h: 300, anchor: BC },
  'signature/stamp_approved':    { w: 280, h: 130, anchor: C },

  // ---- Tuesday: Tape Dispenser ----
  'tape-dispenser/box_top':      { w: 700, h: 460, anchor: C },
  'tape-dispenser/dispenser':    { w: 220, h: 180, anchor: C },
  'tape-dispenser/tape_end':     { w: 40,  h: 100, anchor: C },
  'tape-dispenser/sticker_fragile': { w: 220, h: 90, anchor: C },

  // ---- Wednesday: Calendar Tetris ----
  'calendar-tetris/calendar': { w: 780, h: 580, anchor: C },
  'calendar-tetris/meeting_block': { w: 130, h: 90, anchor: TL },
  'calendar-tetris/tick_small': { w: 48, h: 48, anchor: C },
  'calendar-tetris/stamp_booked': { w: 260, h: 130, anchor: C },

  // ---- Wednesday: Cable Untangle ----
  'cable-untangle/desk_back': { w: 1024, h: 768, anchor: TL },
  'cable-untangle/plug': { w: 140, h: 90, anchor: C },
  'cable-untangle/socket': { w: 150, h: 150, anchor: C },
  'cable-untangle/spark': { w: 140, h: 140, anchor: C },
  'cable-untangle/monitor_mini': { w: 200, h: 160, anchor: C },

  // ---- Wednesday: Box & Arrow ----
  'box-arrow/whiteboard': { w: 900, h: 620, anchor: C },
  'box-arrow/box_idea': { w: 200, h: 130, anchor: C },
  'box-arrow/box_profit': { w: 220, h: 140, anchor: C },
  'box-arrow/box_other': { w: 190, h: 120, anchor: C },
  'box-arrow/arrow_head': { w: 80, h: 80, anchor: C },
  'box-arrow/coin': { w: 56, h: 56, anchor: C },

  // ---- Wednesday: Paper Toss ----
  'paper-toss/office_floor': { w: 1024, h: 768, anchor: TL },
  'paper-toss/paper_ball': { w: 110, h: 110, anchor: C },
  'paper-toss/bin_back': { w: 220, h: 260, anchor: BC },
  'paper-toss/bin_front': { w: 220, h: 200, anchor: BC },

  // ---- Wednesday: Paper Shredder ----
  'paper-shredder/shredder': { w: 460, h: 300, anchor: BC },
  'paper-shredder/page_secret': { w: 220, h: 280, anchor: C },
  'paper-shredder/page_keep': { w: 220, h: 280, anchor: C },
  'paper-shredder/strips': { w: 380, h: 220, anchor: TC },
  'paper-shredder/door_boss': { w: 240, h: 420, anchor: BC },

  // ---- Thursday: Elevator Close ----
  'elevator-close/lift_inside': { w: 1024, h: 768, anchor: TL },
  'elevator-close/door_panel': { w: 260, h: 560, anchor: TL },
  'elevator-close/button_close': { w: 160, h: 160, anchor: C },
  'elevator-close/button_open': { w: 160, h: 160, anchor: C },
  'elevator-close/coworker_jog': { w: 260, h: 380, anchor: BC },
  'elevator-close/coworker_squash': { w: 200, h: 300, anchor: BC },

  // ---- Thursday: Last Pizza Slice ----
  'last-pizza/breakroom': { w: 1024, h: 768, anchor: TL },
  'last-pizza/pizza_box': { w: 420, h: 300, anchor: C },
  'last-pizza/slice': { w: 160, h: 180, anchor: C },
  'last-pizza/hand_sneaky': { w: 180, h: 420, anchor: TC },
  'last-pizza/head_away': { w: 220, h: 240, anchor: BC },
  'last-pizza/head_look': { w: 220, h: 240, anchor: BC },

  // ---- Thursday: Fake Busy ----
  'fake-busy/desk_busy': { w: 1024, h: 768, anchor: TL },
  'fake-busy/mousepad': { w: 440, h: 300, anchor: C },
  'fake-busy/mouse_device': { w: 120, h: 160, anchor: C },
  'fake-busy/status_active': { w: 180, h: 180, anchor: C },
  'fake-busy/status_away': { w: 180, h: 180, anchor: C },
  'fake-busy/boss_thumbs': { w: 240, h: 340, anchor: BC },

  // ---- Thursday: Send a Heart ----
  'send-heart/chat_window': { w: 760, h: 640, anchor: C },
  'send-heart/avatar_crush': { w: 100, h: 100, anchor: C },
  'send-heart/avatar_boss': { w: 100, h: 100, anchor: C },
  'send-heart/avatar_twin': { w: 100, h: 100, anchor: C },
  'send-heart/avatar_other': { w: 100, h: 100, anchor: C },
  'send-heart/heart_big': { w: 120, h: 110, anchor: C },

  // ---- Thursday: End the Call ----
  'end-call/call_window': { w: 860, h: 620, anchor: C },
  'end-call/caller_host': { w: 240, h: 180, anchor: C },
  'end-call/caller_a': { w: 240, h: 180, anchor: C },
  'end-call/caller_b': { w: 240, h: 180, anchor: C },
  'end-call/caller_c': { w: 240, h: 180, anchor: C },
  'end-call/end_button': { w: 150, h: 150, anchor: C },
  'end-call/mug_cosy': { w: 180, h: 200, anchor: C },

  // ---- Friday: Swipe the Magnet Card ----
  'swipe-card/reader_back': { w: 860, h: 300, anchor: C },
  'swipe-card/reader_front': { w: 860, h: 140, anchor: C },
  'swipe-card/badge_swipe': { w: 220, h: 150, anchor: C },
  'swipe-card/door_evening': { w: 360, h: 420, anchor: BC },

  // ---- Friday: Revive the Pen ----
  'revive-pen/scrap_paper': { w: 760, h: 540, anchor: C },
  'revive-pen/ballpoint': { w: 60, h: 240, anchor: BC },

  // ---- Friday: Dust the Keyboard ----
  'dust-keyboard/keyboard': { w: 880, h: 400, anchor: C },
  'dust-keyboard/crumb_a': { w: 48, h: 48, anchor: C },
  'dust-keyboard/crumb_b': { w: 48, h: 48, anchor: C },
  'dust-keyboard/crumb_c': { w: 48, h: 48, anchor: C },

  // ---- Friday: Printer Jam ----
  'printer-jam/printer_body': { w: 760, h: 420, anchor: C },
  'printer-jam/jam_sheet': { w: 320, h: 380, anchor: TC },
  'printer-jam/jam_sheet_torn': { w: 320, h: 200, anchor: TC },
  'printer-jam/print_smiley': { w: 260, h: 220, anchor: TC },

  // ---- Friday: Turn the Clock ----
  'turn-clock/wall_clock': { w: 520, h: 520, anchor: C },
  'turn-clock/hand_hour': { w: 36, h: 190, anchor: BC },
  'turn-clock/hand_minute': { w: 24, h: 230, anchor: BC },
  'turn-clock/work_bag': { w: 240, h: 200, anchor: BC },
};
