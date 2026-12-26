const fs = require('node:fs');
const { join } = require('node:path');

function restoreLibraryFolder(app) {
  if (app.commandLine.hasSwitch('user-data-dir')) return;
  const legacyProfile = join(app.getPath('appData'), 'noteeditor');
  if (
    !fs.existsSync(join(app.getPath('userData'), 'notes.sqlite')) &&
    fs.existsSync(join(legacyProfile, 'notes.sqlite'))
  ) {
    // Keep existing libraries and Chromium preferences together after the rename.
    app.setPath('userData', legacyProfile);
    app.setPath('sessionData', legacyProfile);
  }
}

async function openLibraryFolder({ app, shell, dialog }) {
  try {
    const failure = await shell.openPath(app.getPath('userData'));
    if (failure) throw new Error(failure);
  } catch (error) {
    dialog.showErrorBox('Could not open database folder', error.message);
  }
}

module.exports = { openLibraryFolder, restoreLibraryFolder };
