# BUILD_ORDER.md — Prompts to paste into Claude Code, in order

Do one step per prompt. After each step: **try it yourself**, then commit (Claude does this automatically) before moving on.
If something feels off, say so *before* the next step. Fixing things early is cheap.

**Tips**
- For the big steps (3, 4, 9) press **Shift+Tab** to switch Claude Code into **plan mode** first. It proposes a plan,
  you approve it, and only then does it write code.
- Use `/clear` between steps to start fresh. CLAUDE.md is re-read automatically, so nothing is lost.
- If a step gets messy, you can always say: *"Revert to the last commit and try again more simply."*

---

## Step 0 — Setup (you, ~10 min)

1. Make a folder, e.g. `satisfying-office-game`, and put `CLAUDE.md`, `GAMES.md`, `ASSETS.md` and `BUILD_ORDER.md` in it.
2. Open a terminal in that folder and run `git init`, then `claude`.
3. Install the skills inside Claude Code:
   ```
   /plugin marketplace add anthropics/skills
   /plugin install example-skills@anthropic-agent-skills
   ```
   This includes **frontend-design** and **webapp-testing**. Restart Claude Code if it asks you to.
4. Check they're there: type `/skills`, or ask *"which skills do you have available?"*

---

## Step 1 — Skeleton that runs on desktop and iPad

```
Read CLAUDE.md. Do step 1 only: build the project skeleton.

- index.html, CSS and src/main.js with the 1024×768 letterboxed canvas, devicePixelRatio scaling,
  and all the iPad requirements from §3 (meta tags, no zoom/scroll/callout, portrait "rotate" screen, safe areas).
- src/engine/input.js: Pointer Events converted to logical coordinates.
- A temporary test screen: a coloured background, a bouncing circle that follows the pointer, and a tap counter.
- README.md with how to run it locally (python3 -m http.server 8000) and how to open it on the iPad over Wi-Fi.
- Create the full folder structure from §2 (empty folders get a .gitkeep).

Use the webapp-testing skill to open it at 1024×768 and at an iPad viewport with touch, take screenshots,
check for console errors, and confirm tapping works. Then commit and report.
```

---

## Step 2 — Art, sound and text systems

```
Read CLAUDE.md. Do step 2: the art, sound and text engines.

- src/engine/sprites.js: load sprites by name ("ui/coffee_full"), try .png first, then .svg. Support the anchors from ASSETS.md.
- src/engine/sound.js: the Web Audio synth with named sound recipes, the override-file check (assets/sounds/<name>.mp3/.wav),
  iOS audio unlock on first tap, master volume + mute saved in storage.js (try/catch fallback).
- src/engine/fx.js: screen shake, squash & stretch helper, particle bursts (sparkles/stars), easing functions (incl. back/elastic).
- src/engine/text.js: draw big outlined, slightly rotated display text. Pick and bundle one free chunky display font
  (OFL or similar) into assets/fonts and credit it in CREDITS.md.
- Make all the SHARED UI sprites from ASSETS.md as SVGs at the listed sizes, in the style from §5.
  Use the frontend-design skill for the visual direction. They must look playful, crude-confident and original.
- Make all the SHARED sounds from ASSETS.md as synth recipes.
- Replace the test screen with a "style sheet" screen (?dev=style) that shows every shared sprite with its name,
  and buttons that play every shared sound.

Test with webapp-testing (screenshot the style sheet), update ASSETS.md if anything changed, commit, report.
```

---

## Step 3 — The game loop (use plan mode)

```
Read CLAUDE.md. Do step 3: the full game loop, with ONE dummy microgame.

Build the runner and everything around it from §4 and §7:
- The microgame contract exactly as in §7, plus src/games/registry.js.
- A dummy game "test-tap" (verb "TAP!", tap the big button to win) so the loop can be tested.
- The runner: day of 15 games (3 shuffled passes, no repeats in a row), clock 9:00 → 17:00 in 32-min steps,
  the speed formula, the timer bar with ticking last second, early finish on win, the timeout win/fail rule.
- Interstitial (office scene, clock, coffee cups, worker happy/sad, success/fail message),
  instruction slam, lunch break coffee refill, Day Complete, Burnout, Friday weekend ending (placeholder).
- src/data/messages.js with ~25 generic success lines and ~10 gentle fail lines in the dry office-humour tone.
- Dev mode from §4 (?dev): launch any game, loop it, speed slider, infinite coffee, skip to day, FPS, pointer trail, N/W/F keys.
- A minimal title screen with a "Start" button (the badge-in comes in step 9).

Use webapp-testing to play a full day with the dummy game (force wins and fails via dev keys) and screenshot
the interstitial, burnout and day-complete screens. Commit and report.
```

---

## Step 4 — First real microgame: Wipe the Monitor (use plan mode)

```
Read CLAUDE.md and the "Wipe the Monitor" spec in GAMES.md. Build it as src/games/wipe-monitor.js
following the contract exactly. This game is the template for all the others, so keep it clean.

- Make its sprites (SVG, sizes from ASSETS.md) and its sounds (synth recipes).
- The satisfying finish is the most important part: shine sweep, sparkles, vivid wallpaper, squeak.
- Make it feel good at speed 1.0 AND at speed 2.2.
- Remove "test-tap" from Monday's rotation (keep it available in dev mode only).
- Mark it ◐/☑ in GAMES.md and update ASSETS.md if anything changed.

Use webapp-testing to rub the screen with simulated pointer drags and prove you can win and fail
at speed 1.0 and 2.2. Screenshot the start, mid-wipe and finish. Commit and report.
```

