/** The red and white 1000 Mimi Games sky.   node scripts/check-split-sky.mjs */
import { splitAt, HOLD, FADE, DARK } from '../src/ui/SplitSky.js';
let bad = 0;
const ok = (c, n) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${n}`); if (!c) bad++; };
const cycle = HOLD + FADE * 2 + DARK;
ok(splitAt(0).redLeft && splitAt(0).black === 0, 'starts red on the left, white on the right');
ok(!splitAt(cycle + 1).redLeft && splitAt(cycle + 1).black === 0, 'then white on the left, red on the right');
ok(splitAt(cycle * 2 + 1).redLeft, 'and back again');
let swaps = 0; let lit = 0; let jump = 0; let p = splitAt(0);
for (let t = 0; t < cycle * 4; t += 1 / 60) { const s = splitAt(t); if (s.redLeft !== p.redLeft) { swaps++; if (s.black < 1) lit++; } jump = Math.max(jump, Math.abs(s.black - p.black)); p = s; }
ok(swaps === 4 && lit === 0, 'the sides only ever change places while the screen is fully black');
ok(jump < 0.05, 'the fades are smooth');
process.exit(bad ? 1 : 0);
