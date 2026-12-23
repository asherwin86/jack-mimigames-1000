import { Flat, FW, FB, PALETTE } from '../engine/Flat.js';
import { randInt, clamp } from '../engine/utils.js';

const DOTS = 90;
const TIME = 60;
const wave = (x, f, a) => Math.sin((x / FW) * Math.PI * f) * a;

export default class WaveTuner extends Flat {
  start() {
    this.frame({ top: '#062a22', bottom: '#010a08', panel: 0x072019, rails: 0x1d6b52 });
    this.goal = []; this.mine = [];
    for (let i = 0; i < DOTS; i++) {
      const x = -FW + 0.6 + (i * (FW * 2 - 1.2)) / (DOTS - 1);
      this.goal.push(this.disc(x, 0, 0.3, 0x2f8f6a, { z: 0, shine: 0.45 }));
      this.mine.push(this.disc(x, 0, 0.14, PALETTE.amber, { z: 0.4 }));
    }
    this.f = 3; this.a = 3; this.t = TIME; this.solved = 0; this.hold = 0;
    this.newSignal();
    this.text('LEFT / RIGHT: waves   UP / DOWN: height', 0, FB + 0.8, 0.8, { width: 18, color: '#7fd1b4' });
    this.hud.hint('Make the yellow signal match the green one: left and right change the number of waves, up and down change the height');
  }

  newSignal() {
    do { this.gf = randInt(1, 5); this.ga = randInt(1, 6); } while (this.gf === this.f && this.ga === this.a);
  }

  update(dt) {
    this.t -= dt;
    if (this.input.hit('ArrowRight', 'KeyD')) { this.f = clamp(this.f + 1, 1, 5); this.audio.blip(this.f); }
    if (this.input.hit('ArrowLeft', 'KeyA')) { this.f = clamp(this.f - 1, 1, 5); this.audio.blip(this.f); }
    if (this.input.hit('ArrowUp', 'KeyW')) { this.a = clamp(this.a + 1, 1, 6); this.audio.blip(this.a); }
    if (this.input.hit('ArrowDown', 'KeyS')) { this.a = clamp(this.a - 1, 1, 6); this.audio.blip(this.a); }
    const phase = this.time * 2;
    this.goal.forEach((d, i) => {
      d.position.y = wave(d.position.x + phase, this.gf, this.ga);
      this.mine[i].position.y = wave(d.position.x + phase, this.f, this.a);
    });
    if (this.f === this.gf && this.a === this.ga) {
      this.hold += dt;
      if (this.hold > 0.5) {
        this.hold = 0; this.solved++; this.score += 100; this.t = Math.min(TIME, this.t + 3);
        this.pop(0, 0, PALETTE.lime, 24, 9); this.audio.good(); this.newSignal();
      }
    } else this.hold = 0;
    this.fx(dt);
    this.stat('Score', this.score); this.stat('Signals', this.solved); this.stat('Time', Math.ceil(Math.max(0, this.t)), this.t < 10);
    if (this.t <= 0) { this.audio.win(); this.end(this.score, `You tuned in ${this.solved} signals.`); }
  }
}
