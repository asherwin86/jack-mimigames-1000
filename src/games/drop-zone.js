import { Flat, FW, FB, FT, PALETTE } from '../engine/Flat.js';
import { rand } from '../engine/utils.js';

const PARCELS = 15;
const GRAV = 14;

export default class DropZone extends Flat {
  start() {
    this.frame({ top: '#1d3d6b', bottom: '#f0a45c', panel: 0x274a78, rails: 0x1a2f50 });
    this.rect(0, FB + 0.5, FW * 2, 1, 0x3c7a3c, { shine: 0.2 });
    this.plane = this.rect(-FW, FT - 2, 2.4, 0.7, PALETTE.white);
    this.wing = this.rect(-FW, FT - 2, 0.7, 1.6, PALETTE.cyan);
    this.dir = 1; this.speed = 6; this.left = PARCELS; this.hits = 0; this.falling = null; this.pad = null;
    this.newPad();
    this.hud.hint('Press Space or click to drop a parcel · land it on the red roof · the middle of the roof is worth more · you have 15 parcels');
  }

  newPad() {
    if (this.pad) { this.remove(this.pad.house); this.remove(this.pad.roof); }
    const w = Math.max(1.6, 3.4 - this.hits * 0.15);
    const x = rand(-FW + 3, FW - 3);
    this.pad = { x, w, house: this.rect(x, FB + 1.8, w * 0.8, 1.6, 0xd9c9a3, { shine: 0.2 }), roof: this.rect(x, FB + 2.85, w, 0.5, 0xd8402a, { z: 0.2 }) };
  }

  drop() {
    if (this.falling || this.left <= 0) return;
    this.left--;
    const m = this.rect(this.plane.position.x, this.plane.position.y - 0.8, 0.8, 0.8, 0xc08a4a, { z: 0.3 });
    m.userData = { vx: this.dir * this.speed * 0.8, vy: 0 };
    this.falling = m; this.audio.blip(3);
  }

  update(dt) {
    const p = this.plane.position;
    p.x += this.dir * this.speed * dt;
    if (p.x > FW - 1) { p.x = FW - 1; this.dir = -1; } else if (p.x < -FW + 1) { p.x = -FW + 1; this.dir = 1; }
    this.wing.position.x = p.x;
    if (this.input.hit('Space') || this.clickedNow()) this.drop();
    const f = this.falling;
    if (f) {
      f.userData.vy -= GRAV * dt;
      f.position.x = Math.max(-FW + 0.4, Math.min(FW - 0.4, f.position.x + f.userData.vx * dt));
      f.position.y += f.userData.vy * dt;
      f.rotation.z += dt * 3;
      const roofTop = FB + 3.1;
      const onRoof = Math.abs(f.position.x - this.pad.x) <= this.pad.w / 2;
      if ((onRoof && f.position.y - 0.4 <= roofTop) || f.position.y <= FB + 1.4) {
        if (onRoof && f.position.y > FB + 2) {
          const off = Math.abs(f.position.x - this.pad.x) / (this.pad.w / 2);
          const pts = off < 0.3 ? 30 : 10;
          this.score += pts; this.hits++; this.speed = Math.min(11, 6 + this.hits * 0.4);
          this.pop(f.position.x, f.position.y, PALETTE.lime, 14); this.audio.good(); this.hud.toast(pts === 30 ? 'Bullseye! +30' : '+10', 600);
          this.remove(f); this.falling = null; this.newPad();
        } else {
          this.pop(f.position.x, f.position.y, PALETTE.amber, 8); this.audio.thud();
          this.remove(f); this.falling = null;
        }
      }
    }
    this.fx(dt);
    this.stat('Score', this.score); this.stat('Parcels', this.left, this.left <= 3); this.stat('Delivered', this.hits);
    if (this.left <= 0 && !this.falling) { this.audio.win(); this.end(this.score, `You delivered ${this.hits} of ${PARCELS} parcels.`); }
  }
}
