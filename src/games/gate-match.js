import { Flat, FW, FB, FT, PALETTE } from '../engine/Flat.js';
import { randInt } from '../engine/utils.js';

export const HUES = [PALETTE.pink, PALETTE.lime, PALETTE.cyan, PALETTE.amber];

export default class GateMatch extends Flat {
  start() {
    this.frame({ top: '#241046', bottom: '#05030c', panel: 0x140a28, rails: 0x4b2a8a });
    this.ball = this.disc(0, FB + 3, 1.1, HUES[0]);
    this.colour = 0; this.gates = []; this.passed = 0; this.spawnIn = 0.5; this.speed = 4.5;
    HUES.forEach((h, i) => { this.rect(-6 + i * 4, FB + 0.6, 2.6, 0.9, h); this.text(String(i + 1), -6 + i * 4, FB + 0.6, 0.8, { z: 1.2 }); });
    this.hud.hint('Turn the ball the colour of the gate before it arrives: keys 1-4, click a colour, or Space to cycle');
  }

  set(i) { this.colour = i; this.ball.material.color.setHex(HUES[i]); this.ball.material.emissive.setHex(HUES[i]); this.audio.blip(i * 2); }

  launch() {
    const last = this.gates.at(-1)?.colour ?? this.colour;
    const colour = (last + randInt(1, 3)) % 4;
    this.gates.push({ colour, mesh: this.rect(0, FT - 0.5, FW * 1.6, 0.7, HUES[colour], { z: -0.3 }) });
  }

  update(dt) {
    for (let i = 0; i < 4; i++) if (this.input.hit(`Digit${i + 1}`, `Numpad${i + 1}`)) this.set(i);
    if (this.input.hit('Space', 'ArrowRight', 'KeyD')) this.set((this.colour + 1) % 4);
    if (this.input.hit('ArrowLeft', 'KeyA')) this.set((this.colour + 3) % 4);
    if (this.clickedNow()) {
      const m = this.mouse();
      if (m.y < FB + 1.8) { const i = Math.round((m.x + 6) / 4); if (i >= 0 && i < 4) this.set(i); }
    }
    this.spawnIn -= dt;
    if (this.spawnIn <= 0) { this.spawnIn = Math.max(0.75, 2.1 - this.passed * 0.04); this.launch(); }
    this.speed = Math.min(10, 4.5 + this.passed * 0.15);
    for (let i = 0; i < this.gates.length; i++) {
      const g = this.gates[i];
      g.mesh.position.y -= this.speed * dt;
      if (g.mesh.position.y <= this.ball.position.y) {
        if (g.colour !== this.colour) { this.audio.lose(); this.end(this.score, `You made it through ${this.passed} gates.`); return; }
        this.passed++; this.score += 10; this.audio.pickup(); this.pop(0, this.ball.position.y, HUES[g.colour], 16, 9);
        this.remove(g.mesh); this.gates.splice(i, 1); i--;
      }
    }
    this.fx(dt);
    this.stat('Score', this.score); this.stat('Gates', this.passed);
  }
}
