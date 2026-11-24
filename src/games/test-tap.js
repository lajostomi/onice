// Dummy microgame used to test the whole game loop. Also a minimal example of the §7 contract.
// Tap the big button to win. It shrinks as the day goes on.

export default {
  id: 'test-tap',
  title: 'Test Tap',
  verb: 'TAP!',
  day: 1,
  gesture: 'tap',
  baseDuration: 3,
  timeoutResult: 'fail',
  background: '#FF4B3E',
  sprites: [],
  sounds: ['ui_tap'],
  placeholder: true,              // used for any day that has no real games yet
  successLines: ['One tap. Zero stress.', 'Button: conquered.'],

  create(api) {
    const { fx, sound, width, height } = api;
    const radius = 150 - api.difficulty * 60;
    const cx = width / 2, cy = height / 2 - 20;
    const particles = fx.createParticles();
    const squash = fx.createSquash();
    let t = 0, done = false;

    return {
      update(dt) { t += dt; squash.update(dt); particles.update(dt); },

      draw(g) {
        const bob = done ? 0 : Math.sin(t * 5 * api.speed) * 6;
        g.save();
        g.translate(cx, cy + bob);
        g.scale(squash.sx, squash.sy);
        g.fillStyle = '#1A1A1A'; g.beginPath(); g.arc(8, 10, radius, 0, Math.PI * 2); g.fill();
        g.fillStyle = done ? '#3DDC97' : '#FFFDF6'; g.strokeStyle = '#1A1A1A'; g.lineWidth = 8;
        g.beginPath(); g.arc(0, 0, radius, 0, Math.PI * 2); g.fill(); g.stroke();
        g.fillStyle = '#1A1A1A'; g.font = `${radius * 0.6}px "Lilita One", sans-serif`;
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(done ? 'OK!' : 'TAP', 0, 6);
        g.restore();
        particles.draw(g);
      },

      pointerDown(p) {
        if (done || Math.hypot(p.x - cx, p.y - cy) > radius + 20) return;   // +20: forgiving for fingers
        done = true;
        squash.hit(1);
        particles.burst(cx, cy, { kind: 'sparkle', count: 16 });
        sound.play('fx_sparkle');
        api.win();
      },
      pointerMove() {}, pointerUp() {},
      destroy() { particles.clear(); },
    };
  },
};
