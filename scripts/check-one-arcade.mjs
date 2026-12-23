/** Checks electron/oneArcade.cjs with a pretend app: the "already open" lock is asked for in the folder 100 and 200 Mimi Games use, and
 *  this arcade is always back on its own data folder afterwards, so its scores never mix with theirs. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const { claimOnlyArcade, SHARED } = createRequire(import.meta.url)('../electron/oneArcade.cjs');
let bad = 0;
const ok = (name, pass, more = '') => { if (!pass) bad++; console.log(`${pass ? '\x1b[32m✓' : '\x1b[31m✗'}\x1b[0m ${name}${more ? ` (${more})` : ''}`); };

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'one-arcade-'));
const own = path.join(root, JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url))).name);
const pretend = (answer) => {
  const paths = { appData: root, userData: own };
  const app = {
    askedIn: null,
    getPath: (k) => paths[k],
    setPath: (k, v) => { if (!fs.existsSync(v)) throw new Error(`no such folder: ${v}`); paths[k] = v; },
    requestSingleInstanceLock: () => { app.askedIn = paths.userData; if (answer instanceof Error) throw answer; return answer; },
  };
  return app;
};

const free = pretend(true);
ok('no other arcade open: this one may start', claimOnlyArcade(free) === true);
ok('it asked in the folder 100 and 200 share', free.askedIn === path.join(root, 'mini-games') && SHARED === 'mini-games', path.basename(free.askedIn));
ok('then it went back to its own data folder', free.getPath('userData') === own, path.basename(own));
ok('its own folder is not the shared one', path.basename(own) !== SHARED);

const taken = pretend(false);
ok('another arcade open: this one may not start', claimOnlyArcade(taken) === false);
ok('...and is still on its own data folder', taken.getPath('userData') === own);

const broken = pretend(new Error('lock trouble'));
let threw = false;
try { claimOnlyArcade(broken); } catch { threw = true; }
ok('if asking fails, it is still on its own data folder', threw && broken.getPath('userData') === own);
ok('nothing was saved in the shared folder', fs.readdirSync(path.join(root, SHARED)).length === 0);

const main = fs.readFileSync(new URL('../electron/main.js', import.meta.url), 'utf8');
ok('main.js asks before anything else starts', main.indexOf('claimOnlyArcade(app)') > 0 && main.indexOf('claimOnlyArcade(app)') < main.indexOf('app.whenReady()'));
ok('a turned-away launch leaves at once (exit, not quit, which would leave the host server running)', /if \(!onlyArcade\) app\.exit\(0\);/.test(main) && /whenReady\(\)\.then\(\(\) => \{\s*if \(!onlyArcade\) return;/.test(main));

fs.rmSync(root, { recursive: true, force: true });
console.log(bad ? `\n${bad} check(s) failed.` : '\nAll good.');
process.exit(bad ? 1 : 0);
