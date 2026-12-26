const { openLibraryFolder, restoreLibraryFolder } = require('./library-folder');
const { writeFile } = require('node:fs/promises');
const { app, BrowserWindow, Menu, dialog, shell, ipcMain } = require('electron');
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

restoreLibraryFolder(app);
registerNoteHandlers();

ipcMain.handle('pick-markdown', () => pickMarkdown());

ipcMain.handle('export-user-css', async (event, css) => {
  const parent = BrowserWindow.fromWebContents(event.sender);
  if (!parent || typeof css !== 'string' || css.length > 100000)
    throw new Error('Invalid stylesheet');
  const { canceled, filePath } = await dialog.showSaveDialog(parent, {
    title: 'Save custom CSS',
    defaultPath: 'user.css',
    filters: [{ name: 'CSS stylesheet', extensions: ['css'] }],
  });
  if (canceled || !filePath) return;
  if (!filePath.toLowerCase().endsWith('.css')) throw new Error('Choose a CSS file');
  await writeFile(filePath, css, 'utf8');
});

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
      {
        label: 'View',
        submenu: [
          { role: 'reload' },
          { role: 'forceReload' },
          { role: 'toggleDevTools' },
          { type: 'separator' },
          { role: 'resetZoom' },
          { role: 'zoomIn' },
          { role: 'zoomOut' },
          { type: 'separator' },
          { role: 'togglefullscreen' },
          {
            id: 'disable-user-css',
            label: 'Disable Custom CSS',
            click: () => {
              for (const window of BrowserWindow.getAllWindows())
                window.webContents.send('disable-user-css');
            },
          },
        ],
      },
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
