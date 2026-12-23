import { Flat, FW, FB, FT, PALETTE } from '../engine/Flat.js';
import { rand, clamp } from '../engine/utils.js';

const TIME = 60;

export default class KiteRings extends Flat {
  start() {
    this.frame({ top: '#3b82c4', bottom: '#bfe3ff', panel: 0x5fa8e0, rails: 0x2b6aa0 });
    this.kite = this.rect(-5, 0, 1.1, 1.1, PALETTE.pink, { z: 0.4, d: 0.2 });
    this.kite.rotation.z = Math.PI / 4;
    this.tail = [];
    for (let i = 1; i <= 5; i++) this.tail.push(this.disc(-5 - i * 0.6, 0, 0.16, PALETTE.amber, { z: 0.3 }));
    this.rings = []; this.vx = 0; this.vy = 0; this.t = TIME; this.spawnIn = 0.6; this.wind = 0; this.gust = 2; this.streak = 0; this.caught = 0;
    this.hud.hint('Fly the kite with the arrows, WASD or the stick · pass through the rings · gusts of wind push you about · a streak is worth more');
  }

  launch() {
    const y = rand(FB + 2, FT - 2); const gold = Math.random() < 0.15;
    const top = this.disc(FW + 1, y + 1.4, 0.35, gold ? PALETTE.amber : PALETTE.white);
    const low = this.disc(FW + 1, y - 1.4, 0.35, gold ? PALETTE.amber : PALETTE.white);
    this.rings.push({ x: FW + 1, y, gold, parts: [top, low], done: false });
  }

  update(dt) {
    this.t -= dt; this.gust -= dt; this.spawnIn -= dt;
    if (this.gust <= 0) { this.gust = rand(2, 4); this.wind = rand(-9, 9); if (Math.abs(this.wind) > 5) this.hud.toast(this.wind > 0 ? 'Gust up!' : 'Gust down!', 600); }
    if (this.spawnIn <= 0) { this.spawnIn = 1.5; this.launch(); }
    this.vx += (this.axisX() * 26 - this.vx * 3.5) * dt;
    this.vy += (this.axisY() * 30 + this.wind - this.vy * 3.5) * dt;
    const k = this.kite.position;
    k.x = clamp(k.x + this.vx * dt, -FW + 1, FW - 1);
    k.y = clamp(k.y + this.vy * dt, FB + 1, FT - 1);
    let px = k.x; let py = k.y;
    for (const d of this.tail) { d.position.x += (px - 0.6 - d.position.x) * Math.min(1, dt * 14); d.position.y += (py - d.position.y) * Math.min(1, dt * 14); px = d.position.x; py = d.position.y; }
    const speed = 6 + (TIME - this.t) * 0.08;
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      const before = r.x; r.x -= speed * dt;
      for (const p of r.parts) p.position.x = r.x;
      if (!r.done && before >= k.x && r.x < k.x) {
        r.done = true;
        if (Math.abs(k.y - r.y) < 1.4) {
          this.streak++; this.caught++;
          this.score += (r.gold ? 30 : 10) + Math.min(10, this.streak - 1) * 2;
          this.pop(k.x, r.y, r.gold ? PALETTE.amber : PALETTE.lime, 10); this.audio.blip(Math.min(12, this.streak));
        } else { this.streak = 0; this.audio.bad(); }
      }
      if (r.x < -FW - 1) { for (const p of r.parts) this.remove(p); this.rings.splice(i, 1); }
    }
    this.fx(dt);
    this.stat('Score', this.score); this.stat('Streak', this.streak); this.stat('Time', Math.ceil(Math.max(0, this.t)), this.t < 10);
    if (this.t <= 0) { this.audio.win(); this.end(this.score, `You flew through ${this.caught} rings.`); }
  }
}
