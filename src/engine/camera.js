// The front camera, used only to notice that something SUDDENLY covers it (the magnet card on the badge screen).
// Each frame is shrunk to 32 × 24 and averaged to one brightness number. No picture is shown, stored or sent.
// The room's brightness is re-measured all the time, so slow changes (the camera adjusting, clouds, a lamp
// dimming) are followed and ignored; only a quick drop counts. Needs HTTPS or localhost.

const EVERY = 100;                    // ms between readings
const WARM_UP = 800;                  // ms before drops count, while the camera finds its exposure
const FOLLOW = 0.2;                   // how fast the room brightness follows the picture (share per reading)
export const DROP_SHARE = 0.55;       // a card = suddenly darker than this share of the room…
export const DROP_MIN = 18;           // …and by at least this much, on a 0–255 scale
export const TOO_DIM = 22;            // a room darker than this leaves no drop to notice
const HOLD = 300;                     // ms it has to stay covered

export const cameraSupported = () => !!(window.isSecureContext && navigator.mediaDevices?.getUserMedia);

/**
 * Open the camera and watch for the card.
 *   onCovered()  called once when the card has been held there long enough
 *   onError()    no camera, or permission refused
 * Returns { read(), stop() }. read() → { phase, light, baseline, threshold, held }
 *   phase: 'asking' | 'warming' | 'watching' | 'too-dim' | 'done'
 */
export function watchCamera({ onCovered, onError }) {
  const state = { phase: 'asking', light: 0, baseline: 0, threshold: 0, held: 0 };
  let stream = null, video = null, timer = 0, stopped = false;

  function stop() {
    stopped = true;
    clearInterval(timer);
    stream?.getTracks().forEach((track) => track.stop());
    video?.remove();
    stream = video = null;
  }

  /** Remember the room as it looks now (only called while nothing is covering the lens). */
  function remeasure(value) {
    state.baseline = value;
    state.threshold = Math.max(0, Math.min(value * DROP_SHARE, value - DROP_MIN));
  }

  async function start() {
    if (!cameraSupported()) throw new Error('camera not available');
    const got = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 64 }, height: { ideal: 48 } }, audio: false,
    });
    if (stopped) { got.getTracks().forEach((track) => track.stop()); return; }
    stream = got;
    // iPad Safari only delivers frames to a video that is on the page, so it sits there invisibly.
    video = document.createElement('video');
    video.muted = true; video.playsInline = true; video.srcObject = stream;
    video.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:0;pointer-events:none';
    document.body.appendChild(video);
    await video.play();
    if (stopped) return;

    const canvas = document.createElement('canvas');
    canvas.width = 32; canvas.height = 24;
    const g = canvas.getContext('2d', { willReadFrequently: true });
    const began = performance.now();
    let coveredSince = null;
    state.phase = 'warming';
    timer = setInterval(() => {
      if (!video || video.readyState < 2) return;
      g.drawImage(video, 0, 0, 32, 24);
      const p = g.getImageData(0, 0, 32, 24).data;
      let sum = 0;
      for (let i = 0; i < p.length; i += 4) sum += 0.2126 * p[i] + 0.7152 * p[i + 1] + 0.0722 * p[i + 2];
      state.light = sum / (p.length / 4);

      const now = performance.now();
      if (now - began < WARM_UP) { remeasure(state.light); state.phase = 'warming'; return; }
      state.phase = state.baseline < TOO_DIM ? 'too-dim' : 'watching';
      // A sudden drop below the line: hold the room value still and see whether it stays covered.
      if (state.phase === 'watching' && state.light < state.threshold) {
        coveredSince ??= now;
        state.held = Math.min(1, (now - coveredSince) / HOLD);
        if (state.held >= 1) { state.phase = 'done'; stop(); onCovered(); }
        return;
      }
      coveredSince = null; state.held = 0;
      remeasure(state.baseline + (state.light - state.baseline) * FOLLOW);
    }, EVERY);
  }

  start().catch((err) => { if (stopped) return; console.warn('[camera]', err.message); stop(); onError(); });
  return { read: () => ({ ...state }), stop };
}
