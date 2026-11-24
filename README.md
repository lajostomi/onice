# The Satisfying Office Game

A WarioWare-style collection of 3–5-second touch microgames about the *satisfying* side of office work.
Made for iPad (landscape, finger input); fully playable on desktop with a mouse.

Plain HTML + CSS + vanilla JavaScript modules. No build step, no dependencies.
Read `CLAUDE.md` for the project brief, `GAMES.md` for the game list, `ASSETS.md` for the drawing checklist.

## Run it locally

Browsers block ES modules from `file://`, so serve the folder:

```
python3 -m http.server 8000
```

(On Windows, `python -m http.server 8000` — or `py -m http.server 8000`.)

Then open <http://localhost:8000>. Dev mode (from step 3): <http://localhost:8000/?dev>

## Open it on the iPad over Wi-Fi

1. Put the computer and the iPad on the **same Wi-Fi network**.
2. Find the computer's local IP address (Windows: `ipconfig` → "IPv4 Address"; Mac: System Settings → Wi-Fi → Details).
3. Start the server so it listens on the network (Python does by default): `python -m http.server 8000`.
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
src/engine/            input.js (pointer events → logical coords), loop.js, …
src/screens/           title, runner, interstitial, … (test-screen.js is a temporary step-1 screen)
src/games/             one file per microgame
assets/                sprites, sounds, fonts, icons
```

The game draws on one canvas at a logical size of **1024 × 768**, scaled to fit the window with letterboxing.
