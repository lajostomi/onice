// Pointer Events only. Mouse, finger and pen all arrive through the same code path.
// The ONLY place that converts screen pixels to logical 1024×768 coordinates is toLogical() below.

export const LOGICAL_W = 1024;
export const LOGICAL_H = 768;

export function createInput(canvas, handlers = {}) {
  // Live state any screen can read: where the pointer is and whether it's pressed.
  const pointer = { x: LOGICAL_W / 2, y: LOGICAL_H / 2, down: false, inside: false };
  // Recent positions, used by the dev "pointer trail" and by swipe detection later.
  const trail = [];
  let activeId = null;   // ignore a second finger so games always see ONE pointer

  function toLogical(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * LOGICAL_W,
      y: ((e.clientY - r.top) / r.height) * LOGICAL_H,
    };
  }

  function makeEvent(e) {
    const { x, y } = toLogical(e);
    return { x, y, id: e.pointerId, type: e.pointerType, time: e.timeStamp };
  }

  function remember(p) {
    trail.push({ x: p.x, y: p.y, t: p.time });
    if (trail.length > 40) trail.shift();
  }

  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (activeId !== null) return;
    activeId = e.pointerId;
    // Capture keeps the drag alive even if the finger leaves the canvas (e.g. into the letterbox).
    try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* not fatal */ }
    const p = makeEvent(e);
    pointer.x = p.x; pointer.y = p.y; pointer.down = true; pointer.inside = true;
    trail.length = 0;
    remember(p);
    handlers.onDown?.(p);
  });

  canvas.addEventListener('pointermove', (e) => {
    e.preventDefault();
    // Mouse hover (no button) is allowed through for desktop; other pointers must be the active one.
    if (activeId !== null && e.pointerId !== activeId) return;
    const p = makeEvent(e);
    pointer.x = p.x; pointer.y = p.y; pointer.inside = true;
    remember(p);
    handlers.onMove?.(p);
  });

  function end(e) {
    if (e.pointerId !== activeId) return;
    activeId = null;
    const p = makeEvent(e);
    pointer.x = p.x; pointer.y = p.y; pointer.down = false;
    handlers.onUp?.(p);
  }
  canvas.addEventListener('pointerup', (e) => { e.preventDefault(); end(e); });
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('pointerleave', () => { if (activeId === null) pointer.inside = false; });

  // Mouse wheel (desktop only; used to scroll the dev style sheet).
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); handlers.onWheel?.(e.deltaY); }, { passive: false });

  // Belt and braces against iOS gestures: no pinch, no long-press menu, no double-tap zoom.
  const block = (e) => e.preventDefault();
  for (const type of ['contextmenu', 'gesturestart', 'gesturechange', 'gestureend', 'dblclick', 'selectstart', 'dragstart']) {
    document.addEventListener(type, block);
  }
  document.addEventListener('touchmove', block, { passive: false });

  return { pointer, trail };
}
