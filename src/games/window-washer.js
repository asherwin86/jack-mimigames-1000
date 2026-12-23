import { Flat, PALETTE } from '../engine/Flat.js';
import { rand, randInt } from '../engine/utils.js';

const TIME = 60;

export default class WindowWasher extends Flat {
  start() {
    this.frame({ top: '#2d5d86', bottom: '#0d1c2b', panel: 0x39556e, rails: 0x1d2f40 });
    this.rect(0, 0.5, 17, 13, 0x9fd8f5, { z: -0.8, shine: 0.35 });
    this.rect(0, 0.5, 0.35, 13, 0xe8eef4, { z: -0.3, shine: 0.2 });
    this.rect(0, 0.5, 17, 0.35, 0xe8eef4, { z: -0.3, shine: 0.2 });
    this.dirt = []; this.t = TIME; this.windows = 0; this.scrubbed = 0; this.last = null;
    this.sponge = this.rect(0, 0, 1.8, 1.1, 0xffd84a, { z: 1.2, d: 0.4, shine: 0.4 });
    this.soil();
    this.hud.hint('Hold the mouse button and scrub back and forth to wipe the dirt off · a clean window brings the next one and a few more seconds');
  }

  soil() {
    const n = Math.min(40, 18 + this.windows * 3);
    for (let i = 0; i < n; i++) {
      const m = this.disc(rand(-7.8, 7.8), rand(-5.2, 6.2), rand(0.55, 0.95), [0x6b4a2a, 0x57603a, 0x4a3a30][randInt(0, 2)], { z: -0.2, shine: 0.15 });
      m.scale.z = 0.25; m.userData = { grime: 1 };
      this.dirt.push(m);
    }
  }

  update(dt) {
    this.t -= dt;
    const m = this.mouse();
    this.sponge.position.set(m.x, m.y, 1.2);
    const moved = this.last ? Math.hypot(m.x - this.last[0], m.y - this.last[1]) : 0;
    this.last = [m.x, m.y];
    if (this.input.down && moved > 0.01) {
      for (let i = this.dirt.length - 1; i >= 0; i--) {
        const d = this.dirt[i];
        if (Math.hypot(d.position.x - m.x, d.position.y - m.y) > 1.4) continue;
        d.userData.grime -= Math.min(moved, 2) * 0.45;
        const s = Math.max(0.2, d.userData.grime); d.scale.set(s, s, 0.25);
        if (d.userData.grime <= 0) {
          this.pop(d.position.x, d.position.y, PALETTE.white, 5, 4); this.remove(d); this.dirt.splice(i, 1);
          this.score += 5; this.scrubbed++; this.audio.blip(randInt(3, 9));
        }
      }
    }
    if (!this.dirt.length) { this.windows++; this.score += 50; this.t = Math.min(TIME, this.t + 8); this.audio.good(); this.hud.toast('Sparkling! +50', 800); this.soil(); }
    this.fx(dt);
    this.stat('Score', this.score); this.stat('Windows', this.windows); this.stat('Time', Math.ceil(Math.max(0, this.t)), this.t < 10);
    if (this.t <= 0) { this.audio.win(); this.end(this.score, `You cleaned ${this.windows} windows and scrubbed ${this.scrubbed} marks.`); }
  }
}
