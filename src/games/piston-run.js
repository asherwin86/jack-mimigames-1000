import { Flat, FW, FB, FT, PALETTE } from '../engine/Flat.js';
import { rand } from '../engine/utils.js';

const COUNT = 5;
const FLOOR = -4;
const XS = Array.from({ length: COUNT }, (_, i) => -6.4 + i * 3.2);

export default class PistonRun extends Flat {
  start() {
    this.frame({ top: '#3a2a22', bottom: '#120c0a', panel: 0x2a211d, rails: 0x6a4a35 });
    this.rect(0, FLOOR - 2.5, FW * 2, 3, 0x4a3a30, { shine: 0.15 });
    this.pistons = XS.map((x) => ({ x, mesh: this.rect(x, 6, 1.7, 9, 0x9aa3b2, { shine: 0.25 }), phase: 0, speed: 1 }));
    this.runner = this.disc(-FW + 1, FLOOR + 0.1, 0.65, PALETTE.lime, { z: 0.8 });
    this.lives = 3; this.laps = 0; this.x = -FW + 1; this.retime();
    this.hud.hint('Hold right, Space or the mouse button to run · wait in the gaps between the crushers · get to the far side, again and again');
  }

  retime() { for (const p of this.pistons) { p.phase = rand(0, 1); p.speed = rand(0.35, 0.6) + this.laps * 0.04; } }

  /** How far down a crusher is, 0 (up) to 1 (on the floor). */
  depth(p) {
    const u = p.phase % 1;
    if (u < 0.55) return 0;
    if (u < 0.65) return (u - 0.55) / 0.1;
    if (u < 0.82) return 1;
    return 1 - (u - 0.82) / 0.18;
  }

  update(dt) {
    const running = this.input.down || this.input.key('Space', 'ArrowRight', 'KeyD');
    if (running) this.x += 6 * dt;
    if (this.input.key('ArrowLeft', 'KeyA')) this.x = Math.max(-FW + 1, this.x - 6 * dt);
    let hit = false;
    for (const p of this.pistons) {
      p.phase += p.speed * dt;
      const d = this.depth(p);
      const bottom = FT - 1.5 - d * (FT - 1.5 - FLOOR + 0.9);
      p.mesh.position.y = (FT + bottom) / 2; p.mesh.scale.y = (FT - bottom) / 9;   // always hangs from the roof
      if (Math.abs(this.x - p.x) < 1.35 && bottom < FLOOR + 0.75) hit = true;
    }
    this.runner.position.set(this.x, FLOOR + 0.1, 0.8);
    if (hit) {
      this.lives--; this.audio.boom(); this.pop(this.x, FLOOR, PALETTE.lime, 20); this.x = -FW + 1; this.runner.position.x = this.x;
    } else if (this.x >= FW - 1) {
      this.laps++; this.score += 100; this.audio.good(); this.hud.toast(`Across! ${this.laps}`, 700); this.x = -FW + 1; this.retime();
    }
    this.fx(dt);
    this.stat('Score', this.score); this.stat('Crossings', this.laps); this.stat('Lives', this.lives, this.lives <= 1);
    if (this.lives <= 0) { this.audio.lose(); this.end(this.score, `You crossed the factory ${this.laps} times.`); }
  }
}
