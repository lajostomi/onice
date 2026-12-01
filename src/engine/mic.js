// The microphone, used only to measure LOUDNESS (for blowing). Nothing is recorded, stored or sent.
//
// Permission is asked once, together with the camera, on the first screen (engine/permissions.js), so the
// browser's prompt never appears in the middle of a timer. The stream is only open while a game is listening.
// Needs HTTPS or localhost; everywhere else the games just use their touch / keyboard fallback.

import { sound } from './sound.js';

// Tuned 2026-12-01 for the iPad, whose microphone is very quiet with auto gain switched off: blowing hard
// barely registered with the old values (0.16 / 0.015 / 1.5). 3× and 10× were still too little, so it is now
// about 25×, and the filter lets more of the breath through (see LOWPASS).
const FULL = 0.006;         // loudness above the room noise that counts as blowing as hard as possible
const MARGIN = 0.0008;      // ignored: small noises just above the room noise
const ROOM = 1.2;           // anything under 1.2 × the room noise is the room, not blowing
// Only the low part of the sound is measured, so the game's own beeps are mostly ignored. It was 500 Hz, but
// the iPad already filters out much of the low rumble of breath, so the cut is higher now.
const LOWPASS = 2000;       // Hz

let status = 'unasked';     // 'unasked' | 'on' | 'off'

export const micConstraints = {
  // The browser's clean-up filters treat blowing as noise and remove it, so they are switched off.
  audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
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
    let stream = null, source = null, analyser = null, data = null;
    let stopped = false, floor = null, rms = 0;
    const handle = {
      live: false,
      level() {
        if (!analyser) return 0;
        analyser.getFloatTimeDomainData(data);
        let sum = 0;
        for (const v of data) sum += v * v;
        rms = Math.sqrt(sum / data.length);
        // The room noise: drops quickly to a new quiet level, creeps up only very slowly.
        floor = floor === null ? Math.min(rms, 0.03) : rms < floor ? floor + (rms - floor) * 0.3 : floor + (rms - floor) * 0.002;
        return Math.min(1, Math.max(0, (rms - floor * ROOM - MARGIN) / FULL));
      },
      raw() { return { rms, floor: floor ?? 0 }; },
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
        const lowpass = context.createBiquadFilter(); lowpass.type = 'lowpass'; lowpass.frequency.value = LOWPASS;
        analyser = context.createAnalyser(); analyser.fftSize = 1024;
        data = new Float32Array(analyser.fftSize);
        source.connect(lowpass).connect(analyser);
        handle.live = true;
      }).catch(() => { /* the fallback is always there */ });
    }
    return handle;
  },
};
