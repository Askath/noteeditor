const { test } = require('node:test');
const assert = require('node:assert/strict');
const { openLibraryFolder } = require('./library-folder');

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
