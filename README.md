# OnIce

A WarioWare-style collection of 3–5-second touch microgames about the *satisfying* side of office work.
Made for iPad (landscape, finger input); fully playable on desktop with a mouse.

Plain HTML + CSS + vanilla JavaScript modules. No build step, no dependencies.
Read `CLAUDE.md` for the project brief, `GAMES.md` for the game list, `ASSETS.md` for the drawing checklist.

## Run it locally

Browsers block ES modules from `file://`, so serve the folder:

```
python serve.py
```

(Mac: `python3 serve.py`.) `python3 -m http.server 8000` also works, but its very short connection queue can leave the page
half-loaded (especially on Windows); `serve.py` fixes that and also stops the browser showing stale files.

Then open <http://localhost:8000>. Dev mode (from step 3): <http://localhost:8000/?dev>

## Art sheet

Open <http://localhost:8000/art-sheet.html> to see every drawing with its name, drawing size and anchor. Your own PNGs
show up there once you add them. The game pixelates them, unless the `pixel` style has its own picture of the same
name, which then wins. The details are in [ASSETS.md](ASSETS.md).

## Art styles and the Style Lab

The game's look is the `pixel` style in `assets/styles/pixel/`; `?art=original` shows the first doodle look.
<http://localhost:8000/?dev&lab> loops three test games, and `&art=<folder>` applies another style from `assets/styles/`.
How to make one: [assets/styles/README.md](assets/styles/README.md).

## Offline and publishing
After changing any game file, rebuild the offline list **before publishing**:

```
node tools/make-sw.mjs
```

It also writes `src/data/asset-files.js`, the list of art and sound files that exist: the published game asks only for
those, instead of probing for ~500 optional files that aren't there. A new picture or sound that isn't in the list is
ignored online until you run the tool.

The offline cache is off on `localhost`, and there every optional file is still tried (add `?sw` to test both like
the published site). On the published site, an updated version downloads in the
background and appears the next time the game is opened.

Step-by-step publishing instructions: [PUBLISHING.md](PUBLISHING.md).

## iPad checklist
Test on the real device, from the published (HTTPS) address:

