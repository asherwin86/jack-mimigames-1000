import { Flat, FB, FT, PALETTE } from '../engine/Flat.js';
import { randInt, chance } from '../engine/utils.js';

export const COLS = 9;
const ROWS = 8;
const S = 2.1;
const cx = (c) => (c - (COLS - 1) / 2) * S;
const cy = (r) => FT - 1.2 - r * S;

export default class MoleDigger extends Flat {
  start() {
    this.frame({ top: '#3a2414', bottom: '#120a05', panel: 0x22150b, rails: 0x6b4423 });
    this.col = 4; this.depth = 0; this.energy = 40; this.gems = 0;
    this.grid = [];
    this.mole = this.disc(cx(this.col), cy(2), 0.85, 0xb98a6a, { z: 0.6, shine: 0.35 });
    this.nose = this.disc(cx(this.col), cy(2) - 0.5, 0.3, PALETTE.pink, { z: 1.4 });
    for (let r = 0; r < ROWS; r++) this.grid.push(this.makeRow(r <= 2));
    this.layout();
    this.hud.hint('Dig down (S or down arrow) and sideways · rocks cannot be dug · every move costs energy · green gems give it back');
  }

  makeRow(empty) {
    const row = [];
    let rocks = 0;
    for (let c = 0; c < COLS; c++) {
      let kind = 'soil';
      if (empty) kind = 'air';
      else if (rocks < 4 && chance(0.2)) { kind = 'rock'; rocks++; } else if (chance(0.11)) kind = 'gem';
      row.push({ kind, mesh: null });
      this.paint(row[c]);
    }
    return row;
  }

  paint(cell) {
    this.remove(cell.mesh); cell.mesh = null;
    if (cell.kind === 'soil') cell.mesh = this.rect(0, 0, S - 0.12, S - 0.12, randInt(0, 1) ? 0x8a5a30 : 0x7c5029, { z: -0.3, shine: 0.2 });
    else if (cell.kind === 'rock') cell.mesh = this.rect(0, 0, S - 0.25, S - 0.25, 0x6d7686, { z: -0.1, shine: 0.15 });
    else if (cell.kind === 'gem') cell.mesh = this.disc(0, 0, 0.6, PALETTE.lime, { z: -0.1 });
  }

  layout() { this.grid.forEach((row, r) => row.forEach((cell, c) => cell.mesh?.position.set(cx(c), cy(r), cell.mesh.position.z))); }

  move(dc, dr) {
    const c = this.col + dc; const r = 2 + dr;
    if (c < 0 || c >= COLS) return;
    const cell = this.grid[r][c];
    if (cell.kind === 'rock') { this.audio.thud(); this.energy -= 1; return; }
    this.energy -= 1;
    if (cell.kind === 'gem') { this.gems++; this.energy = Math.min(60, this.energy + 8); this.score += 25; this.audio.pickup(); this.pop(cx(c), cy(r), PALETTE.lime, 10); }
    else if (cell.kind === 'soil') { this.audio.blip(2); this.pop(cx(c), cy(r), 0xc98a50, 5, 4); }
    cell.kind = 'air'; this.paint(cell);
    this.col = c;
    if (dr > 0) {
      this.depth++; this.score += 5;
      const top = this.grid.shift(); for (const t of top) this.remove(t.mesh);
      this.grid.push(this.makeRow(false));
      // never wall the mole in completely: the cell straight under the new position stays diggable
      const below = this.grid[3][this.col];
      if (below.kind === 'rock') { below.kind = 'soil'; this.paint(below); }
      this.layout();
    }
    this.mole.position.x = this.nose.position.x = cx(this.col);
  }

  update(dt) {
    if (this.input.hit('ArrowDown', 'KeyS', 'Space')) this.move(0, 1);
    else if (this.input.hit('ArrowLeft', 'KeyA')) this.move(-1, 0);
    else if (this.input.hit('ArrowRight', 'KeyD')) this.move(1, 0);
    else if (this.clickedNow()) {
      const m = this.mouse();
      if (m.y < cy(2) - S / 2) this.move(0, 1); else if (m.x < cx(this.col) - S / 2) this.move(-1, 0); else if (m.x > cx(this.col) + S / 2) this.move(1, 0);
    }
    this.fx(dt);
    this.stat('Score', this.score); this.stat('Depth', this.depth); this.stat('Energy', Math.max(0, this.energy), this.energy <= 8);
    if (this.energy <= 0) { this.audio.lose(); this.end(this.score, `The mole dug ${this.depth} deep and found ${this.gems} gems.`); }
  }
}
