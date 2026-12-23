import { Flat, FW, FB, PALETTE } from '../engine/Flat.js';
import { rand } from '../engine/utils.js';

const DECK = -2;

export default class StickBridge extends Flat {
  start() {
    this.frame({ top: '#51306e', bottom: '#f08a5c', panel: 0x3c2555, rails: 0x241338 });
    this.left = -FW + 1; this.crossed = 0; this.len = 0; this.phase = 'wait'; this.angle = 0;
    this.here = this.pillar(this.left, 3);
    this.next = this.newGap();
    this.walker = this.rect(this.left + 1.5, DECK + 0.7, 0.8, 1.4, PALETTE.amber, { z: 0.4 });
    this.stick = this.rect(0, 0, 0.25, 0.01, PALETTE.white, { z: 0.5, d: 0.2 });
    this.stick.visible = false;
    this.hud.hint('Hold the mouse button or Space to grow the bridge, let go to drop it · too short or too long and you fall · land on the gold mark for a bonus');
  }

  pillar(x, w) { return { x, w, mesh: this.rect(x + w / 2, (DECK + FB) / 2, w, DECK - FB, 0xb48ae0, { shine: 0.45 }) }; }

  newGap() {
    const gap = rand(2, 10); const w = rand(1.4, 3.2);
    const x = Math.min(FW - w - 0.2, this.here.x + this.here.w + gap);
    const p = this.pillar(x, w);
    p.mark = this.rect(x + w / 2, DECK - 0.15, 0.5, 0.3, 0xffd84a, { z: 0.45 });
    return p;
  }

  edge() { return this.here.x + this.here.w; }

  placeStick() {
    const L = Math.max(0.01, this.len); const a = this.angle;   // 0 = upright, PI/2 = lying flat
    this.stick.scale.y = L / 0.01;
    this.stick.position.set(this.edge() + (Math.sin(a) * L) / 2, DECK + (Math.cos(a) * L) / 2, 0.5);
    this.stick.rotation.z = -a;
  }

  update(dt) {
    const holding = this.input.down || this.input.key('Space');
    if (this.phase === 'wait' && holding) { this.phase = 'grow'; this.len = 0; this.angle = 0; this.stick.visible = true; }
    else if (this.phase === 'grow') {
      if (holding) { this.len = Math.min(14, this.len + 9 * dt); this.audio.blip(Math.floor(this.len)); } else this.phase = 'fall';
      this.placeStick();
    } else if (this.phase === 'fall') {
      this.angle = Math.min(Math.PI / 2, this.angle + 5 * dt);
      this.placeStick();
      if (this.angle >= Math.PI / 2) {
        const tip = this.edge() + this.len;
        this.good = tip >= this.next.x && tip <= this.next.x + this.next.w;
        this.perfect = Math.abs(tip - (this.next.x + this.next.w / 2)) <= 0.25;
        this.goal = this.good ? this.next.x + this.next.w / 2 : tip;
        this.phase = 'walk'; this.audio.thud();
      }
    } else if (this.phase === 'walk') {
      this.walker.position.x = Math.min(this.goal, this.walker.position.x + 8 * dt);
      if (this.walker.position.x >= this.goal) {
        if (this.good) this.arrive(); else this.phase = 'drop';
      }
    } else if (this.phase === 'drop') {
      this.walker.position.y -= 14 * dt; this.walker.rotation.z -= 6 * dt;
      if (this.walker.position.y < FB - 1) { this.audio.lose(); this.end(this.score, `You crossed ${this.crossed} gaps.`); }
    }
    this.fx(dt);
    this.stat('Score', this.score); this.stat('Crossed', this.crossed);
  }

  arrive() {
    this.crossed++; this.score += this.perfect ? 25 : 10;
    if (this.perfect) { this.hud.toast('Perfect! +25', 700); this.pop(this.goal, DECK, 0xffd84a, 16); }
    this.audio.good();
    // slide everything back so the new pillar is where the old one was
    const shift = this.next.x - this.left;
    this.remove(this.here.mesh); this.remove(this.next.mark);
    this.here = this.next;
    this.here.x -= shift; this.here.mesh.position.x -= shift; this.walker.position.x -= shift;
    this.next = this.newGap();
    this.stick.visible = false; this.len = 0; this.phase = 'wait';
  }
}
