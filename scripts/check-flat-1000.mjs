/**
 * Rule tests for the games past the first two hundred (the 1000 app). Each is set up on purpose and checked.
 *
 *   node scripts/check-flat-1000.mjs
 */
import { boot, check, finish } from './lib/game-harness.mjs';

function aimAt(g, x, y) {
  g.game.camera.updateMatrixWorld(true);
  const v = new g.THREE.Vector3(x, y, 0).project(g.game.camera);
  g.input.pointer.set(v.x, v.y);
}
const tap = (g, code) => { g.input.press(code); g.step(1); g.input.release(code); };

{
  const g = await boot('kite-rings');
  g.game.spawnIn = 99; g.game.gust = 99; g.game.wind = 0;
  g.game.launch(); const r = g.game.rings[0]; r.gold = false; r.y = 0; r.x = g.game.kite.position.x + 0.05;
  g.step(2);
  check(g.game.score === 10 && g.game.streak === 1, 'kite-rings: flying through a ring scores and starts a streak');
  g.game.launch(); const r2 = g.game.rings.at(-1); r2.y = 6; r2.x = g.game.kite.position.x + 0.05;
  g.step(2);
  check(g.game.streak === 0, 'kite-rings: missing a ring ends the streak');
}
{
  const g = await boot('drop-zone');
  g.game.plane.position.x = g.game.pad.x; g.game.speed = 0;
  tap(g, 'Space'); g.step(120);
  check(g.game.score === 30 && g.game.hits === 1 && g.game.left === 14, 'drop-zone: a parcel dropped on the middle of the roof scores 30');
  g.game.plane.position.x = g.game.pad.x > 0 ? -9 : 9; g.game.speed = 0;
  tap(g, 'Space'); g.step(150);
  check(g.game.score === 30 && g.game.left === 13 && !g.game.falling, 'drop-zone: a miss uses a parcel and scores nothing');
  g.game.left = 0; g.step(1);
  check(g.result.ended?.score === 30, 'drop-zone: running out of parcels ends the run');
}
{
  const g = await boot('parcel-sorter');
  tap(g, `Digit${g.game.kind + 1}`);
  check(g.game.score === 10 && g.game.lives === 3, 'parcel-sorter: the right bin scores');
  tap(g, `Digit${((g.game.kind + 1) % 3) + 1}`);
  check(g.game.lives === 2, 'parcel-sorter: the wrong bin costs a life');
  g.game.box.position.y = -4.1; g.step(1);
  check(g.game.lives === 1, 'parcel-sorter: letting one land costs a life');
}
{
  const g = await boot('wave-tuner');
  g.game.f = g.game.gf; g.game.a = g.game.ga; g.step(40);
  check(g.game.solved === 1 && g.game.score === 100, 'wave-tuner: holding the matching wave solves it');
  check(g.game.gf !== g.game.f || g.game.ga !== g.game.a, 'wave-tuner: a new, different signal follows');
}
{
  const g = await boot('stick-bridge');
  const want = g.game.next.x + g.game.next.w / 2 - g.game.edge();
  g.input.down = true; g.step(1); g.game.len = want; g.input.down = false; g.step(180);
  check(g.game.crossed === 1 && g.game.score === 25, 'stick-bridge: the right length crosses, the middle is a bonus');
  g.input.down = true; g.step(1); g.game.len = 0.1; g.input.down = false; g.step(240);
  check(g.result.ended?.score === 25, 'stick-bridge: a short bridge ends the run');
}
{
  const g = await boot('mole-digger');
  g.game.grid[3][4].kind = 'gem'; g.game.paint(g.game.grid[3][4]);
  tap(g, 'ArrowDown');
  check(g.game.depth === 1 && g.game.gems === 1 && g.game.score === 30 && g.game.energy === 47, 'mole-digger: digging onto a gem goes deeper and refills energy');
  g.game.grid[2][g.game.col + 1].kind = 'rock';
  const col = g.game.col; tap(g, 'ArrowRight');
  check(g.game.col === col, 'mole-digger: rocks cannot be dug');
  check(g.game.grid[3][g.game.col].kind !== 'rock', 'mole-digger: the way straight down is never a rock after digging');
  g.game.energy = 1; tap(g, 'ArrowLeft');
  check(!!g.result.ended, 'mole-digger: no energy ends the run');
}
{
  const g = await boot('gate-match');
  g.step(40);
  const gate = g.game.gates[0];
  tap(g, `Digit${gate.colour + 1}`);
  gate.mesh.position.y = g.game.ball.position.y; g.step(1);
  check(g.game.passed === 1 && g.game.score === 10, 'gate-match: the matching colour passes');
  g.step(150);
  const next = g.game.gates[0];
  tap(g, `Digit${((next.colour + 1) % 4) + 1}`);
  next.mesh.position.y = g.game.ball.position.y; g.step(1);
  check(!!g.result.ended, 'gate-match: the wrong colour ends the run');
}
{
  const g = await boot('balloon-pilot');
  g.game.spawnIn = 99; g.game.canIn = 99;
  g.input.down = true; g.step(60); g.input.down = false;
  check(g.game.y > 1 && g.game.fuel < 100, 'balloon-pilot: burning rises and uses fuel');
  g.game.cans.push(g.game.rect(-6, g.game.y + 0.4, 0.8, 1.1, 0xe02a2a));
  const fuel = g.game.fuel; g.step(1);
  check(g.game.fuel > fuel, 'balloon-pilot: a fuel can tops up');
  g.game.y = -6; g.game.addHill(); const h = g.game.hills.at(-1); h.x = -6; h.h = 6; g.step(1);
  check(!!g.result.ended, 'balloon-pilot: hitting a mountain ends the run');
}
{
  const g = await boot('fire-brigade');
  g.game.igniteIn = 999;
  const f = g.game.fires[0]; g.game.ignite(f);
  aimAt(g, f.flame.position.x, f.flame.position.y);
  g.input.down = true; g.step(40); g.input.down = false;
  check(f.heat === 0 && g.game.out === 1 && g.game.score === 10, 'fire-brigade: spraying puts a fire out');
  g.game.ignite(f); f.heat = 1; g.game.damage = 99.99; g.step(2);
  check(!!g.result.ended, 'fire-brigade: full damage loses the building');
}
{
  const g = await boot('window-washer');
  const d = g.game.dirt[0]; const { x, y } = d.position; const n = g.game.dirt.length;
  g.input.down = true;
  for (let i = 0; i < 12; i++) { aimAt(g, x + (i % 2 ? 0.6 : -0.6), y); g.step(1); }
  g.input.down = false;
  check(g.game.dirt.length < n && g.game.score >= 5, 'window-washer: scrubbing wipes dirt off');
  for (const m of g.game.dirt.splice(0)) g.game.remove(m);
  g.step(1);
  check(g.game.windows === 1 && g.game.dirt.length > 0, 'window-washer: a clean window brings the next one');
}
finish('rule checks for the new games');
