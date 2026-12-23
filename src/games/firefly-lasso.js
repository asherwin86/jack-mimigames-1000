import { Flat, FW, FB, FT, PALETTE } from '../engine/Flat.js';
import { rand, randInt } from '../engine/utils.js';

const TIME = 60;

/** Is the point inside the closed loop? (ray casting) */
export function inLoop(x, y, loop) {
  let inside = false;
  for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
    const [xi, yi] = loop[i]; const [xj, yj] = loop[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

export default class FireflyLasso extends Flat {
  start() {
    this.frame({ top: '#0c1a2e', bottom: '#06100a', panel: 0x0d1b16, rails: 0x2c4a32 });
    this.bugs = []; this.path = []; this.dots = []; this.t = TIME; this.caught = 0;
    for (let i = 0; i < 9; i++) this.add_(false);
    for (let i = 0; i < 3; i++) this.add_(true);
    this.hud.hint('Hold the mouse button and draw a loop round the fireflies, then let go · more in one loop is worth much more · never circle a wasp');
  }

  add_(wasp) {
    const mesh = this.disc(rand(-FW + 1, FW - 1), rand(FB + 1, FT - 1), wasp ? 0.55 : 0.32, wasp ? 0xff3a3a : 0xd8ff5a, { z: 0.2, shine: 1 });
    this.bugs.push({ mesh, wasp, vx: rand(-2, 2), vy: rand(-2, 2), turn: rand(0.5, 2) });
  }

  clearPath() { for (const d of this.dots) this.remove(d); this.dots = []; this.path = []; }

  close() {
    if (this.path.length > 5) {
      const inside = this.bugs.filter((b) => inLoop(b.mesh.position.x, b.mesh.position.y, this.path));
      const wasps = inside.filter((b) => b.wasp).length;
      if (wasps) { this.t -= 7; this.audio.bad(); this.hud.toast('Stung! -7 seconds', 800); }
      else if (inside.length) {
        this.caught += inside.length; this.score += inside.length * inside.length * 10; this.audio.good();
        if (inside.length > 1) this.hud.toast(`${inside.length} at once!`, 700);
        for (const b of inside) { this.pop(b.mesh.position.x, b.mesh.position.y, 0xd8ff5a, 8); this.remove(b.mesh); this.bugs.splice(this.bugs.indexOf(b), 1); this.add_(false); }
      }
    }
    this.clearPath();
  }

  update(dt) {
    this.t -= dt;
    for (const b of this.bugs) {
      b.turn -= dt;
      if (b.turn <= 0) { b.turn = rand(0.5, 2); b.vx = rand(-2.6, 2.6); b.vy = rand(-2.6, 2.6); }
      const p = b.mesh.position;
      p.x += b.vx * dt; p.y += b.vy * dt;
      if (p.x < -FW + 0.5 || p.x > FW - 0.5) { b.vx = -b.vx; p.x = Math.max(-FW + 0.5, Math.min(FW - 0.5, p.x)); }
      if (p.y < FB + 0.5 || p.y > FT - 0.5) { b.vy = -b.vy; p.y = Math.max(FB + 0.5, Math.min(FT - 0.5, p.y)); }
    }
    if (this.input.down) {
      const m = this.mouse(); const last = this.path.at(-1);
      if (!last || Math.hypot(m.x - last[0], m.y - last[1]) > 0.35) {
        this.path.push([m.x, m.y]);
        this.dots.push(this.disc(m.x, m.y, 0.13, PALETTE.white, { z: 0.6 }));
        if (this.path.length > 90) { this.path.shift(); this.remove(this.dots.shift()); }
      }
    } else if (this.path.length) this.close();
    this.fx(dt);
    this.stat('Score', this.score); this.stat('Caught', this.caught); this.stat('Time', Math.ceil(Math.max(0, this.t)), this.t < 10);
    if (this.t <= 0) { this.audio.win(); this.end(this.score, `You caught ${this.caught} fireflies.`); }
  }
}
