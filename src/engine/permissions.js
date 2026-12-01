// Camera and microphone permission, asked for TOGETHER on the first screen, so the browser shows one prompt
// and nothing interrupts the game later. Nothing is recorded: the camera is only used to see the badge card
// cover it, the microphone only to measure loudness. Refusing is fine, everything has a touch fallback.

import { mic, micConstraints } from './mic.js';

export const devicesSupported = () => !!(window.isSecureContext && navigator.mediaDevices?.getUserMedia);

/** Open the devices just long enough to get the permission, then close them again. */
async function ask(constraints) {
  const stream = await navigator.mediaDevices.getUserMedia(constraints);
  stream.getTracks().forEach((track) => track.stop());
}

export async function askForCameraAndMic() {
  if (!devicesSupported()) { mic.decline(); return; }
  try {
    await ask({ video: { facingMode: 'user' }, ...micConstraints });
    mic.grant();
  } catch (err) {
    // "Not allowed" is the player's answer. Anything else usually means one of the two is missing,
    // so the microphone gets its own try (the badge screen tries the camera again by itself).
    if (err.name === 'NotAllowedError') { mic.decline(); return; }
    try { await ask(micConstraints); mic.grant(); } catch (_) { mic.decline(); }
  }
}
