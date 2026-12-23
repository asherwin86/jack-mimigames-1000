/**
 * Rule tests for the games past the first two hundred (the 1000 app). Each is set up on purpose and checked.
 *
 *   node scripts/check-flat-1000.mjs
 */
import { boot, check, finish } from './lib/game-harness.mjs';

function clickAt(g, x, y) {
  aimAt(g, x, y);
  g.input.clicked = true;
  g.step(1);
}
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
{
  const g = await boot('lighthouse-keeper');
  g.game.spawnIn = 999;
  g.game.launch(); const s = g.game.ships[0]; s.x = 0; s.y = 2; s.vx = 0;
  aimAt(g, 0, 6); g.step(80);
  check(s.safe && g.game.saved === 1 && g.game.score === 20, 'lighthouse-keeper: a ship held in the beam is saved');
  g.game.launch(); const d = g.game.ships.at(-1); d.x = 9; d.y = -5.9; d.vx = 0; g.step(3);
  check(g.game.wrecks === 1, 'lighthouse-keeper: a ship left in the dark is wrecked');
}
{
  const g = await boot('orbit-swing');
  g.game.spawnIn = 999; g.input.down = true; g.step(40);
  check(Math.abs(g.game.r - 3) < 0.1, 'orbit-swing: holding drops to the inner ring');
  g.game.place(false, g.game.a, g.game.r); g.step(1);
  check(g.game.stars === 1 && g.game.score === 15, 'orbit-swing: a star on the inner ring is worth more');
  g.game.place(true, g.game.a, g.game.r); g.step(1);
  check(!!g.result.ended, 'orbit-swing: a mine ends the run');
}
{
  const g = await boot('scoop-tower');
  g.game.wait = 0; g.step(1);
  g.game.falling.position.set(g.game.x, -5, 0.4); g.step(10);
  check(g.game.caught === 1 && g.game.stack.length === 1, 'scoop-tower: a scoop over the cone is caught');
  g.game.wait = 0; g.step(1);
  g.game.falling.position.set(g.game.x + 6, -7.9, 0.4); g.step(5);
  check(g.game.lives === 2, 'scoop-tower: a missed scoop costs a drop');
}
{
  const g = await boot('freeze-run');
  g.game.timer = 999; g.input.down = true; g.step(30);
  check(g.game.x > -10 && g.game.lives === 3, 'freeze-run: running while the owl looks away is safe');
  g.game.look('watching'); g.step(1);
  check(g.game.lives === 2 && g.game.x === -10, 'freeze-run: moving while watched sends you back');
  g.game.look('away'); g.game.x = 7.99; g.step(1);
  check(g.game.round === 2 && g.game.score >= 100, 'freeze-run: reaching the line scores');
}
{
  const g = await boot('magnet-miner');
  g.game.spawnIn = 999;
  const put = (bomb) => g.game.scraps.push({ mesh: g.game.disc(g.game.x, -5, 0.5), bomb, vx: 0, vy: 0 });
  put(false); g.step(1);
  check(g.game.collected === 1 && g.game.score === 10, 'magnet-miner: gold on the magnet is collected');
  const t = g.game.t; put(true); g.step(1);
  check(g.game.t < t - 7 && g.game.score === 0, 'magnet-miner: a bomb costs time and points');
}
{
  const g = await boot('firefly-lasso');
  const box = [[-2, -2], [2, -2], [2, 2], [-2, 2], [-2, 0], [-2, -1]];
  const place = () => g.game.bugs.forEach((b, i) => { b.mesh.position.set(9, -7 + i * 0.5, 0); b.vx = b.vy = 0; b.turn = 99; });
  place(); const flies = g.game.bugs.filter((b) => !b.wasp);
  flies[0].mesh.position.set(0, 0, 0); flies[1].mesh.position.set(1, 1, 0);
  g.game.path = box; g.game.close();
  check(g.game.caught === 2 && g.game.score === 40, 'firefly-lasso: two in one loop score by the square');
  place(); g.game.bugs.find((b) => b.wasp).mesh.position.set(0, 0, 0);
  const t = g.game.t; g.game.path = box; g.game.close();
  check(g.game.t === t - 7 && g.game.score === 40, 'firefly-lasso: circling a wasp stings');
}
{
  const g = await boot('umbrella-walk');
  g.game.spawnIn = 999; g.game.turnIn = 999; g.game.dir = 0; g.game.wind = 0;
  g.game.x = g.game.catX = 0; aimAt(g, 0, 0);
  g.game.rain(0, -3.2); g.step(10);
  check(g.game.wet === 0, 'umbrella-walk: the umbrella stops the rain');
  g.game.x = 8; aimAt(g, 8, 0); g.game.rain(0, -5.5); g.step(2);
  check(g.game.wet > 0, 'umbrella-walk: rain on the cat makes it wet');
  g.game.wet = 101; g.step(1);
  check(!!g.result.ended, 'umbrella-walk: a soaked cat ends the run');
}
{
  const g = await boot('bounce-line');
  g.game.hang = 0; g.game.pos = { x: 0, y: 0 }; g.game.vel = { x: 0, y: -8 };
  g.game.star.position.set(9, 6, 0);
  g.game.setLine([-2, -1], [2, -1]); g.step(10);
  check(g.game.vel.y > 0 && !g.game.line, 'bounce-line: the ball springs off the line, which is used up');
  g.game.star.position.set(g.game.pos.x, g.game.pos.y, 0); g.step(1);
  check(g.game.stars === 1 && g.game.score === 50, 'bounce-line: touching a star scores');
  g.game.pos = { x: 0, y: -10 }; g.step(1);
  check(g.game.lives === 2, 'bounce-line: falling out costs a ball');
}
{
  const g = await boot('piston-run');
  const p = g.game.pistons[0]; g.game.x = p.x; p.phase = 0.7; p.speed = 0; g.step(1);
  check(g.game.lives === 2 && g.game.x === -10, 'piston-run: a crusher on you costs a life');
  for (const q of g.game.pistons) { q.phase = 0; q.speed = 0; }
  g.game.x = 9.99; g.step(1); g.input.down = true; g.step(1); g.input.down = false;
  check(g.game.laps === 1 && g.game.score === 100, 'piston-run: reaching the far side scores');
}
{
  const g = await boot('tide-wall');
  g.game.spawnIn = 999;
  g.game.waves.push({ i: 0, y: -3.1, mesh: g.game.rect(-10, -3.1, 1, 1) }); g.step(2);
  check(g.game.wall[0].hp === 2 && g.game.held === 1, 'tide-wall: a wave wears the wall down');
  clickAt(g, -9.5, -5);
  check(g.game.wall[0].hp === 3, 'tide-wall: clicking pats sand back on');
  g.game.wall[1].hp = 0; g.game.flood = 80;
  g.game.waves.push({ i: 1, y: -6, mesh: g.game.rect(-8, -6, 1, 1) }); g.step(2);
  check(!!g.result.ended, 'tide-wall: water through a gap floods the camp');
}
finish('new-game rule');
