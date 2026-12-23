import { Flat, PALETTE } from '../engine/Flat.js';
import { rand, chance } from '../engine/utils.js';

const OUTER = 7;
const INNER = 3;
const CY = 0.5;

export default class OrbitSwing extends Flat {
  start() {
    this.frame({ top: '#12083a', bottom: '#030110', panel: 0x0d0826, rails: 0x3c2a80 });
    this.disc(0, CY, 1.6, 0xff9a3a, { shine: 1 });
    for (const r of [INNER, OUTER]) for (let i = 0; i < 36; i++) this.disc(Math.cos((i / 36) * Math.PI * 2) * r, CY + Math.sin((i / 36) * Math.PI * 2) * r, 0.07, 0x5a4aa0, { z: -0.6 });
    this.ship = this.disc(OUTER, CY, 0.55, PALETTE.cyan, { z: 0.4 });
    this.a = 0; this.r = OUTER; this.items = []; this.stars = 0; this.spawnIn = 0.4; this.t = 0;
    this.hud.hint('Your ship circles the sun · hold the mouse button or Space to drop to the inner ring, let go to swing back out · grab stars, miss the red mines');
  }

  place(mine, angle, r) {
    const mesh = this.disc(Math.cos(angle) * r, CY + Math.sin(angle) * r, mine ? 0.55 : 0.45, mine ? 0xff2a4a : 0xffe14a, { z: 0.2, shine: 0.9 });
    this.items.push({ mesh, mine, a: angle, r, life: 9 });
  }

  update(dt) {
    this.t += dt;
    const inner = this.input.down || this.input.key('Space', 'ArrowDown', 'KeyS');
    this.r += ((inner ? INNER : OUTER) - this.r) * Math.min(1, dt * 9);
    const speed = Math.min(3.4, 1.6 + this.t * 0.02);
    this.a += speed * dt * (OUTER / (this.r + 2.5));
    this.ship.position.set(Math.cos(this.a) * this.r, CY + Math.sin(this.a) * this.r, 0.4);
    this.spawnIn -= dt;
    if (this.spawnIn <= 0 && this.items.length < 10) {
      this.spawnIn = 0.55;
      this.place(chance(Math.min(0.45, 0.2 + this.t * 0.004)), this.a + rand(1.6, 4.2), chance(0.5) ? INNER : OUTER);
    }
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      it.life -= dt;
      if (Math.hypot(it.mesh.position.x - this.ship.position.x, it.mesh.position.y - this.ship.position.y) < 0.95) {
        if (it.mine) { this.audio.boom(); this.pop(it.mesh.position.x, it.mesh.position.y, 0xff2a4a, 24, 9); this.end(this.score, `You collected ${this.stars} stars.`); return; }
        this.stars++; this.score += inner ? 15 : 10; this.audio.pickup(); this.pop(it.mesh.position.x, it.mesh.position.y, 0xffe14a, 10);
        this.remove(it.mesh); this.items.splice(i, 1);
      } else if (it.life <= 0) { this.remove(it.mesh); this.items.splice(i, 1); }
    }
    this.fx(dt);
    this.stat('Score', this.score); this.stat('Stars', this.stars);
  }
}
