const { app, BrowserWindow, Menu } = require('electron');
const { enqueueImport, pickMarkdown } = require('./markdown-import');
const { registerNoteHandlers, closeLibrary, setMoveNoteEnabled } = require('./notes-ipc');
const { createWindow } = require('./window');

process.on('uncaughtException', (error) => {
  console.error('Unexpected error: ', error);
});

registerNoteHandlers();

app.on('open-file', (event, filename) => {
  event.preventDefault();
  enqueueImport(filename);
});

app.whenReady().then(() => {
  Menu.setApplicationMenu(
    Menu.buildFromTemplate([
      ...(process.platform === 'darwin' ? [{ role: 'appMenu' }] : []),
      {
        label: 'File',
        submenu: [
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
