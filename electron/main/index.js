const { app, BrowserWindow, Menu } = require('electron');
const { enqueueImport, pickMarkdown } = require('./markdown-import');
const {
  registerNoteHandlers,
  closeLibrary,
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
          { role: 'close' },
        ],
      },
      { role: 'editMenu' },
      { role: 'viewMenu' },
      { role: 'windowMenu' },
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
