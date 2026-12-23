/**
 * Only one of the big arcades is open at a time: 100, 200 and 1000 Mimi Games. Opening a second one brings the open one to the front.
 *
 * 100 and 200 work that way because both keep their data in the "mini-games" folder, and Electron's "already open" lock belongs to
 * the data folder. This arcade has a folder (and scores) of its own, so it takes the lock on theirs first and then goes back to its
 * own. Nothing is read from or saved in the shared folder: it is only where the lock lives.
 */
const fs = require('node:fs');
const path = require('node:path');

const SHARED = 'mini-games';   // the package name of 100 and 200 Mimi Games, which is what names their data folder

/** Call before the app is ready. True: no other arcade is open, carry on. False: one is, and it has been told to come forward. */
function claimOnlyArcade(app) {
  const own = app.getPath('userData');
  const shared = path.join(app.getPath('appData'), SHARED);
  for (const dir of [shared, own]) fs.mkdirSync(dir, { recursive: true });
  app.setPath('userData', shared);
  try { return app.requestSingleInstanceLock(); } finally { app.setPath('userData', own); }
}

module.exports = { claimOnlyArcade, SHARED };
