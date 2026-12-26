const { test } = require('node:test');
const assert = require('node:assert/strict');
const { openLibraryFolder, restoreLibraryFolder } = require('./library-folder');

test('opens the current app data directory and reports shell failures', async () => {
  const errors = [];
  const electron = {
    app: { getPath: (key) => (key === 'userData' ? '/custom path' : undefined) },
    shell: { openPath: async (path) => (path === '/custom path' ? '' : 'wrong path') },
    dialog: { showErrorBox: (title, message) => errors.push(message) },
  };
  await openLibraryFolder(electron);
  assert.deepEqual(errors, []);
  electron.shell.openPath = async () => 'Permission denied';
  await openLibraryFolder(electron);
  electron.shell.openPath = async () => {
    throw new Error('Unavailable');
  };
  await openLibraryFolder(electron);
  assert.deepEqual(errors, ['Permission denied', 'Unavailable']);
});

test('reuses the previous profile only when no explicit or current library takes priority', (t) => {
  const paths = { appData: '/data', userData: '/data/Feder', sessionData: '/data/Feder' };
  const app = {
    commandLine: { hasSwitch: (name) => name === 'user-data-dir' },
    getPath: (key) => paths[key],
    setPath: (key, value) => (paths[key] = value),
  };
  const files = new Set(['/data/noteeditor/notes.sqlite']);
  t.mock.method(require('node:fs'), 'existsSync', (file) => files.has(file));
  restoreLibraryFolder(app);
  assert.equal(paths.userData, '/data/Feder');
  app.commandLine.hasSwitch = () => false;
  files.add('/data/Feder/notes.sqlite');
  restoreLibraryFolder(app);
  assert.equal(paths.userData, '/data/Feder');
  files.delete('/data/Feder/notes.sqlite');
  restoreLibraryFolder(app);
  assert.equal(paths.userData, '/data/noteeditor');
  assert.equal(paths.sessionData, paths.userData);
});
