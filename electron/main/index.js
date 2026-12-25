const { openLibraryFolder } = require('./library-folder');
const { app, BrowserWindow, Menu, dialog, shell } = require('electron');
const { enqueueImport, pickMarkdown } = require('./markdown-import');
const {
  registerNoteHandlers,
  closeLibrary,
  resetLibrary,
  setMoveNoteEnabled,
  queueProjectMenu,
} = require('./notes-ipc');
const { createWindow } = require('./window');

process.on('uncaughtException', (error) => {
  console.error('Unexpected error: ', error);
});

registerNoteHandlers();

app.on('open-file', (event, filename) => {
  event.preventDefault();
  enqueueImport(filename);
});

function showProjectDialog(command, focusedWindow) {
  const window = focusedWindow ?? BrowserWindow.getAllWindows()[0] ?? createWindow();
  queueProjectMenu(window, command);
}

function confirmLibraryReset() {
  const answer = dialog.showMessageBoxSync({
    type: 'warning',
    message: 'Reset the entire note library?',
    detail:
      'This permanently deletes all projects, folders, notes and unsaved edits. The Default project will be recreated with the three starter notes. Editor preferences will be kept.',
    buttons: ['Cancel', 'Reset Library'],
    defaultId: 0,
    cancelId: 0,
  });
  if (answer !== 1) return;
  try {
    resetLibrary();
  } catch (error) {
    console.error('Library reset failed', error);
    dialog.showErrorBox('Library reset failed', 'Could not reset the note library.');
    return;
  }
  for (const window of BrowserWindow.getAllWindows()) window.reload();
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(
    Menu.buildFromTemplate([
      ...(process.platform === 'darwin' ? [{ role: 'appMenu' }] : []),
      {
        label: 'File',
        submenu: [
          {
            id: 'new-project',
            label: 'New Project…',
            click: (_item, window) => showProjectDialog('new', window),
          },
          {
            id: 'open-project',
            label: 'Open Project…',
            click: (_item, window) => showProjectDialog('open', window),
          },
          { type: 'separator' },
          {
            id: 'open-note',
            label: 'Open Note…',
            accelerator: 'CommandOrControl+O',
            click: (_item, window) => {
              window?.webContents.send('open-note-requested');
            },
          },
          {
            id: 'import-markdown',
            label: 'Import Markdown…',
            click: () => {
              void pickMarkdown();
            },
          },
          {
            id: 'move-note',
            label: 'Move Note…',
            enabled: false,
            click: (_item, window) => {
              window?.webContents?.send('move-note-requested');
            },
          },
          { type: 'separator' },
          {
            id: 'open-library-folder',
            label: 'Open Database Folder',
            click: () => openLibraryFolder({ app, shell, dialog }),
          },
          { role: 'close' },
        ],
      },
      { role: 'editMenu' },
      { role: 'viewMenu' },
      { role: 'windowMenu' },
      ...(!app.isPackaged
        ? [
            {
              label: 'Development',
              submenu: [
                {
                  id: 'reset-library',
                  label: 'Reset Library…',
                  click: confirmLibraryReset,
                },
              ],
            },
          ]
        : []),
    ]),
  );
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
app.on('window-all-closed', () => {
  setMoveNoteEnabled(false);
  if (process.platform !== 'darwin') app.quit();
});
app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
app.on('will-quit', closeLibrary);
