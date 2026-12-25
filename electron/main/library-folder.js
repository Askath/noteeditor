async function openLibraryFolder({ app, shell, dialog }) {
  try {
    const failure = await shell.openPath(app.getPath('userData'));
    if (failure) throw new Error(failure);
  } catch (error) {
    dialog.showErrorBox('Could not open database folder', error.message);
  }
}

module.exports = { openLibraryFolder };
