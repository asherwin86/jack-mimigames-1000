import { Flat, FW, FB, FT, PALETTE } from '../engine/Flat.js';
import { randInt } from '../engine/utils.js';

const KINDS = [PALETTE.pink, PALETTE.lime, PALETTE.cyan];
const BIN_X = [-7, 0, 7];

export default class ParcelSorter extends Flat {
  start() {
    this.frame({ top: '#2a2f3a', bottom: '#12141a', panel: 0x333a49, rails: 0x59637a });
    this.rect(0, 5.5, 1.6, 7, 0x4a5266, { z: -0.6, shine: 0.2 });
    BIN_X.forEach((x, i) => {
      this.rect(x, FB + 1.6, 4.2, 2.6, KINDS[i], { z: -0.2, shine: 0.35 });
      this.text(String(i + 1), x, FB + 1.6, 1.4);
    });
    this.box = null; this.kind = 0; this.lives = 3; this.sorted = 0; this.speed = 3.2; this.flying = [];
    this.spawn();
    this.hud.hint('Send each parcel to the bin of its colour: keys 1 2 3, the arrows (left, down, right) or click a bin · three mistakes end the shift');
  }

  spawn() {
    this.kind = randInt(0, 2);
    this.box = this.rect(0, FT - 0.5, 1.8, 1.8, KINDS[this.kind], { z: 0.3 });
  }

  send(bin) {
    const b = this.box; if (!b) return;
    this.box = null;
    if (bin === this.kind) {
      this.sorted++; this.score += 10; this.speed = Math.min(9, 3.2 + this.sorted * 0.15);
      this.audio.blip(Math.min(12, 1 + (this.sorted % 12)));
    } else { this.lives--; this.audio.bad(); }
    b.userData = { tx: BIN_X[bin], ty: FB + 2.4, life: 0.25 };
    this.flying.push(b);
    this.spawn();
  }

  update(dt) {
    let bin = -1;
    if (this.input.hit('Digit1', 'Numpad1', 'ArrowLeft', 'KeyA')) bin = 0;
    else if (this.input.hit('Digit2', 'Numpad2', 'ArrowDown', 'KeyS')) bin = 1;
    else if (this.input.hit('Digit3', 'Numpad3', 'ArrowRight', 'KeyD')) bin = 2;
    else if (this.clickedNow()) {
      const m = this.mouse();
      bin = BIN_X.findIndex((x) => Math.abs(m.x - x) <= 2.4 && m.y < FB + 3.4);
    }
    if (bin >= 0) this.send(bin);
    this.box.position.y -= this.speed * dt;
    if (this.box.position.y < FB + 4) {
      this.lives--; this.audio.bad(); this.hud.toast('Too slow!', 600);
      this.remove(this.box); this.spawn();
    }
    for (let i = this.flying.length - 1; i >= 0; i--) {
      const f = this.flying[i]; const u = f.userData;
      f.position.x += (u.tx - f.position.x) * Math.min(1, dt * 18); f.position.y += (u.ty - f.position.y) * Math.min(1, dt * 18);
      u.life -= dt; if (u.life <= 0) { this.remove(f); this.flying.splice(i, 1); }
    }
    this.fx(dt);
    this.stat('Score', this.score); this.stat('Lives', this.lives, this.lives <= 1);
    if (this.lives <= 0) { this.audio.lose(); this.end(this.score, `You sorted ${this.sorted} parcels.`); }
  }
}
