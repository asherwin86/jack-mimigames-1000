import { Flat, FW, FB, FT, PALETTE } from '../engine/Flat.js';
import { rand, clamp } from '../engine/utils.js';

const BALLS = 3;
const GRAV = 12;

export default class BounceLine extends Flat {
  start() {
    this.frame({ top: '#10384a', bottom: '#041016', panel: 0x0f2c38, rails: 0x2a6a80 });
    this.lives = BALLS; this.stars = 0; this.line = null; this.lineMesh = null; this.drag = null;
    this.star = this.disc(5, 2, 0.8, 0xffe14a, { shine: 1 });
    this.ball = this.disc(0, FT - 1, 0.55, PALETTE.pink, { z: 0.4 });
    this.reset(); this.newStar();
    this.hud.hint('Drag with the mouse to draw a springboard · the ball bounces off it · steer it into the stars · three balls lost and it is over');
  }

  reset() { this.pos = { x: rand(-6, 6), y: FT - 1 }; this.vel = { x: 0, y: 0 }; this.hang = 1.2; this.ball.position.set(this.pos.x, this.pos.y, 0.4); }

  newStar() { do { this.star.position.set(rand(-FW + 2, FW - 2), rand(-3, FT - 3), 0); } while (Math.hypot(this.star.position.x - this.pos.x, this.star.position.y - this.pos.y) < 5); }

  setLine(a, b) {
    const dx = b[0] - a[0]; const dy = b[1] - a[1]; const len = Math.min(7, Math.hypot(dx, dy));
    if (len < 0.6) return;
    const ang = Math.atan2(dy, dx);
    const end = [a[0] + Math.cos(ang) * len, a[1] + Math.sin(ang) * len];
    this.remove(this.lineMesh);
    this.line = { a, b: end, used: false };
    this.lineMesh = this.rect((a[0] + end[0]) / 2, (a[1] + end[1]) / 2, len, 0.35, PALETTE.lime, { z: 0.3, d: 0.4 });
    this.lineMesh.rotation.z = ang;
    this.audio.blip(4);
  }

  bounce() {
    const { a, b } = this.line;
    const dx = b[0] - a[0]; const dy = b[1] - a[1]; const len2 = dx * dx + dy * dy;
    const t = clamp(((this.pos.x - a[0]) * dx + (this.pos.y - a[1]) * dy) / len2, 0, 1);
    let nx = this.pos.x - (a[0] + dx * t); let ny = this.pos.y - (a[1] + dy * t);
    const d = Math.hypot(nx, ny);
    if (d > 0.7 || d < 1e-6) return;
    nx /= d; ny /= d;
    const into = this.vel.x * nx + this.vel.y * ny;
    if (into >= 0) return;
    this.vel.x -= 2 * into * nx; this.vel.y -= 2 * into * ny;
    const s = Math.hypot(this.vel.x, this.vel.y) || 1; const want = clamp(s * 1.05, 11, 16);
    this.vel.x *= want / s; this.vel.y *= want / s;
    this.pos.x += nx * (0.72 - d); this.pos.y += ny * (0.72 - d);
    this.audio.thud(); this.remove(this.lineMesh); this.lineMesh = null; this.line = null;
  }

  update(dt) {
    const m = this.mouse();
    if (this.input.down) { if (!this.drag) this.drag = [m.x, m.y]; this.dragEnd = [m.x, m.y]; }
    else if (this.drag) { this.setLine(this.drag, this.dragEnd); this.drag = null; }
    if (this.hang > 0) this.hang -= dt;
    else {
      for (let k = 0; k < 4; k++) {
        const h = dt / 4;
        this.vel.y -= GRAV * h; this.pos.x += this.vel.x * h; this.pos.y += this.vel.y * h;
        if (this.pos.x < -FW + 0.6 || this.pos.x > FW - 0.6) { this.vel.x = -this.vel.x * 0.9; this.pos.x = clamp(this.pos.x, -FW + 0.6, FW - 0.6); }
        if (this.pos.y > FT - 0.6) { this.vel.y = -Math.abs(this.vel.y) * 0.8; this.pos.y = FT - 0.6; }
        if (this.line) this.bounce();
      }
    }
    this.ball.position.set(this.pos.x, this.pos.y, 0.4);
    if (Math.hypot(this.pos.x - this.star.position.x, this.pos.y - this.star.position.y) < 1.35) {
      this.stars++; this.score += 50; this.audio.good(); this.pop(this.star.position.x, this.star.position.y, 0xffe14a, 18); this.newStar();
    }
    if (this.pos.y < FB - 1) { this.lives--; this.audio.bad(); if (this.lives > 0) this.reset(); }
    this.fx(dt);
    this.stat('Score', this.score); this.stat('Stars', this.stars); this.stat('Balls', this.lives, this.lives <= 1);
    if (this.lives <= 0) { this.audio.lose(); this.end(this.score, `You bounced into ${this.stars} stars.`); }
  }
}
