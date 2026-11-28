// The front camera, used only to notice that it has been COVERED (the magnet card on the badge screen).
// Each frame is shrunk to 32 × 24 and averaged to one brightness number. No picture is shown, stored or sent.
// Needs HTTPS or localhost; everywhere else the manual button does the job.

const EVERY = 100;                    // ms between readings
const WARM_UP = 400;                  // ms ignored while the camera sets its exposure
const BASELINE = 500;                 // ms used to measure how bright the room is
export const DARK_SHARE = 0.25;       // covered = darker than this share of the baseline…
export const DARK_MAX = 45;           // …and darker than this, on a 0–255 scale
export const TOO_DIM = 30;            // a room darker than this can't be told apart from a covered lens
const HOLD = 400;                     // ms it has to stay covered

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

  function setBaseline(value) {
    state.baseline = value;
    state.threshold = Math.min(DARK_MAX, value * DARK_SHARE);
    state.phase = value < TOO_DIM ? 'too-dim' : 'watching';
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
    const samples = [];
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

      const now = performance.now(), age = now - began;
      if (state.phase === 'warming') {
        if (age >= WARM_UP) samples.push(state.light);
        if (age < WARM_UP + BASELINE || !samples.length) return;
        setBaseline(samples.reduce((a, b) => a + b, 0) / samples.length);
        return;
      }
      // Real cameras often start dark and brighten over a second or two, so the room's brightness keeps
      // following the picture UPWARDS. It never follows it down: that would be the card.
      if (state.light > state.baseline) setBaseline(state.baseline + (state.light - state.baseline) * 0.5);
      if (state.phase !== 'watching') return;
      if (state.light >= state.threshold) { coveredSince = null; state.held = 0; return; }
      coveredSince ??= now;
      state.held = Math.min(1, (now - coveredSince) / HOLD);
      if (state.held >= 1) { state.phase = 'done'; stop(); onCovered(); }
    }, EVERY);
  }

  start().catch((err) => { if (stopped) return; console.warn('[camera]', err.message); stop(); onError(); });
  return { read: () => ({ ...state }), stop };
}
