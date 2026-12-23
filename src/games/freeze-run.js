import { Flat, FW, FB, PALETTE } from '../engine/Flat.js';
import { rand } from '../engine/utils.js';

const START = -FW + 1;
const GOAL = FW - 3;

export default class FreezeRun extends Flat {
  start() {
    this.frame({ top: '#7fc4e8', bottom: '#d8f0c8', panel: 0x4f9a5a, rails: 0x2f6a3c });
    this.rect(GOAL + 0.4, 0.5, 0.3, 15, PALETTE.white, { z: -0.4 });
    this.owl = this.disc(FW - 1.3, 2, 1.3, 0x9a6a3a, { shine: 0.3 });
    this.eyes = [-0.45, 0.45].map((dx) => this.disc(FW - 1.3 + dx, 2.3, 0.3, PALETTE.white, { z: 1.4 }));
    this.runner = this.disc(START, -3, 0.8, PALETTE.pink, { z: 0.3 });
    this.x = START; this.state = 'away'; this.timer = 2.5; this.round = 1; this.lives = 3; this.clock = 60;
    this.hud.hint('Hold right, Space or the mouse button to run while the owl looks away · freeze before it turns round · reach the white line');
  }

  look(state) {
    this.state = state;
    const red = state === 'watching'; const warn = state === 'turning';
    for (const e of this.eyes) { e.visible = state !== 'away'; e.material.color.setHex(red ? 0xff2a2a : 0xffffff); e.material.emissive.setHex(red ? 0xff2a2a : 0xffffff); }
    if (warn) this.audio.blip(9);
  }

  update(dt) {
    this.clock -= dt; this.timer -= dt;
    if (this.timer <= 0) {
      if (this.state === 'away') { this.look('turning'); this.timer = Math.max(0.25, 0.6 - this.round * 0.04); }
      else if (this.state === 'turning') { this.look('watching'); this.timer = rand(1, 2.2); }
      else { this.look('away'); this.timer = rand(1.2, 3); }
    }
    if (this.state === 'away' && this.eyes[0].visible) this.look('away');
    const running = this.input.down || this.input.key('Space', 'ArrowRight', 'KeyD');
    if (running) {
      this.x += 4.2 * dt;
      if (this.state === 'watching') {
        this.lives--; this.x = START; this.audio.bad(); this.hud.toast('Seen! Back to the start', 900); this.look('away'); this.timer = 2;
      }
    }
    this.runner.position.set(this.x, -3 + (running ? Math.abs(Math.sin(this.time * 14)) * 0.35 : 0), 0.3);
    if (this.x >= GOAL) {
      this.score += 100 + Math.max(0, Math.floor(this.clock)); this.round++; this.x = START; this.audio.good(); this.hud.toast(`Round ${this.round}`, 800);
      this.clock = Math.min(60, this.clock + 15); this.look('away'); this.timer = 2;
    }
    this.fx(dt);
    this.stat('Score', this.score); this.stat('Lives', this.lives, this.lives <= 1); this.stat('Time', Math.ceil(Math.max(0, this.clock)), this.clock < 10);
    if (this.lives <= 0 || this.clock <= 0) { this.audio.lose(); this.end(this.score, `You got past the owl ${this.round - 1} times.`); }
  }
}
