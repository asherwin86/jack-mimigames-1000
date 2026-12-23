import { Flat, FW, FB, FT, PALETTE } from '../engine/Flat.js';
import { rand, clamp } from '../engine/utils.js';

export default class BalloonPilot extends Flat {
  start() {
    this.frame({ top: '#5fb4e8', bottom: '#d9f2ff', panel: 0x86c8ee, rails: 0x3b7ca8 });
    this.envelope = this.disc(-6, 1.3, 1.3, 0xff5a3c, { shine: 0.35 });
    this.basket = this.rect(-6, -0.6, 0.9, 0.7, 0x8a5a30, { z: 0.3, shine: 0.2 });
    this.y = 0; this.vy = 0; this.fuel = 100; this.dist = 0; this.hills = []; this.cans = []; this.spawnIn = 0.3; this.canIn = 4;
    this.hud.hint('Hold Space, up or the mouse button to burn and rise; let go to sink · miss the mountains · fly through red fuel cans');
  }

  burning() { return this.input.down || this.input.key('Space', 'ArrowUp', 'KeyW'); }

  addHill() {
    const h = rand(2, Math.min(10, 5 + this.dist * 0.02)); const w = rand(1.2, 2.4);
    this.hills.push({ x: FW + 2, h, w, mesh: this.rect(FW + 2, FB + h / 2, w, h, 0x4f8a4a, { shine: 0.15 }) });
  }

  update(dt) {
    const burn = this.burning() && this.fuel > 0;
    if (burn) { this.fuel = Math.max(0, this.fuel - 7 * dt); if (Math.random() < dt * 30) this.pop(-6, this.y + 0.2, PALETTE.amber, 1, 2); }
    this.vy = clamp(this.vy + (burn ? 11 : -7) * dt, -5, 5);
    this.y = clamp(this.y + this.vy * dt, FB + 0.9, FT - 2.6);
    if (this.y >= FT - 2.6 && this.vy > 0) this.vy = 0;
    this.envelope.position.y = this.y + 1.3; this.basket.position.y = this.y - 0.6;
    const speed = 4 + Math.min(4, this.dist * 0.015);
    this.dist += speed * dt * 0.5; this.score = Math.floor(this.dist);
    this.spawnIn -= dt; if (this.spawnIn <= 0) { this.spawnIn = rand(1.6, 2.6); this.addHill(); }
    this.canIn -= dt; if (this.canIn <= 0) { this.canIn = rand(5, 8); this.cans.push(this.rect(FW + 1, rand(-2, 5), 0.8, 1.1, 0xe02a2a)); }
    for (let i = this.hills.length - 1; i >= 0; i--) {
      const h = this.hills[i]; h.x -= speed * dt; h.mesh.position.x = h.x;
      if (Math.abs(h.x + 6) < h.w / 2 + 0.45 && this.y - 0.95 < FB + h.h) { this.audio.boom(); this.end(this.score, `You flew ${this.score} m.`); return; }
      if (h.x < -FW - 2) { this.remove(h.mesh); this.hills.splice(i, 1); }
    }
    for (let i = this.cans.length - 1; i >= 0; i--) {
      const c = this.cans[i]; c.position.x -= speed * dt;
      if (Math.abs(c.position.x + 6) < 1.3 && Math.abs(c.position.y - (this.y + 0.4)) < 1.6) {
        this.fuel = Math.min(100, this.fuel + 35); this.audio.pickup(); this.pop(c.position.x, c.position.y, 0xe02a2a, 10); this.remove(c); this.cans.splice(i, 1);
      } else if (c.position.x < -FW - 1) { this.remove(c); this.cans.splice(i, 1); }
    }
    if (this.fuel <= 0 && this.y <= FB + 1) { this.audio.lose(); this.end(this.score, `Out of fuel after ${this.score} m.`); return; }
    this.fx(dt);
    this.stat('Metres', this.score); this.stat('Fuel', Math.round(this.fuel), this.fuel < 25);
  }
}
