import { Flat, FW, FB, FT, PALETTE } from '../engine/Flat.js';
import { rand, clamp } from '../engine/utils.js';

export default class UmbrellaWalk extends Flat {
  start() {
    this.frame({ top: '#4a5a74', bottom: '#1a2230', panel: 0x3a4860, rails: 0x222c40 });
    this.rect(0, FB + 0.4, FW * 2, 0.8, 0x6a6f7a, { shine: 0.2 });
    this.cat = this.disc(0, FB + 1.6, 0.8, 0xff9a3a, { z: 0.2, shine: 0.3 });
    this.ears = [-0.45, 0.45].map((dx) => this.disc(dx, FB + 2.4, 0.25, 0xff9a3a, { z: 0.2 }));
    this.canopy = this.rect(0, FB + 4.4, 3.6, 0.6, PALETTE.pink, { z: 0.4 });
    this.stick = this.rect(0, FB + 3.5, 0.18, 1.6, PALETTE.white, { z: 0.3 });
    this.x = 0; this.catX = 0; this.dir = 1; this.turnIn = 2; this.drops = []; this.spawnIn = 0; this.wet = 0; this.t = 0;
    this.hud.hint('Keep the walking cat dry: move the umbrella with the mouse or left and right · the wind slants the rain · a soaked cat goes home');
  }

  rain(x, y) { this.drops.push({ mesh: this.rect(x, y, 0.14, 0.55, 0x8ad4ff, { z: 0.25, d: 0.1 }), vx: this.wind || 0 }); }

  update(dt) {
    this.t += dt; this.turnIn -= dt; this.spawnIn -= dt;
    this.wind = Math.sin(this.t * 0.45) * Math.min(5, 1 + this.t * 0.08);
    if (this.turnIn <= 0) { this.turnIn = rand(1.2, 3.5); this.dir = -this.dir; }
    this.catX = clamp(this.catX + this.dir * (2 + Math.min(2.5, this.t * 0.04)) * dt, -FW + 2, FW - 2);
    if (Math.abs(this.catX) >= FW - 2) this.dir = -Math.sign(this.catX);
    const m = this.mouse();
    if (this.axisX()) { this.x = clamp(this.x + this.axisX() * 11 * dt, -FW + 1, FW - 1); this.mouseWas = m.x; }
    else if (this.mouseWas === undefined || Math.abs(m.x - this.mouseWas) > 0.2) { this.x = clamp(this.x + clamp(m.x - this.x, -12 * dt, 12 * dt), -FW + 1, FW - 1); this.mouseWas = undefined; }
    this.cat.position.x = this.catX; this.ears.forEach((e, i) => { e.position.x = this.catX + (i ? 0.45 : -0.45); });
    this.canopy.position.x = this.stick.position.x = this.x;
    if (this.spawnIn <= 0) {
      this.spawnIn = Math.max(0.035, 0.11 - this.t * 0.001);
      this.rain(rand(-FW - 3, FW + 3), FT + 1);
    }
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i]; const p = d.mesh.position;
      p.x += d.vx * dt; p.y -= 13 * dt;
      let gone = p.y < FB + 0.8;
      if (!gone && p.y <= FB + 4.7 && p.y > FB + 4 && Math.abs(p.x - this.x) < 1.8) gone = true;
      else if (!gone && Math.hypot(p.x - this.catX, p.y - (FB + 1.8)) < 0.95) { gone = true; this.wet += 2; this.audio.blip(1); }
      d.mesh.visible = Math.abs(p.x) < FW && p.y < FT;
      if (gone) { this.remove(d.mesh); this.drops.splice(i, 1); }
    }
    this.wet = Math.max(0, this.wet - 0.8 * dt);
    this.score = Math.floor(this.t * 5);
    this.fx(dt);
    this.stat('Score', this.score); this.stat('Wet', `${Math.floor(Math.min(100, this.wet))}%`, this.wet > 70);
    if (this.wet >= 100) { this.audio.lose(); this.end(this.score, `The cat stayed out ${Math.floor(this.t)} seconds.`); }
  }
}
