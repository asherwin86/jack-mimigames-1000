import { Flat, FW, FB, FT, PALETTE } from '../engine/Flat.js';
import { rand, chance, clamp } from '../engine/utils.js';

const TIME = 60;

export default class MagnetMiner extends Flat {
  start() {
    this.frame({ top: '#3a3f4a', bottom: '#101216', panel: 0x2a2e38, rails: 0x555c6b });
    this.magnet = this.rect(0, FB + 2, 3, 1.2, 0xd83a3a, { z: 0.3 });
    this.tip = this.rect(0, FB + 2.8, 3, 0.35, PALETTE.white, { z: 0.35 });
    this.x = 0; this.on = false; this.scraps = []; this.spawnIn = 0.3; this.t = TIME; this.collected = 0;
    this.hud.hint('Move with the mouse or left and right · hold the button or Space to switch the magnet on and pull gold in · switch it off when a red bomb is close');
  }

  launch() {
    const bomb = chance(0.28);
    const x = rand(-FW + 1, FW - 1);
    const mesh = this.disc(x, FT + 0.5, bomb ? 0.65 : 0.55, bomb ? 0xff2a4a : PALETTE.amber, { z: 0.2, shine: bomb ? 0.9 : 0.6 });
    this.scraps.push({ mesh, bomb, vx: 0, vy: -rand(3, 5.5) });
  }

  update(dt) {
    this.t -= dt; this.spawnIn -= dt;
    if (this.spawnIn <= 0) { this.spawnIn = 0.55; this.launch(); }
    const m = this.mouse();
    if (this.axisX()) { this.x = clamp(this.x + this.axisX() * 13 * dt, -FW + 1.5, FW - 1.5); this.mouseWas = m.x; }
    else if (this.mouseWas === undefined || Math.abs(m.x - this.mouseWas) > 0.2) { this.x = clamp(this.x + clamp(m.x - this.x, -16 * dt, 16 * dt), -FW + 1.5, FW - 1.5); this.mouseWas = undefined; }
    this.magnet.position.x = this.tip.position.x = this.x;
    this.on = this.input.down || this.input.key('Space');
    this.tip.material.color.setHex(this.on ? 0x6ee7ff : 0xffffff); this.tip.material.emissive.setHex(this.on ? 0x6ee7ff : 0xffffff);
    for (let i = this.scraps.length - 1; i >= 0; i--) {
      const s = this.scraps[i]; const p = s.mesh.position;
      if (this.on) {
        const dx = this.x - p.x; const dy = FB + 2.8 - p.y; const d = Math.hypot(dx, dy) || 1;
        if (d < 8) { s.vx += (dx / d) * 30 * dt; s.vy += (dy / d) * 14 * dt; }
      }
      s.vx *= 1 - 1.5 * dt;
      p.x += s.vx * dt; p.y += s.vy * dt;
      if (Math.abs(p.x - this.x) < 1.8 && p.y < FB + 3.3 && p.y > FB + 1.6) {
        if (s.bomb) { this.t -= 8; this.score = Math.max(0, this.score - 30); this.audio.boom(); this.pop(p.x, p.y, 0xff5a2a, 22, 9); this.hud.toast('Bomb! -8 seconds', 700); }
        else { this.collected++; this.score += 10; this.audio.pickup(); this.pop(p.x, p.y, PALETTE.amber, 8); }
        this.remove(s.mesh); this.scraps.splice(i, 1);
      } else if (p.y < FB - 1) { this.remove(s.mesh); this.scraps.splice(i, 1); }
    }
    this.fx(dt);
    this.stat('Score', this.score); this.stat('Gold', this.collected); this.stat('Time', Math.ceil(Math.max(0, this.t)), this.t < 10);
    if (this.t <= 0) { this.audio.win(); this.end(this.score, `You pulled in ${this.collected} lumps of gold.`); }
  }
}
