import { Flat, FW, FB, PALETTE } from '../engine/Flat.js';
import { randInt, clamp } from '../engine/utils.js';

export const COLS = 6;
export const ROWS = 4;
const wx = (c) => (c - (COLS - 1) / 2) * 3.1;
const wy = (r) => -3 + r * 3.1;

export default class FireBrigade extends Flat {
  start() {
    this.frame({ top: '#141a33', bottom: '#2b1c2e', panel: 0xa8604a, rails: 0x2a1c24 });
    this.fires = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      this.rect(wx(c), wy(r), 2.2, 2.2, 0x6f8fd0, { z: -0.6, shine: 0.45 });
      const flame = this.disc(wx(c), wy(r), 0.95, 0xff7a1a, { z: -0.1 });
      flame.visible = false;
      this.fires.push({ c, r, heat: 0, flame });
    }
    this.hose = this.rect(0, FB + 0.4, 1.4, 0.8, 0xd8402a);
    this.damage = 0; this.out = 0; this.igniteIn = 0.5; this.t = 0; this.water = 100;
    this.hud.hint('Hold the mouse button on a burning window to spray it · water runs low if you never stop · fires spread, and too much damage loses the building');
  }

  ignite(f) { if (f.heat <= 0) { f.heat = 0.35; f.flame.visible = true; } }

  update(dt) {
    this.t += dt; this.igniteIn -= dt;
    if (this.igniteIn <= 0) { this.igniteIn = Math.max(1, 2.8 - this.t * 0.03); this.ignite(this.fires[randInt(0, this.fires.length - 1)]); }
    const m = this.mouse();
    const spraying = this.input.down && this.water > 0;
    this.water = clamp(this.water + (this.input.down ? -18 : 30) * dt, 0, 100);
    this.hose.position.x = clamp(m.x, -FW + 1, FW - 1);
    if (spraying && Math.random() < dt * 40) this.pop(m.x, m.y, PALETTE.cyan, 1, 3);
    let burning = 0;
    for (const f of this.fires) {
      if (f.heat <= 0) continue;
      if (spraying && Math.abs(m.x - wx(f.c)) < 1.4 && Math.abs(m.y - wy(f.r)) < 1.4) f.heat -= 1.6 * dt;
      else f.heat = Math.min(1, f.heat + 0.12 * dt);
      if (f.heat <= 0) { f.heat = 0; f.flame.visible = false; this.out++; this.score += 10; this.audio.good(); this.pop(wx(f.c), wy(f.r), PALETTE.white, 8); continue; }
      burning++;
      f.flame.scale.setScalar(0.35 + f.heat * 0.75 + Math.sin(this.time * 12 + f.c) * 0.04);
      if (f.heat >= 1) {
        this.damage += 2.2 * dt;
        if (Math.random() < 0.12 * dt) {
          const near = this.fires.filter((o) => o.heat <= 0 && Math.abs(o.c - f.c) + Math.abs(o.r - f.r) === 1);
          if (near.length) this.ignite(near[randInt(0, near.length - 1)]);
        }
      }
    }
    this.fx(dt);
    this.stat('Score', this.score); this.stat('Fires', burning); this.stat('Water', Math.round(this.water), this.water < 20);
    this.stat('Damage', `${Math.floor(this.damage)}%`, this.damage > 70);
    if (this.damage >= 100) { this.audio.lose(); this.end(this.score, `You put out ${this.out} fires before the building was lost.`); }
  }
}