1. Safari → Share → **Add to Home Screen**. The icon is the ON switch, the name OnIce.
2. Open it from the Home Screen: full screen, no browser bars. Upright shows the rotate screen; landscape shows the game.
3. Sound plays after the first tap (check the iPad isn't in silent mode and the volume is up).
4. No scrolling, zooming, text selection or long-press menu anywhere, even with fast repeated taps and two fingers.
5. Nothing important sits under the home indicator or the rounded corners.
6. Badge reader: allow the camera, cover the lens with your card. Note where the lens is and whether it triggers; also try
   in a dim room, and refusing permission.
7. Microphone: blow in **Dust the Keyboard**. Does sound output change when the mic turns on?
8. Every game once with a finger: is anything important hidden under your hand? Too small? Too fast on Friday?
9. Listen to the mix: is anything harsh or too quiet? Is the win jingle the nicest sound?
10. Smoothness: any stutter in transitions, Payday's money, or Dust the Keyboard?
11. Switch to aeroplane mode, close the app fully and reopen it: it should still work.

## Dev mode

Open <http://localhost:8000/?dev>. A small **DEV** tab appears top-left (click to expand):
- launch any single game (looping), set the speed (0.5–3.0), infinite coffee, start any day (1–5),
  show FPS, draw the pointer trail, "skip badge-in" (used from step 9), back to the title.
- **Payday** jumps straight to the end-of-week reward.
- Keys while playing: **N** next game (counts as a win) · **W** force win · **F** force fail. **Space** starts from the title.
- The **speed** and **diff** sliders let you test any game at any point of the day (e.g. speed 2.2, difficulty 1).
- Test-only URL extras: `?dev&ts=4` runs the game 4× faster, `?dev&seed=42` replays the same day.

## How a day works

All five days (25 games) are built.

**Start:** the first screen has one **CLOCK IN** button; it asks for the camera and microphone at once. Hold your
card to the badge reader (or tap the small **BADGE IN MANUALLY**), and you reach the main menu:
- **STORY MODE** plays Monday to Friday in order; the line above it says which day comes next.
- **DAY PICKER** has all five days open; its BACK button returns to this menu.

**Next player:** any TITLE or QUIT TO TITLE button clocks the player out. The next player badges in again and story mode
starts on Monday. Story progress is never saved, so reopening the app also starts on Monday.

**Start over:** open <http://localhost:8000/?reset> to forget all progress and settings, like a first visit. The browser
remembers camera and microphone permission separately (reset it with the icon beside the address).

**Music:** a theme tune plays on the title, badge and day picker screens, following the SOUND setting. Browsers only
allow sound after the first tap or key press.

**Corner button** (top right, every screen): **SOUND** loud / quiet / off and **SHAKE** full / less (saved; less also stops
the line wobble). During a day it is a pause button, and **QUIT TO TITLE** needs a second tap. **Esc** or **P** do the same.
A day also pauses itself if the game goes into the background or the iPad is turned upright.

### Badge reader (camera)
- It starts by itself. Cover the lens with a card and it accepts the sudden darkening (about a third of a second).
- If the camera is refused or missing, you are badged in by hand automatically.
- Only the average brightness of a 32 × 24 copy is measured; nothing is shown, saved or sent.
- The camera needs `localhost` or HTTPS. On the iPad over Wi-Fi (`http://192.168…`) only the manual button works.
- Test it on this computer: <http://localhost:8000/?dev>, open **Badge reader** in the DEV panel. Tuning values are at
  the top of `src/engine/camera.js`. Add `calibrate` to the address (<http://localhost:8000/?calibrate>) to see the
  live numbers on the badge screen.
- The screen doesn't show where the lens is: the printed badge reader mounted on the iPad does. Leave a hole over the
  lens, so it sees the room until a card covers it.

15 games (3 shuffled passes of that day's games), the clock runs 9:00 → 17:00 in 32-minute steps,
speed = day base + 0.6 × progress. A game's timer is `baseDuration / speed` (never under 2 s).
3 coffees: a fail loses one, 0 = burnout. The first game that crosses 12:30 triggers lunch (+1 coffee).

Friday 17:00 leads to **Payday**: tap the pay envelope (or press Space) until it bursts, play with the money, then
**WEEKEND**.
Friday's 15th game is always Turn the Clock.

## Microphone (Friday: Dust the Keyboard)

- It is asked for on the first screen, together with the camera. Only loudness is measured; nothing is recorded or sent.
- Rubbing the keys or mashing **Space** always works too.
- It needs `localhost` or HTTPS, so on the iPad over Wi-Fi it is unavailable until the game is published.
- In `?dev`, **Test mic** grants permission and shows the live level (and the room noise) for tuning.
- **Blow Lab** (`?dev&blow`, or the button in the DEV panel): Dust the Keyboard on a loop with a big touch panel. Tap
  TAP TO START, blow, and watch the meter (green = counts as blowing, red mark = the cut-off). The − / + buttons change the
  sensitivity, filter and browser clean-up filters while you play. The values are saved on that device, and the panel shows
  them as one "Send this" line so they can become the defaults in `src/engine/mic.js`. Online:
  <https://lajostomi.github.io/onice/?dev&blow>. Note that Safari and the Home Screen app keep separate saved values.
  Starting a day from the DEV panel does not ask by itself.

## Dev pages

- `/?dev=style` — **style sheet**: every shared sprite (tap one to enlarge and see its anchor), a button for every
  shared sound, and demos of shake, particles, squash & stretch and the display font. Drag or use the mouse wheel to scroll.

**About the 404s in the browser console:** the game looks for an optional hand-drawn `name.png` before each
`name.svg`, and for optional `assets/sounds/<name>.mp3/.wav` override files. Every one that doesn't exist shows as a
harmless 404. They disappear as you add your own files.

## Open it on the iPad over Wi-Fi

1. Put the computer and the iPad on the **same Wi-Fi network**.
2. Find the computer's local IP address (Windows: `ipconfig` → "IPv4 Address"; Mac: System Settings → Wi-Fi → Details).
3. Start the server (it listens on the network by default): `python serve.py`.
   If Windows asks about the firewall, allow it on **private** networks.
4. On the iPad open Safari and go to `http://<that-ip>:8000` (for example `http://192.168.1.23:8000`).
5. Rotate the iPad to landscape.

**Camera/microphone need HTTPS.** `localhost` counts as secure on the computer, but a plain
`http://192.168…` address does **not**, so the badge-in camera won't work on the iPad over Wi-Fi.
Everything else works; the badge-in has a manual fallback. Once it's on GitHub Pages (step 12) it's HTTPS and the camera works.

## Project layout

```
index.html  style.css  manifest.webmanifest
src/main.js            boot, canvas scaling, screen manager
src/engine/            input, loop, sprites (png→svg loader), sound (Web Audio synth), fx (juice), text, storage
src/data/              sprite-specs.js (sizes + anchors, mirrors ASSETS.md)
src/screens/           title (placeholder), style-sheet (dev), runner, interstitial, …
src/games/             one file per microgame
assets/                sprites, sounds, fonts, icons
```

The game draws on one canvas at a logical size of **1024 × 768**, scaled to fit the window with letterboxing.
