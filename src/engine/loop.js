// Fixed-purpose game loop: calls update(dt) and draw() once per animation frame.
// dt is clamped so a background tab or a hiccup never causes a giant jump.

export function startLoop(update, draw) {
  let last = performance.now();
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    update(dt);
    draw();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
