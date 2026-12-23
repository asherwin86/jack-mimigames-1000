import { Flat, FW, FB, FT, PALETTE } from '../engine/Flat.js';
import { rand, pick, clamp } from '../engine/utils.js';

const FLAVOURS = [PALETTE.pink, PALETTE.lime, PALETTE.amber, 0xfff1d0, 0x8a5a3a];
const R = 0.85;

export default class ScoopTower extends Flat {
  start() {
    this.frame({ top: '#ff9fbf', bottom: '#ffe0c2', panel: 0xb8607e, rails: 0x8a3f5c });
    this.x = 0; this.cone = this.rect(0, FB + 1.2, 1.3, 2, 0xd89a50, { z: 0.3, shine: 0.3 });
    this.stack = []; this.falling = null; this.lives = 3; this.caught = 0; this.wait = 0.5;
    this.hud.hint('Move the cone with the mouse or left and right · catch each scoop on top of the tower · a tall tower sways · drop three and it is closing time');
  }

  top() { return this.stack.length ? this.stack.at(-1).position : { x: this.x, y: FB + 2.2 - R }; }

  drop() {
    const y = FT + 1;
    this.falling = this.disc(rand(-FW + 2, FW - 2), y, R, pick(FLAVOURS), { z: 0.4, shine: 0.35 });
  }

  update(dt) {
    const m = this.mouse();
    if (this.axisX()) { this.x = clamp(this.x + this.axisX() * 12 * dt, -FW + 1, FW - 1); this.mouseWas = m.x; }
    else if (this.mouseWas === undefined || Math.abs(m.x - this.mouseWas) > 0.2) { this.x += clamp(m.x - this.x, -14 * dt, 14 * dt); if (Math.abs(m.x - this.x) < 0.2) this.mouseWas = undefined; }
    this.cone.position.x = this.x;
    // the tower leans behind the cone, the higher the floppier
    let px = this.x;
    this.stack.forEach((s, i) => {
      const lag = Math.max(2.5, 16 - i * 1.6);
      const want = px + (s.userData.off || 0) + Math.sin(this.time * 2.2 + i * 0.5) * i * 0.015;
      s.position.x += (want - s.position.x) * Math.min(1, dt * lag);
      px = s.position.x - (s.userData.off || 0) * 0.4;
    });
    if (!this.falling) { this.wait -= dt; if (this.wait <= 0) this.drop(); }
    const f = this.falling;
    if (f) {
      f.position.y -= (5 + Math.min(5, this.caught * 0.25)) * dt;
      const t = this.top();
      const rest = t.y + R * (this.stack.length ? 1.2 : 1.6);
      if (f.position.y <= rest && f.position.y > rest - 1 && Math.abs(f.position.x - t.x) < R * 1.35) {
        f.userData.off = (f.position.x - t.x) * 0.45; f.position.y = rest;
        this.stack.push(f); this.falling = null; this.wait = 0.35;
        this.caught++; this.score += 10 + (Math.abs(f.userData.off) < 0.15 ? 5 : 0); this.audio.blip(Math.min(12, this.caught));
        if (rest > FT - 4) { const eaten = this.stack.splice(0, 6); for (const s of eaten) this.remove(s); this.stack.forEach((s) => { s.position.y -= 6 * R * 1.2; }); this.score += 50; this.hud.toast('Order served! +50', 900); this.audio.good(); }
      } else if (f.position.y < FB) {
        this.lives--; this.audio.bad(); this.pop(f.position.x, FB + 0.5, f.material.color.getHex(), 12); this.remove(f); this.falling = null; this.wait = 0.5;
      }
    }
    this.fx(dt);
    this.stat('Score', this.score); this.stat('Scoops', this.caught); this.stat('Drops left', this.lives, this.lives <= 1);
    if (this.lives <= 0) { this.audio.lose(); this.end(this.score, `You stacked ${this.caught} scoops.`); }
  }
}
