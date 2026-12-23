import { Flat, FW, FB, PALETTE } from '../engine/Flat.js';
import { rand, randInt, clamp } from '../engine/utils.js';

export const PARTS = 10;
const W = (FW * 2 - 1) / PARTS;
const px = (i) => -FW + 0.5 + W * (i + 0.5);
const BASE = -4;

export default class TideWall extends Flat {
  start() {
    this.frame({ top: '#8fd0f0', bottom: '#f2e2b0', panel: 0xd9c27a, rails: 0x8a7440 });
    this.wall = [];
    for (let i = 0; i < PARTS; i++) this.wall.push({ hp: 3, mesh: this.rect(px(i), BASE, W - 0.15, 3, 0xc99a50, { z: 0.2, shine: 0.25 }) });
    this.rect(0, FB + 0.9, 3, 1.8, 0xd8402a, { z: -0.2 });
    this.waves = []; this.spawnIn = 1.2; this.flood = 0; this.t = 0; this.held = 0;
    this.hud.hint('Waves wear your sand wall down · click a part of the wall to pat more sand onto it · water through a gap floods the camp');
  }

  show(i) {
    const s = this.wall[i];
    s.mesh.visible = s.hp > 0;
    s.mesh.scale.y = Math.max(0.01, s.hp / 3);
    s.mesh.position.y = BASE - 1.5 + (s.hp / 3) * 1.5;
  }

  build(i) {
    const s = this.wall[i];
    if (s.hp >= 3 || this.cool > 0) return;
    s.hp++; this.cool = 0.22; this.show(i); this.audio.blip(s.hp * 3); this.pop(px(i), BASE, 0xc99a50, 6, 3);
  }

  launch() {
    const i = randInt(0, PARTS - 1);
    this.waves.push({ i, y: 9, mesh: this.rect(px(i), 9, W - 0.2, 0.9, 0x2f9ae0, { z: 0.3 }) });
  }

  update(dt) {
    this.t += dt; this.cool = Math.max(0, (this.cool || 0) - dt); this.spawnIn -= dt;
    if (this.spawnIn <= 0) { this.spawnIn = Math.max(0.3, 1.1 - this.t * 0.012) * rand(0.7, 1.3); this.launch(); }
    if (this.clickedNow()) {
      const m = this.mouse();
      if (m.y < BASE + 3) this.build(clamp(Math.floor((m.x + FW - 0.5) / W), 0, PARTS - 1));
    }
    for (let k = this.waves.length - 1; k >= 0; k--) {
      const w = this.waves[k];
      w.y -= (4.5 + Math.min(3, this.t * 0.04)) * dt; w.mesh.position.y = w.y;
      const s = this.wall[w.i];
      if (s.hp > 0 && w.y <= BASE + 0.8) {
        s.hp--; this.held++; this.score += 5; this.show(w.i); this.audio.thud(); this.pop(px(w.i), w.y, 0x8ad4ff, 8);
        this.remove(w.mesh); this.waves.splice(k, 1);
      } else if (w.y <= FB + 2) {
        this.flood += 20; this.audio.bad(); this.pop(px(w.i), w.y, 0x2f9ae0, 16); this.remove(w.mesh); this.waves.splice(k, 1);
      }
    }
    this.fx(dt);
    this.stat('Score', this.score); this.stat('Waves stopped', this.held); this.stat('Flood', `${Math.min(100, this.flood)}%`, this.flood >= 60);
    if (this.flood >= 100) { this.audio.lose(); this.end(this.score, `Your wall stopped ${this.held} waves.`); }
  }
}