---

## Steps 5–8 — The other Monday games (one per prompt)

Paste this once per game, swapping the title each time, in this order:
**5 → Tick the To-Do List · 6 → Tidy the Pens · 7 → Inbox Zero · 8 → Coffee Pour**

```
Read CLAUDE.md and the "<GAME TITLE>" spec in GAMES.md. Build it following the same structure as
src/games/wipe-monitor.js and the contract in §7.

- Make its sprites and sounds exactly as listed in ASSETS.md (update ASSETS.md if you need to change anything).
- Nail the satisfying finish described in the spec.
- Make it feel good at speed 1.0 and 2.2. Check that the finger never hides the important feedback.
- Update its status in GAMES.md.

Test with webapp-testing: simulate the gesture, prove win and fail at both speeds, screenshot it. Commit and report.
```

After step 8, play a full Monday yourself (on the computer, and on the iPad over Wi-Fi if you can). Write down anything that feels off.

---

## Step 9 — Badge-in start with the magnet card (use plan mode)

```
Read CLAUDE.md §4 "Start: badge in with a magnet card". Build the badge-in screen between the title and the day select.

- Camera brightness detection exactly as described, with the badge-reader illustration whose light reacts live
  (dim as the card approaches, green + BEEP when accepted). Never show the camera image itself.
- Explain where to hold the card. Stop the camera stream once accepted.
- The fallback is always visible: "Badge in manually" button + Space/Enter. It's also used automatically when the camera is denied or missing.
- A day-select screen after badge-in: Monday unlocked, Tue–Fri locked until earned (saved in storage).
- Add a "calibrate" readout in dev mode (live luminance value + threshold) so I can tune it with my real card.

Test with webapp-testing (with camera permission denied → fallback works). Tell me exactly how to test the real
camera on my computer (localhost) and what will and won't work on the iPad over Wi-Fi before it's on HTTPS. Commit and report.
```

---

## Step 10 — Juice & feel pass

```
Read CLAUDE.md. Do a juice and feel pass over everything built so far. No new features.

- Make transitions punchier (interstitial → instruction slam → game), add squash & stretch and line boil where it's missing,
  balance screen shake (add a "reduce shake" setting), and make sure every win finish really lands.
- Mix the sounds: consistent volume, the success jingle clearly the "best" sound, nothing harsh. Make the interstitial beat speed up through the day.
- Check timings: does 9 AM feel calm and 4:59 PM feel frantic? Tune baseDuration per game if needed and note the changes in GAMES.md.
- Use the frontend-design skill to review the title, day-select, interstitial, day-complete and burnout screens and improve them.

Screenshot before/after with webapp-testing. Commit and report with a list of what changed.
```

---

## Step 11 — iPad readiness (Home Screen web app)

```
Read CLAUDE.md §3. Make the game ready to install on the iPad Home Screen.

- manifest.webmanifest (fullscreen, landscape, colours), apple-touch-icon, app icons from ASSETS.md (generate PNGs),
  splash/background colour.
- Make it work offline after the first load (a simple service worker that caches all files; bump a version number when files change).
- Double-check: audio unlock, no zoom/scroll/callouts, safe areas, portrait rotate screen, performance (steady 60 fps).
- Write an "iPad checklist" section in README.md with what I should test on the real device.

Test with webapp-testing at iPad viewports with touch. Commit and report.
```

---

## Step 12 — Put it online (GitHub Pages)

```
Help me publish this on GitHub Pages step by step. I'm new to this.

- Check that all paths are relative and the service worker works under a subfolder (username.github.io/repo-name/).
- Tell me exactly what to click on github.com to create the repo, push, and turn on Pages (deploy from the main branch, root).
- Give me the commands to push from here.
- After it's live, remind me how to add it to the iPad Home Screen, and confirm the camera badge-in will now work (HTTPS).
```

> GitHub Pages is free for **public** repositories. If you want the repo private, the free GitHub Student Developer Pack
> includes GitHub Pro, which allows Pages on private repos.

---

## Later — Adding each new microgame (Tuesday → Friday)

Use these two prompts for every remaining game, one game at a time.

**A. Spec first**
```
Read CLAUDE.md and GAMES.md. Expand "<GAME TITLE>" into a full spec using the template in GAMES.md,
and list its new sprites and sounds for ASSETS.md. Don't write code yet. Show me the spec to approve.
```

**B. Build it**
```
The spec for "<GAME TITLE>" is approved. Build it following src/games/wipe-monitor.js and §7,
add its assets to ASSETS.md, test win + fail at speed 1.0 and 2.2 with webapp-testing, update GAMES.md, commit, report.
```

When a day's 5 games are done:
```
All 5 <DAY> games are done. Make <DAY> playable from day-select, play through it with webapp-testing using dev mode,
tune its difficulty against the days before it, and commit.
```

## Later — Swapping in your own drawings

```
I've added hand-drawn PNGs to assets/sprites/. Check every PNG against ASSETS.md (name, 2× size, anchor),
tell me about any mismatch, mark the replaced ones ✏️ in ASSETS.md, and screenshot each affected game so I can compare.
```
