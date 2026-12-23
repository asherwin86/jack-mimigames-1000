import { Flat, FW, FB, FT, PALETTE } from '../engine/Flat.js';
import { rand, clamp } from '../engine/utils.js';

const HOME = { x: 0, y: FB + 2 };

export default class LighthouseKeeper extends Flat {
  start() {
    this.frame({ top: '#0b1430', bottom: '#04070f', panel: 0x17325c, rails: 0x23406f });
    this.rect(0, FB + 0.8, 3, 1.4, 0x7b8092, { shine: 0.25 });
    this.rect(0, FB + 2, 1.1, 2.2, 0xf2f2f2, { z: 0.2 });
    this.lamp = this.disc(HOME.x, FB + 3.4, 0.55, PALETTE.amber, { z: 0.5, shine: 1 });
    this.beam = [];
    for (let i = 1; i <= 16; i++) this.beam.push(this.disc(0, 0, 0.12 + i * 0.025, 0xfff2a8, { z: -0.6, shine: 0.6 }));
    this.angle = Math.PI / 2; this.ships = []; this.spawnIn = 1; this.saved = 0; this.wrecks = 0;
    this.hud.hint('Point the light with the mouse (or left and right) · a ship in the beam steers safely to harbour · a ship left in the dark is wrecked · three wrecks and it is over');
  }

  launch() {
    const x = rand(-FW + 1, FW - 1);
    const mesh = this.rect(x, FT + 0.5, 1.5, 0.8, 0xc7553a, { z: 0.3 });
    this.ships.push({ mesh, x, y: FT + 0.5, lit: 0, dark: 0, safe: false, vx: rand(-1, 1) });
  }

  inBeam(x, y) {
    const a = Math.atan2(y - (FB + 3.4), x);
    return Math.abs(Math.atan2(Math.sin(a - this.angle), Math.cos(a - this.angle))) < 0.17;
  }

  update(dt) {
    const m = this.mouse();
    const turn = this.axisX();
    if (turn) { this.angle = clamp(this.angle - turn * 2.2 * dt, 0.1, Math.PI - 0.1); this.keyed = true; this.lastMouse = [m.x, m.y]; }
    else if (!this.keyed || !this.lastMouse || Math.hypot(m.x - this.lastMouse[0], m.y - this.lastMouse[1]) > 0.3) {
      this.keyed = false;
      this.angle = clamp(Math.atan2(Math.max(0.1, m.y - (FB + 3.4)), m.x), 0.1, Math.PI - 0.1);
    }
    this.beam.forEach((d, i) => {
      d.position.set(Math.cos(this.angle) * (i + 1) * 1.05, FB + 3.4 + Math.sin(this.angle) * (i + 1) * 1.05, -0.6);
      d.visible = Math.abs(d.position.x) < FW && d.position.y < FT;
    });
    this.spawnIn -= dt;
    if (this.spawnIn <= 0) { this.spawnIn = Math.max(1.6, 4 - this.saved * 0.12); this.launch(); }
    for (let i = this.ships.length - 1; i >= 0; i--) {
      const s = this.ships[i];
      if (!s.safe) {
        if (this.inBeam(s.x, s.y)) {
          s.lit += dt; s.dark = Math.max(0, s.dark - dt * 2);
          if (s.lit > 0.8) { s.safe = true; s.mesh.material.color.setHex(0x6cff9a); s.mesh.material.emissive.setHex(0x2f9a55); this.saved++; this.score += 20; this.audio.good(); }
        } else s.dark += dt;
        s.x = clamp(s.x + s.vx * dt, -FW + 1, FW - 1); s.y -= (1.1 + Math.min(1.2, this.saved * 0.05)) * dt;
        if (s.y <= FB + 2.2 || s.dark > 7.5) {
          this.wrecks++; this.pop(s.x, s.y, 0xff8a3a, 18); this.audio.boom(); this.remove(s.mesh); this.ships.splice(i, 1); continue;
        }
      } else {
        const side = s.x < 0 ? -1 : 1;
        s.x += side * 6 * dt;
        if (Math.abs(s.x) > FW) { this.remove(s.mesh); this.ships.splice(i, 1); continue; }
      }
      s.mesh.position.set(s.x, s.y, 0.3);
    }
    this.fx(dt);
    this.stat('Score', this.score); this.stat('Saved', this.saved); this.stat('Wrecks', `${this.wrecks}/3`, this.wrecks >= 2);
    if (this.wrecks >= 3) { this.audio.lose(); this.end(this.score, `You brought ${this.saved} ships safely in.`); }
  }
}
