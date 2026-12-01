// The microphone, used only to measure LOUDNESS (for blowing). Nothing is recorded, stored or sent.
//
// Permission is asked once, together with the camera, on the first screen (engine/permissions.js), so the
// browser's prompt never appears in the middle of a timer. The stream is only open while a game is listening.
// Needs HTTPS or localhost; everywhere else the games just use their touch / keyboard fallback.

import { sound } from './sound.js';

import { loadValue, saveValue } from './storage.js';

// How loud counts as blowing. The iPad's microphone is very quiet (old values 0.16 / 0.015 / 1.5 barely
// registered hard blowing), so these are being tuned on the device with the Blow Lab (?dev&blow, see
// screens/blow-lab.js). Values tuned there are saved on that device and override these defaults.
export const MIC_DEFAULTS = {
  full: 0.006,       // loudness above the room noise that counts as blowing as hard as possible
  margin: 0.0008,    // ignored: small noises just above the room noise
  room: 1.2,         // anything under room × the room noise is the room, not blowing
  lowpass: 2000,     // Hz; only the low part is measured, so the game's own beeps are mostly ignored. 0 = no filter
  min: 0.1,          // levels under this don't count as blowing (games read it as handle.min)
  // The browser's clean-up filters. They tend to treat blowing as noise and remove it, so they start switched off.
  autoGain: false, noiseSuppression: false, echoCancellation: false,
};
export const micTuning = { ...MIC_DEFAULTS, ...loadValue('micTuning', {}) };
export function saveMicTuning() { saveValue('micTuning', micTuning); }
export function resetMicTuning() { Object.assign(micTuning, MIC_DEFAULTS); saveValue('micTuning', {}); }

let status = 'unasked';     // 'unasked' | 'on' | 'off'

// A getter, so a change in the Blow Lab is used the next time the microphone opens.
export const micConstraints = {
  get audio() {
    return { echoCancellation: micTuning.echoCancellation, noiseSuppression: micTuning.noiseSuppression, autoGainControl: micTuning.autoGain };
  },
};
const supported = () => !!(window.isSecureContext && navigator.mediaDevices?.getUserMedia);
const stopTracks = (stream) => stream.getTracks().forEach((t) => t.stop());

export const mic = {
  get status() { return status; },
  grant() { status = 'on'; },
  decline() { status = 'off'; },

  /** Show the browser's permission prompt (call from a tap or key press). Resolves true if allowed. */
  async request() {
    if (!supported()) { status = 'off'; return false; }
    try {
      stopTracks(await navigator.mediaDevices.getUserMedia(micConstraints));   // only the permission is wanted now
      status = 'on';
    } catch (_) { status = 'off'; }
    return status === 'on';
  },

  /**
   * Start listening. Returns at once with { live, level(), raw(), stop() }.
   * `live` turns true when the stream is open; level() is 0 (quiet room) to 1 (blowing hard).
   * If the microphone wasn't allowed, `live` simply stays false.
   */
  listen() {
    let stream = null, source = null, analyser = null, rawAnalyser = null, lowpass = null, data = null;
    let stopped = false, floor = null, rms = 0, rawRms = 0;
    const loudness = (node) => {
      node.getFloatTimeDomainData(data);
      let sum = 0;
      for (const v of data) sum += v * v;
      return Math.sqrt(sum / data.length);
    };
    const handle = {
      live: false,
      get min() { return micTuning.min; },
      level() {
        if (!analyser) return 0;
        const T = micTuning;
        const hz = T.lowpass > 0 ? T.lowpass : 20000;                // 0 = no filter: open it all the way
        if (lowpass.frequency.value !== hz) lowpass.frequency.value = hz;
        rms = loudness(analyser);
        rawRms = loudness(rawAnalyser);
        // The room noise: drops quickly to a new quiet level, creeps up only very slowly.
        floor = floor === null ? Math.min(rms, 0.03) : rms < floor ? floor + (rms - floor) * 0.3 : floor + (rms - floor) * 0.002;
        return Math.min(1, Math.max(0, (rms - floor * T.room - T.margin) / T.full));
      },
      /** For the Blow Lab and the dev readout. rawRms is before the filter. */
      raw() { return { rms, rawRms, floor: floor ?? 0 }; },
      stop() {
        stopped = true; handle.live = false; analyser = null;
        source?.disconnect(); source = null;
        if (stream) stopTracks(stream);
        stream = null;
      },
    };
    const context = status === 'on' ? sound.context() : null;
    if (context) {
      navigator.mediaDevices.getUserMedia(micConstraints).then((s) => {
        if (stopped) { stopTracks(s); return; }
        stream = s;
        source = context.createMediaStreamSource(s);
        lowpass = context.createBiquadFilter(); lowpass.type = 'lowpass';
        analyser = context.createAnalyser(); analyser.fftSize = 1024;
        rawAnalyser = context.createAnalyser(); rawAnalyser.fftSize = 1024;
        data = new Float32Array(analyser.fftSize);
        source.connect(lowpass).connect(analyser);
        source.connect(rawAnalyser);
        handle.live = true;
      }).catch(() => { /* the fallback is always there */ });
    }
    return handle;
  },
};
